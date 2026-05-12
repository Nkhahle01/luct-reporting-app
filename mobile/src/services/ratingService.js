import {
  addDoc,
  collection,
  onSnapshot,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

function toItems(snapshot) {
  return snapshot.docs.map((snapshotDoc) => ({
    id: snapshotDoc.id,
    ...snapshotDoc.data(),
  }));
}

function chunkArray(items, size) {
  const chunks = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
}

export function subscribeToAllRatings(onData, onError) {
  return onSnapshot(
    query(collection(db, "ratings")),
    (snapshot) => {
      onData(toItems(snapshot));
    },
    onError,
  );
}

export function subscribeToRatingsByClassIDs(classIDs, onData, onError) {
  const uniqueClassIDs = Array.from(new Set((classIDs || []).filter(Boolean)));

  if (!uniqueClassIDs.length) {
    onData([]);
    return () => {};
  }

  const ratingsByBatch = new Map();

  const emit = () => {
    const ratingMap = new Map();

    ratingsByBatch.forEach((ratings) => {
      ratings.forEach((rating) => {
        ratingMap.set(rating.id, rating);
      });
    });

    onData(Array.from(ratingMap.values()));
  };

  const unsubscribes = chunkArray(uniqueClassIDs, 10).map(
    (classIDBatch, batchIndex) =>
      onSnapshot(
        query(collection(db, "ratings"), where("classID", "in", classIDBatch)),
        (snapshot) => {
          ratingsByBatch.set(batchIndex, toItems(snapshot));
          emit();
        },
        onError,
      ),
  );

  return () => {
    unsubscribes.forEach((unsubscribe) => unsubscribe());
  };
}

export function subscribeToLecturerRatings(lecturerUID, onData, onError) {
  if (!lecturerUID) {
    onData([]);
    return () => {};
  }

  return onSnapshot(
    query(collection(db, "ratings"), where("lecturerUID", "==", lecturerUID)),
    (snapshot) => onData(toItems(snapshot)),
    onError,
  );
}

export function subscribeToFacultyRatings(facultyID, onData, onError) {
  if (!facultyID) {
    onData([]);
    return () => {};
  }

  let unsubscribeRatings = null;

  const unsubscribeClasses = onSnapshot(
    query(collection(db, "classes"), where("facultyID", "==", facultyID)),
    (classesSnapshot) => {
      const classIDs = toItems(classesSnapshot).map((classItem) => classItem.id);

      if (unsubscribeRatings) {
        unsubscribeRatings();
      }

      unsubscribeRatings = subscribeToRatingsByClassIDs(classIDs, onData, onError);
    },
    onError,
  );

  return () => {
    unsubscribeClasses();
    if (unsubscribeRatings) {
      unsubscribeRatings();
    }
  };
}

export function subscribeToFacultyRatingSummary(facultyID, onData, onError) {
  if (!facultyID) {
    onData([]);
    return () => {};
  }

  return subscribeToFacultyRatings(
    facultyID,
    (ratings) => {
      const aggregated = new Map();

      ratings.forEach((rating) => {
        const key = rating.lecturerUID || rating.lecturerName;

        if (!key) {
          return;
        }

        const current = aggregated.get(key) || {
          id: key,
          lecturerUID: rating.lecturerUID || null,
          lecturerName: rating.lecturerName || "Unknown Lecturer",
          totalRating: 0,
          ratingCount: 0,
        };

        current.totalRating += Number(rating.rating || 0);
        current.ratingCount += 1;

        aggregated.set(key, current);
      });

      onData(
        Array.from(aggregated.values()).map((item) => ({
          ...item,
          averageRating: item.ratingCount
            ? (item.totalRating / item.ratingCount).toFixed(1)
            : "0.0",
        })),
      );
    },
    onError,
  );
}

export async function submitRating(payload) {
  await addDoc(collection(db, "ratings"), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}
