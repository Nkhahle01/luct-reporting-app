import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "./firebase";

function toUniqueClassIDs(classIDs = []) {
  return Array.from(
    new Set(
      classIDs
        .filter(Boolean)
        .map((classID) => String(classID).trim())
        .filter(Boolean),
    ),
  );
}

export function getFallbackStudentClassIDs({
  fallbackClassID = null,
  fallbackClassIDs = [],
} = {}) {
  return toUniqueClassIDs([
    ...fallbackClassIDs,
    ...(fallbackClassID ? [fallbackClassID] : []),
  ]);
}

export function subscribeToStudentEnrollmentClassIDs(
  { studentUID, fallbackClassID = null, fallbackClassIDs = [] },
  onData,
  onError,
) {
  // Enrollment records are canonical. Fallback IDs preserve compatibility for
  // older user documents that still store class membership directly.
  const fallbackIDs = getFallbackStudentClassIDs({
    fallbackClassID,
    fallbackClassIDs,
  });

  if (!studentUID) {
    onData(fallbackIDs);
    return () => {};
  }

  return onSnapshot(
    query(
      collection(db, "studentEnrollments"),
      where("studentUID", "==", studentUID),
    ),
    (snapshot) => {
      const enrollmentClassIDs = toUniqueClassIDs(
        snapshot.docs.map((enrollmentDoc) => enrollmentDoc.data().classID),
      );

      onData(enrollmentClassIDs.length ? enrollmentClassIDs : fallbackIDs);
    },
    (error) => {
      onData(fallbackIDs);

      if (onError) {
        onError(error);
      }
    },
  );
}
