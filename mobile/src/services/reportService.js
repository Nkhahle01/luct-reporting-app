import {
  collection,
  doc,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as XLSX from "xlsx";
import { db } from "./firebase";
import { subscribeToStudentAcademicRecords } from "../utils/academic";

function normalizeReportRecord(report) {
  return {
    ...report,
    classID: report.classID || report.classId || null,
    classId: report.classId || report.classID || null,
    courseID: report.courseID || report.courseId || null,
    courseId: report.courseId || report.courseID || null,
  };
}

function toItems(snapshot) {
  return snapshot.docs.map((snapshotDoc) => ({
    id: snapshotDoc.id,
    ...normalizeReportRecord(snapshotDoc.data()),
  }));
}

export function subscribeToStudentReports(selection, onData, onError) {
  // Student report access is derived from enrolled classes rather than a
  // direct role query so multi-class registration remains supported.
  return subscribeToStudentAcademicRecords(
    selection,
    ({ reports, classes }) => onData({ reports, classes }),
    onError,
  );
}

export function subscribeToStudentOwnReports(selection, onData, onError) {
  return subscribeToStudentAcademicRecords(
    selection,
    ({ reports }) => onData(reports),
    onError,
  );
}

export function subscribeToFacultyReports(
  facultyID,
  { status } = {},
  onData,
  onError,
) {
  if (!facultyID) {
    onData([]);
    return () => {};
  }

  const constraints = [where("facultyID", "==", facultyID)];

  if (status) {
    constraints.push(where("status", "==", status));
  }

  return onSnapshot(
    query(collection(db, "reports"), ...constraints),
    (snapshot) => onData(toItems(snapshot)),
    onError,
  );
}

export function subscribeToLecturerReports(lecturerUID, onData, onError) {
  if (!lecturerUID) {
    onData([]);
    return () => {};
  }

  return onSnapshot(
    query(collection(db, "reports"), where("lecturerUID", "==", lecturerUID)),
    (snapshot) => onData(toItems(snapshot)),
    onError,
  );
}

export function subscribeToApprovedFacultyReports(facultyID, onData, onError) {
  return subscribeToFacultyReports(
    facultyID,
    { status: "approved" },
    onData,
    onError,
  );
}

export function filterReportsByQuery(reports, queryText) {
  const normalizedQuery = String(queryText || "").trim().toLowerCase();

  if (!normalizedQuery) {
    return reports;
  }

  return reports.filter((report) =>
    [
      report.courseCode,
      report.courseName,
      report.moduleCode,
      report.moduleName,
      report.lecturerName,
      report.topicTaught,
      report.dateOfLecture,
      report.status,
    ]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(normalizedQuery)),
  );
}

export async function updateReport(reportID, payload) {
  await updateDoc(doc(db, "reports", reportID), payload);
}

export async function approveReport(reportID, prlUID) {
  await updateReport(reportID, {
    status: "approved",
    prlUID,
  });
}

export async function finalizeReport(reportID, plUID) {
  await updateReport(reportID, {
    status: "finalized",
    plUID,
  });
}

export async function savePrlFeedback(reportID, feedback, prlUID) {
  await updateReport(reportID, {
    prlFeedback: String(feedback || "").trim(),
    prlUID,
  });
}

export function groupReportsByClass(reports) {
  const grouped = reports.reduce((accumulator, report) => {
    const key =
      report.classID || report.classId || report.moduleName || "Unassigned";

    if (!accumulator[key]) {
      accumulator[key] = {
        title: report.moduleName || report.courseName || "Unassigned Module",
        subtitle: report.moduleCode
          ? `${report.moduleCode} - Year ${report.year}`
          : "",
        data: [],
      };
    }

    accumulator[key].data.push(report);
    return accumulator;
  }, {});

  return Object.values(grouped);
}

export function sortReportsByDateDesc(reports) {
  return [...reports].sort((left, right) => {
    const leftDate = String(left.dateOfLecture || "");
    const rightDate = String(right.dateOfLecture || "");

    return rightDate.localeCompare(leftDate);
  });
}

export async function exportReportsToWorkbook(reports) {
  const exportData = reports.map((report) => ({
    facultyID: report.facultyID || "",
    courseName: report.courseName || "",
    courseCode: report.courseCode || "",
    lecturerName: report.lecturerName || "",
    actualStudentsPresent: report.actualStudentsPresent || "",
    totalRegisteredStudents: report.totalRegisteredStudents || "",
    dateOfLecture: report.dateOfLecture || "",
    topicTaught: report.topicTaught || "",
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Finalized Reports");

  const fileBase64 = XLSX.write(workbook, {
    type: "base64",
    bookType: "xlsx",
  });
  const fileUri = `${FileSystem.documentDirectory}Finalized_Reports.xlsx`;

  await FileSystem.writeAsStringAsync(fileUri, fileBase64, {
    encoding: "base64",
  });

  const canShare = await Sharing.isAvailableAsync();

  if (canShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      dialogTitle: "Export Finalized Reports",
      UTI: "org.openxmlformats.spreadsheetml.sheet",
    });
  }

  return { fileUri, canShare };
}
