import {
  collection,
  doc,
  getDocs,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "../services/firebase";

const SECTION_CODES = ["A", "B"];
const YEAR_LEVELS = [1, 2, 3];

function sanitizeSegment(value) {
  return String(value || "")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase();
}

function createFallbackClassName(course, year, sectionCode) {
  const baseName =
    course.courseCode ||
    course.courseName ||
    course.id ||
    "Course";

  return `${baseName} Year ${year} - ${sectionCode}`;
}

async function buildLecturerMap() {
  const lecturerSnapshot = await getDocs(
    query(collection(db, "users"), where("role", "==", "lecturer")),
  );

  const lecturersByFaculty = new Map();

  lecturerSnapshot.forEach((lecturerDoc) => {
    const lecturerData = lecturerDoc.data();
    const facultyID = lecturerData.facultyID || null;

    if (!facultyID) {
      return;
    }

    const currentLecturers = lecturersByFaculty.get(facultyID) || [];
    currentLecturers.push({
      id: lecturerDoc.id,
      name: lecturerData.name || "Assigned Lecturer",
    });
    lecturersByFaculty.set(facultyID, currentLecturers);
  });

  return lecturersByFaculty;
}

async function seedClassesFromCourses() {
  const coursesSnapshot = await getDocs(collection(db, "courses"));

  if (coursesSnapshot.empty) {
    throw new Error(
      "No courses found. Seed the courses collection before seeding classes.",
    );
  }

  const lecturersByFaculty = await buildLecturerMap();
  const createdClasses = [];

  for (const courseDoc of coursesSnapshot.docs) {
    const courseData = courseDoc.data();
    const course = {
      id: courseDoc.id,
      ...courseData,
    };

    const facultyID = String(course.facultyID || "").trim();
    const availableLecturers = lecturersByFaculty.get(facultyID) || [];

    for (const year of YEAR_LEVELS) {
      for (const sectionCode of SECTION_CODES) {
        const classDocumentId = `${sanitizeSegment(course.id)}_Y${year}_${sectionCode}`;
        const selectedLecturer =
          availableLecturers[(year + SECTION_CODES.indexOf(sectionCode)) % (availableLecturers.length || 1)] ||
          null;

        const classRecord = {
          courseId: course.id,
          courseID: course.id,
          year: Number(year),
          className:
            course.courseName && sectionCode
              ? `${course.courseName} Year ${year} - ${sectionCode}`
              : createFallbackClassName(course, year, sectionCode),
          lecturerId: selectedLecturer?.id || "UNASSIGNED_LECTURER",
          lecturerUID: selectedLecturer?.id || null,
          lecturerName: selectedLecturer?.name || "Unassigned Lecturer",
          facultyID,
          courseCode: course.courseCode || "",
          courseName: course.courseName || course.id,
          moduleCode: `${sanitizeSegment(course.courseCode || course.id)}Y${year}${sectionCode}`,
          moduleName:
            course.courseName && sectionCode
              ? `${course.courseName} Cohort ${sectionCode}`
              : createFallbackClassName(course, year, sectionCode),
          totalRegisteredStudents: 0,
          active: true,
        };

        await setDoc(doc(db, "classes", classDocumentId), classRecord);

        const createdClass = {
          id: classDocumentId,
          ...classRecord,
        };

        console.log("Created class:", createdClass);
        createdClasses.push(createdClass);
      }
    }
  }

  return createdClasses;
}

export async function seedAcademicStructure() {
  try {
    console.log("Starting classes collection seeding from courses...");

    const createdClasses = await seedClassesFromCourses();

    console.log(`SEED CLASSES DONE: ${createdClasses.length} classes created.`);

    return {
      success: true,
      message: `Classes seeded successfully! Created ${createdClasses.length} class documents.`,
      createdClasses,
    };
  } catch (error) {
    console.error("Error seeding academic structure:", error);
    return { success: false, error: error.message };
  }
}

export default seedAcademicStructure;
