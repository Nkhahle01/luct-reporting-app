import {
  collection,
  documentId,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "../services/firebase";
import { subscribeToStudentEnrollmentClassIDs } from "../services/studentEnrollmentService";

export const YEAR_OPTIONS = [1, 2, 3, 4];

export const FALLBACK_FACULTIES = [
  {
    id: "FABE",
    name: "Faculty of Architecture and Built Environment",
    code: "FABE",
  },
  {
    id: "FBMG",
    name: "Faculty of Business Management",
    code: "FBMG",
  },
  {
    id: "FCMB",
    name: "Faculty of Communication and Media",
    code: "FCMB",
  },
  {
    id: "FCTH",
    name: "Faculty of Creative Tourism and Hospitality",
    code: "FCTH",
  },
  {
    id: "FDI",
    name: "Faculty of Design and Innovation",
    code: "FDI",
  },
  {
    id: "FICT",
    name: "Faculty of Information Communication Technology",
    code: "FICT",
  },
];

function toSnapshotItems(snapshot) {
  return snapshot.docs.map((snapshotDoc) => ({
    id: snapshotDoc.id,
    ...snapshotDoc.data(),
  }));
}

function normalizeCourseRecord(courseItem) {
  return {
    ...courseItem,
    id: courseItem.id,
    courseID: String(courseItem.courseID || courseItem.id || "").trim(),
    courseCode: String(courseItem.courseCode || "").trim().toUpperCase(),
    courseName: String(courseItem.courseName || courseItem.name || "").trim(),
    facultyID: String(courseItem.facultyID || "").trim(),
  };
}

function chunkArray(items, size) {
  const chunks = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}

function normalizeClassPayload(payload) {
  return {
    ...payload,
    facultyID: String(payload.facultyID || "").trim(),
    courseId: String(payload.courseId || payload.courseID || "").trim(),
    courseCode: String(payload.courseCode || "").trim().toUpperCase(),
    year: Number(payload.year),
    moduleCode: String(payload.moduleCode || "").trim().toUpperCase(),
    lecturerUID: payload.lecturerUID ? String(payload.lecturerUID).trim() : null,
    lecturerId: payload.lecturerId
      ? String(payload.lecturerId).trim()
      : payload.lecturerUID
        ? String(payload.lecturerUID).trim()
        : null,
  };
}

export function subscribeToFaculties(onData, onError) {
  return onSnapshot(
    collection(db, "faculties"),
    (snapshot) => {
      const faculties = (snapshot.empty
        ? FALLBACK_FACULTIES
        : toSnapshotItems(snapshot)
      ).sort((left, right) =>
        (left.name || left.code || left.id).localeCompare(
          right.name || right.code || right.id,
        ),
      );

      onData(faculties);
    },
    (error) => {
      onData(FALLBACK_FACULTIES);

      if (onError) {
        onError(error);
      }
    },
  );
}

export function subscribeToCoursesByFaculty(facultyID, onData, onError) {
  if (!facultyID) {
    onData([]);
    return () => {};
  }

  const coursesQuery = query(
    collection(db, "courses"),
    where("facultyID", "==", facultyID),
  );

  return onSnapshot(
    coursesQuery,
    (snapshot) => {
      const courses = toSnapshotItems(snapshot)
        .map(normalizeCourseRecord)
        .sort((left, right) =>
          (left.courseName || left.courseCode || left.courseID).localeCompare(
            right.courseName || right.courseCode || right.courseID,
          ),
        );

      onData(courses);
    },
    onError,
  );
}

async function findCourseByIdentifier(courseID) {
  const normalizedCourseID = String(courseID || "").trim();

  if (!normalizedCourseID) {
    return null;
  }

  const directCourseDoc = await getDoc(doc(db, "courses", normalizedCourseID));

  if (directCourseDoc.exists()) {
    return normalizeCourseRecord({
      id: directCourseDoc.id,
      ...directCourseDoc.data(),
    });
  }

  const matchingCoursesSnapshot = await getDocs(
    query(collection(db, "courses"), where("courseID", "==", normalizedCourseID)),
  );

  if (matchingCoursesSnapshot.empty) {
    return null;
  }

  const matchingCourseDoc = matchingCoursesSnapshot.docs[0];

  return normalizeCourseRecord({
    id: matchingCourseDoc.id,
    ...matchingCourseDoc.data(),
  });
}

export async function resolveCourseByIdentifier(courseID) {
  return findCourseByIdentifier(courseID);
}

export function subscribeToClassesByCourseAndYear(
  { courseID, year },
  onData,
  onError,
) {
  const selectedCourse = String(courseID || "").trim();
  const parsedYear = Number(year);

  if (!selectedCourse || !parsedYear) {
    onData([]);
    return () => {};
  }

  const classesQuery = query(
    collection(db, "classes"),
    where("courseID", "==", selectedCourse),
    where("year", "==", parsedYear),
  );

  return onSnapshot(
    classesQuery,
    (snapshot) => {
      const classes = toSnapshotItems(snapshot)
        .map((classItem) => ({
          ...classItem,
          courseId: classItem.courseId || classItem.courseID || "",
          lecturerId: classItem.lecturerId || classItem.lecturerUID || null,
          className:
            classItem.className ||
            classItem.moduleName ||
            `${classItem.courseCode || classItem.courseID} Year ${classItem.year}`,
        }))
        .sort((left, right) =>
          (left.className || left.moduleName || left.id).localeCompare(
            right.className || right.moduleName || right.id,
          ),
        );

      onData(classes);
    },
    onError,
  );
}

export async function validateStudentRegistrationSelection({
  facultyID,
  courseID,
  year,
  classID,
  classIDs = [],
}) {
  // Preserve both the new multi-class registration path and the older single
  // class fields so existing data remains readable throughout the app.
  if (!facultyID || !courseID || !year) {
    return {
      valid: false,
      error: "Faculty, course, and year of study are required for students.",
    };
  }

  const parsedYear = Number(year);
  const fallbackFaculty = FALLBACK_FACULTIES.find(
    (faculty) => faculty.id === facultyID,
  );

  if (!YEAR_OPTIONS.includes(parsedYear)) {
    return {
      valid: false,
      error: "Please select a valid year of study.",
    };
  }

  const [facultyDoc, resolvedCourse] = await Promise.all([
    getDoc(doc(db, "faculties", facultyID)),
    findCourseByIdentifier(courseID),
  ]);

  if (!facultyDoc.exists() && !fallbackFaculty) {
    return { valid: false, error: "Selected faculty was not found." };
  }

  if (!resolvedCourse) {
    return { valid: false, error: "Selected course was not found." };
  }

  const facultyData = facultyDoc.exists() ? facultyDoc.data() : fallbackFaculty;
  const courseData = resolvedCourse;

  if (courseData.facultyID !== facultyID) {
    return {
      valid: false,
      error: "Selected course does not belong to the chosen faculty.",
    };
  }

  const requestedClassIDs = Array.from(
    new Set(
      (Array.isArray(classIDs) ? classIDs : classID ? [classID] : []).filter(Boolean),
    ),
  );
  const selectedClasses = [];

  for (const selectedClassID of requestedClassIDs) {
    const classDoc = await getDoc(doc(db, "classes", selectedClassID));

    if (!classDoc.exists()) {
      return {
        valid: false,
        error: "One of the selected classes was not found.",
      };
    }

    const classData = classDoc.data();

    if (classData.courseID !== courseData.courseID) {
      return {
        valid: false,
        error: "One of the selected classes does not belong to the chosen course.",
      };
    }

    if (Number(classData.year) !== parsedYear) {
      return {
        valid: false,
        error: "One of the selected classes does not match the chosen year of study.",
      };
    }

    selectedClasses.push({
      id: classDoc.id,
      ...classData,
      courseId: classData.courseId || classData.courseID || courseData.courseID,
      lecturerId: classData.lecturerId || classData.lecturerUID || null,
      className:
        classData.className ||
        classData.moduleName ||
        `${classData.courseCode || courseData.courseCode || courseData.courseID} Year ${parsedYear}`,
    });
  }

  return {
    valid: true,
    data: {
      facultyID,
      facultyName: facultyData.name || facultyID,
      courseID: courseData.courseID,
      courseCode: courseData.courseCode || null,
      courseName: courseData.courseName || courseData.courseID,
      year: parsedYear,
      classID: selectedClasses[0]?.id || null,
      className: selectedClasses[0]?.className || null,
      lecturerID: selectedClasses[0]?.lecturerId || null,
      classIDs: selectedClasses.map((selectedClass) => selectedClass.id),
      selectedClasses,
    },
  };
}

export async function createClassRecord(payload) {
  const normalizedPayload = normalizeClassPayload(payload);
  const { facultyID, courseCode, year, moduleCode, lecturerUID } =
    normalizedPayload;

  if (!facultyID || !courseCode || !year || !moduleCode) {
    throw new Error(
      "Class creation requires facultyID, courseCode, year, and moduleCode.",
    );
  }

  const matchingCoursesSnapshot = await getDocs(
    query(collection(db, "courses"), where("courseCode", "==", courseCode)),
  );

  if (matchingCoursesSnapshot.empty) {
    throw new Error(`Course code ${courseCode} does not exist.`);
  }

  const matchingCourseDoc = matchingCoursesSnapshot.docs.find(
    (courseDoc) => courseDoc.data().facultyID === facultyID,
  );

  if (!matchingCourseDoc) {
    throw new Error(
      `Course code ${courseCode} does not belong to faculty ${facultyID}.`,
    );
  }

  const duplicateClassSnapshot = await getDocs(
    query(
      collection(db, "classes"),
      where("courseCode", "==", courseCode),
      where("year", "==", year),
      where("moduleCode", "==", moduleCode),
    ),
  );

  if (!duplicateClassSnapshot.empty) {
    throw new Error(
      `Class ${moduleCode} for ${courseCode} year ${year} already exists.`,
    );
  }

  const courseData = matchingCourseDoc.data();
  const classID = `${matchingCourseDoc.id}_Y${year}_${moduleCode}`;
  const classRecord = {
    ...payload,
    facultyID,
    courseID: matchingCourseDoc.id,
    courseId: matchingCourseDoc.id,
    courseCode,
    courseName: payload.courseName || courseData.courseName || matchingCourseDoc.id,
    year,
    moduleCode,
    className:
      payload.className ||
      payload.moduleName ||
      `${courseCode} Year ${year} - ${moduleCode}`,
    lecturerUID,
    lecturerId: normalizedPayload.lecturerId || lecturerUID,
    totalRegisteredStudents:
      payload.totalRegisteredStudents == null
        ? 0
        : Number(payload.totalRegisteredStudents),
  };

  await setDoc(doc(db, "classes", classID), classRecord);

  return {
    id: classID,
    ...classRecord,
  };
}

export function subscribeToStudentAcademicRecords(
  { studentUID, classID, classIDs = [] },
  onData,
  onError,
) {
  if (!studentUID && !classID && !classIDs.length) {
    onData({ classes: [], reports: [] });
    return () => {};
  }

  let classes = [];
  let activeClassIDs = [];
  let classListeners = [];
  let classSnapshotsByBatch = new Map();
  let reportListeners = [];
  let reportsByBatch = new Map();

  const emit = () => {
    const reportMap = new Map();

    reportsByBatch.forEach((reports) => {
      reports.forEach((report) => {
        reportMap.set(report.id, report);
      });
    });

    const allowedClassIDs = new Set(activeClassIDs);
    const reports = Array.from(reportMap.values())
      .filter((report) => allowedClassIDs.has(report.classID || report.classId))
      .sort((left, right) => {
        const leftTime = left.createdAt?.seconds || 0;
        const rightTime = right.createdAt?.seconds || 0;
        return rightTime - leftTime;
      });

    onData({ classes, reports });
  };

  const clearReportListeners = () => {
    reportListeners.forEach((unsubscribe) => unsubscribe());
    reportListeners = [];
    reportsByBatch = new Map();
  };

  const clearClassListeners = () => {
    classListeners.forEach((unsubscribe) => unsubscribe());
    classListeners = [];
    classSnapshotsByBatch = new Map();
  };

  const rebuildClasses = () => {
    const classMap = new Map();

    classSnapshotsByBatch.forEach((classItems) => {
      classItems.forEach((classItem) => {
        classMap.set(classItem.id, classItem);
      });
    });

    classes = Array.from(classMap.values()).sort((left, right) =>
      (left.className || left.moduleName || left.id).localeCompare(
        right.className || right.moduleName || right.id,
      ),
    );

    emit();
  };

  const subscribeToReports = (classIDs) => {
    clearReportListeners();

    if (!classIDs.length) {
      emit();
      return;
    }

    const subscribeByField = (fieldName, prefix) =>
      chunkArray(classIDs, 10).map((classIDBatch, batchIndex) =>
        onSnapshot(
          query(collection(db, "reports"), where(fieldName, "in", classIDBatch)),
          (snapshot) => {
            reportsByBatch.set(
              `${prefix}-${batchIndex}`,
              toSnapshotItems(snapshot).map((report) => ({
                ...report,
                classID: report.classID || report.classId || null,
                courseID: report.courseID || report.courseId || null,
              })),
            );
            emit();
          },
          onError,
        ),
      );

    reportListeners = [
      ...subscribeByField("classID", "canonical"),
      ...subscribeByField("classId", "legacy"),
    ];
  };

  const subscribeToClasses = (resolvedClassIDs) => {
    clearClassListeners();
    classes = [];
    activeClassIDs = resolvedClassIDs;
    subscribeToReports(resolvedClassIDs);

    if (!resolvedClassIDs.length) {
      emit();
      return;
    }

    classListeners = chunkArray(resolvedClassIDs, 10).map(
      (classIDBatch, batchIndex) =>
        onSnapshot(
          query(collection(db, "classes"), where(documentId(), "in", classIDBatch)),
          (snapshot) => {
            classSnapshotsByBatch.set(
              batchIndex,
              toSnapshotItems(snapshot).map((classItem) => ({
                ...classItem,
                courseId: classItem.courseId || classItem.courseID || "",
                lecturerId: classItem.lecturerId || classItem.lecturerUID || null,
                className:
                  classItem.className ||
                  classItem.moduleName ||
                  `${classItem.courseCode || classItem.courseID} Year ${classItem.year}`,
              })),
            );
            rebuildClasses();
          },
          onError,
        ),
    );
  };

  const unsubscribeEnrollments = subscribeToStudentEnrollmentClassIDs(
    {
      studentUID,
      fallbackClassID: classID,
      fallbackClassIDs: classIDs,
    },
    (resolvedClassIDs) => {
      // studentEnrollments is the source of truth, but the fallback values
      // keep older user documents compatible during review and testing.
      subscribeToClasses(resolvedClassIDs);
    },
    onError,
  );

  return () => {
    unsubscribeEnrollments();
    clearClassListeners();
    clearReportListeners();
  };
}
