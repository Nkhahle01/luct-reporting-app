import React, { createContext, useState, useEffect, useContext } from "react";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import {
  addDoc,
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  collection,
  query,
  where,
  getDocs,
  limit,
  increment,
  runTransaction,
} from "firebase/firestore";
import { auth, db } from "../services/firebase";
import { validateStudentRegistrationSelection } from "../utils/academic";

// Central auth context for the mobile client. It keeps Firebase auth state,
// the matching Firestore profile, and both legacy and canonical class fields
// available to the rest of the app.
const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [name, setName] = useState(null);
  const [role, setRole] = useState(null);
  const [facultyID, setFacultyID] = useState(null);
  const [courseID, setCourseID] = useState(null);
  const [year, setYear] = useState(null);
  const [classID, setClassID] = useState(null);
  const [classIDs, setClassIDs] = useState([]);
  const [reportsToPRL, setReportsToPRL] = useState(null);
  const [reportsToPL, setReportsToPL] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      try {
        if (authUser) {
          try {
            const userDoc = await getDoc(doc(db, "users", authUser.uid));
            if (userDoc.exists()) {
              const userData = userDoc.data();
              setName(userData.name || null);
              setRole(userData.role);
              setFacultyID(userData.facultyID || null);
              setCourseID(userData.courseID || null);
              setYear(userData.year || null);
              setClassID(userData.classID || null);
              setClassIDs(
                Array.isArray(userData.classIDs)
                  ? userData.classIDs.filter(Boolean)
                  : userData.classID
                    ? [userData.classID]
                    : [],
              );
              setReportsToPRL(userData.reportsToPRL || null);
              setReportsToPL(userData.reportsToPL || null);
            } else {
              setName(null);
              setRole(null);
              setFacultyID(null);
              setCourseID(null);
              setYear(null);
              setClassID(null);
              setClassIDs([]);
              setReportsToPRL(null);
              setReportsToPL(null);
            }
          } catch (error) {
            console.error("Error fetching user data:", error);
            setName(null);
            setRole(null);
            setFacultyID(null);
            setCourseID(null);
            setYear(null);
            setClassID(null);
            setClassIDs([]);
            setReportsToPRL(null);
            setReportsToPL(null);
          }
          setUser(authUser);
        } else {
          setUser(null);
          setName(null);
          setRole(null);
          setFacultyID(null);
          setCourseID(null);
          setYear(null);
          setClassID(null);
          setClassIDs([]);
          setReportsToPRL(null);
          setReportsToPL(null);
        }
      } catch (error) {
        console.error("Error in auth state change handler:", error);
        setUser(null);
        setName(null);
        setRole(null);
        setFacultyID(null);
        setCourseID(null);
        setYear(null);
        setReportsToPRL(null);
        setReportsToPL(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const login = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email,
        password,
      );
      return { success: true, user: userCredential.user };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: error.message };
    }
  };

  const register = async (
    email,
    password,
    name,
    role,
    studentAcademicSelection = null,
  ) => {
    try {
      if (role !== "student") {
        // Staff roles are provisioned from authorizedUsers so only known
        // lecturers, PRLs, and PLs can self-register into the mobile app.
        const authorizedQuery = query(
          collection(db, "authorizedUsers"),
          where("name", "==", name.trim()),
          where("role", "==", role),
          limit(1),
        );

        const querySnapshot = await getDocs(authorizedQuery);

        if (querySnapshot.empty) {
          return {
            success: false,
            error:
              "Your name is not authorized for this role. Please check your name matches university records.",
          };
        }

        const authorizedUserDoc = querySnapshot.docs[0].data();
        const facultyID = authorizedUserDoc.faculty;
        const reportsToPRL = authorizedUserDoc.reportsToPRL || null;
        const reportsToPL = authorizedUserDoc.reportsToPL || null;

        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );
        const user = userCredential.user;

        await setDoc(doc(db, "users", user.uid), {
          uid: user.uid,
          email: user.email,
          name: name.trim(),
          role: role,
          facultyID: facultyID,
          reportsToPRL: reportsToPRL,
          reportsToPL: reportsToPL,
          createdAt: serverTimestamp(),
        });

        return { success: true, user };
      } else {
        // Student registration keeps multi-class enrollment as the canonical
        // model while still populating legacy single-class fields.
        const studentValidation = await validateStudentRegistrationSelection(
          studentAcademicSelection || {},
        );

        if (!studentValidation.valid) {
          return {
            success: false,
            error: studentValidation.error,
          };
        }

        const studentProfile = studentValidation.data;
        const classIDs = Array.isArray(studentProfile.classIDs)
          ? studentProfile.classIDs.filter(Boolean)
          : studentProfile.classID
            ? [studentProfile.classID]
            : [];

        if (!classIDs.length) {
          return {
            success: false,
            error: "Please select at least one class before registering.",
          };
        }

        const userCredential = await createUserWithEmailAndPassword(
          auth,
          email,
          password,
        );
        const user = userCredential.user;
        const userRef = doc(db, "users", user.uid);

        await runTransaction(db, async (transaction) => {
          const existingUserDoc = await transaction.get(userRef);

          if (existingUserDoc.exists()) {
            const existingData = existingUserDoc.data();
            if (existingData.classRegistrationCounted) {
              return;
            }

            throw new Error("User registration already exists.");
          }

          transaction.set(userRef, {
            uid: user.uid,
            email: user.email,
            name: name.trim(),
            role: role,
            facultyID: studentProfile.facultyID,
            facultyName: studentProfile.facultyName,
            courseID: studentProfile.courseID,
            courseCode: studentProfile.courseCode,
            courseName: studentProfile.courseName,
            year: studentProfile.year,
            classID: classIDs[0] || null,
            className: studentProfile.className || null,
            classIDs,
            classRegistrationCounted: true,
            createdAt: serverTimestamp(),
          });

          classIDs.forEach((classID) => {
            transaction.update(doc(db, "classes", classID), {
              totalRegisteredStudents: increment(1),
            });
          });
        });

        await Promise.all(
          classIDs.map((classID) =>
            addDoc(collection(db, "studentEnrollments"), {
              studentUID: user.uid,
              classID,
              courseID: studentProfile.courseID,
              year: studentProfile.year,
              createdAt: serverTimestamp(),
            }),
          ),
        );

        return { success: true, user };
      }
    } catch (error) {
      console.error("Register error:", error);
      return { success: false, error: error.message };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      return { success: true };
    } catch (error) {
      console.error("Logout error:", error);
      return { success: false, error: error.message };
    }
  };

  const value = {
    user,
    name,
    role,
    facultyID,
    courseID,
    year,
    classID,
    classIDs,
    reportsToPRL,
    reportsToPL,
    loading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
