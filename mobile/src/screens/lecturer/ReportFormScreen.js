import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import { colors, radii, spacing, typography } from "../../styles/theme";
import {
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  doc,
  getDoc,
} from "firebase/firestore";

export default function ReportFormScreen() {
  const { user, name } = useAuth();
  const router = useRouter();

  const [formData, setFormData] = useState({
    facultyName: "",
    className: "",
    classID: "",
    facultyID: "",
    courseID: "",
    moduleCode: "",
    moduleName: "",
    weekOfReporting: "",
    dateOfLecture: "",
    courseName: "",
    courseCode: "",
    lecturerName: "",
    actualStudentsPresent: "",
    totalRegisteredStudents: "",
    venue: "",
    scheduledTime: "",
    topicTaught: "",
    learningOutcomes: "",
    recommendations: "",
  });

  const [assignedClasses, setAssignedClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState(null);
  const [classModalVisible, setClassModalVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingClasses, setIsFetchingClasses] = useState(true);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  useEffect(() => {
    if (!user?.uid) {
      setAssignedClasses([]);
      setIsFetchingClasses(false);
      return;
    }

    const classesQuery = query(
      collection(db, "classes"),
      where("lecturerUID", "==", user.uid),
    );

    const unsubscribe = onSnapshot(
      classesQuery,
      async (snapshot) => {
        const classesData = await Promise.all(
          snapshot.docs.map(async (classDoc) => {
            const classData = classDoc.data();
            let facultyName = classData.facultyID || "";

            if (classData.facultyID) {
              try {
                const facultyDoc = await getDoc(
                  doc(db, "faculties", classData.facultyID),
                );
                if (facultyDoc.exists()) {
                  facultyName = facultyDoc.data().name || classData.facultyID;
                }
              } catch (error) {
                console.error("Error fetching faculty name:", error);
              }
            }

            return {
              id: classDoc.id,
              ...classData,
              classId: classDoc.id,
              courseId: classData.courseId || classData.courseID || "",
              lecturerId: classData.lecturerId || classData.lecturerUID || "",
              className:
                classData.className ||
                classData.moduleName ||
                `${classData.courseCode} Year ${classData.year}`,
              facultyName,
            };
          }),
        );

        setAssignedClasses(classesData);
        setIsFetchingClasses(false);
      },
      (error) => {
        console.error("Error fetching assigned classes:", error);
        setAssignedClasses([]);
        setIsFetchingClasses(false);
      },
    );

    return () => unsubscribe();
  }, [user]);

  const handleClassSelect = (classItem) => {
    setSelectedClass(classItem);
    setFormData((prev) => ({
      ...prev,
      facultyName: classItem.facultyName || classItem.facultyID || "",
      className:
        classItem.className ||
        `${classItem.courseCode} Year ${classItem.year}`,
      classID: classItem.id,
      facultyID: classItem.facultyID || "",
      courseID: classItem.courseId || classItem.courseID || "",
      moduleCode: classItem.moduleCode || "",
      moduleName: classItem.moduleName || "",
      courseName: classItem.courseName || classItem.moduleName || "",
      courseCode: classItem.courseCode || classItem.moduleCode || "",
      lecturerName: classItem.lecturerName || name || "",
      totalRegisteredStudents: String(classItem.totalRegisteredStudents || ""),
    }));
    setClassModalVisible(false);
  };

  const validateForm = () => {
    if (!selectedClass?.id) {
      Alert.alert("Validation Error", "Please select a class before submitting");
      return false;
    }

    const requiredFields = [
      "facultyName",
      "weekOfReporting",
      "dateOfLecture",
      "lecturerName",
      "actualStudentsPresent",
      "venue",
      "scheduledTime",
      "topicTaught",
      "learningOutcomes",
      "recommendations",
    ];

    const cleanedData = {};
    for (const key in formData) {
      cleanedData[key] = formData[key]?.toString().trim();
    }

    for (const field of requiredFields) {
      if (!cleanedData[field] || cleanedData[field] === "") {
        const fieldName = field
          .replace(/([A-Z])/g, " $1")
          .replace(/^./, (str) => str.toUpperCase());

        Alert.alert("Validation Error", `${fieldName} is required`);
        return false;
      }
    }

    if (isNaN(formData.actualStudentsPresent)) {
      Alert.alert(
        "Validation Error",
        "Actual Students Present must be a number",
      );
      return false;
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!user || !user.uid) {
      Alert.alert("User not ready, please wait or re-login");
      return;
    }

    if (!selectedClass?.id) {
      Alert.alert("Validation Error", "Please select a class before submitting");
      return;
    }

    const isAssignedToLecturer =
      selectedClass.lecturerUID === user.uid ||
      selectedClass.lecturerId === user.uid;

    if (!isAssignedToLecturer) {
      Alert.alert(
        "Validation Error",
        "You can only submit reports for classes assigned to you.",
      );
      return;
    }

    const validationPassed = validateForm();
    if (!validationPassed) {
      return;
    }

    setIsLoading(true);
    try {
      const reportData = {
        facultyName: formData.facultyName.trim(),
        className: formData.className.trim(),
        classID: selectedClass.id,
        classId: selectedClass.id,
        facultyID: formData.facultyID.trim(),
        courseID: formData.courseID.trim(),
        courseId: formData.courseID.trim(),
        programmeCourseCode: selectedClass?.courseCode || "",
        moduleCode: selectedClass.moduleCode || "",
        moduleName: selectedClass.moduleName || "",
        year: Number(selectedClass?.year || 0),
        weekOfReporting: formData.weekOfReporting.trim(),
        dateOfLecture: formData.dateOfLecture.trim(),
        courseName: formData.courseName.trim(),
        courseCode: formData.courseCode.trim(),
        lecturerName: formData.lecturerName.trim(),
        actualStudentsPresent: Number(formData.actualStudentsPresent),
        totalRegisteredStudents: Number(formData.totalRegisteredStudents),
        venue: formData.venue.trim(),
        scheduledTime: formData.scheduledTime.trim(),
        topicTaught: formData.topicTaught.trim(),
        learningOutcomes: formData.learningOutcomes.trim(),
        recommendations: formData.recommendations.trim(),
        lecturerUID: selectedClass.lecturerUID || user.uid,
        lecturerId:
          selectedClass.lecturerId || selectedClass.lecturerUID || user.uid,
        status: "pending",
        createdAt: serverTimestamp(),
      };

      await addDoc(collection(db, "reports"), reportData);

      Alert.alert("Success", "Report submitted successfully!");
      resetForm();
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedClass(null);
    setFormData({
      facultyName: "",
      className: "",
      classID: "",
      facultyID: "",
      courseID: "",
      moduleCode: "",
      moduleName: "",
      weekOfReporting: "",
      dateOfLecture: "",
      courseName: "",
      courseCode: "",
      lecturerName: "",
      actualStudentsPresent: "",
      totalRegisteredStudents: "",
      venue: "",
      scheduledTime: "",
      topicTaught: "",
      learningOutcomes: "",
      recommendations: "",
    });
  };

  const renderAssignedClassLabel = () => {
    if (!selectedClass) {
      return "Select assigned class";
    }

    return `${selectedClass.moduleName} (${selectedClass.moduleCode})`;
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1 }}
    >
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>Submit Lecture Report</Text>
        <Text style={styles.subtitle}>Fill in all the details below</Text>

        <Text style={styles.inputLabel}>Assigned Class</Text>
        <TouchableOpacity
          style={styles.selector}
          onPress={() => setClassModalVisible(true)}
          disabled={isLoading || isFetchingClasses}
        >
          <Text
            style={[
              styles.selectorText,
              !selectedClass && styles.selectorPlaceholder,
            ]}
          >
            {isFetchingClasses
              ? "Loading assigned classes..."
              : renderAssignedClassLabel()}
          </Text>
        </TouchableOpacity>

        <Text style={styles.inputLabel}>Faculty Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Auto-filled from selected class"
          value={formData.facultyName || ""}
          editable={false}
        />

        <Text style={styles.inputLabel}>Course Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Auto-filled from selected class"
          value={formData.courseName || ""}
          editable={false}
        />

        <Text style={styles.inputLabel}>Course Code</Text>
        <TextInput
          style={styles.input}
          placeholder="Auto-filled from selected class"
          value={formData.courseCode || ""}
          editable={false}
          autoCapitalize="characters"
        />

        <Text style={styles.inputLabel}>Lecturer Name</Text>
        <TextInput
          style={styles.input}
          placeholder="Auto-filled from selected class"
          value={formData.lecturerName || ""}
          editable={false}
        />

        <Text style={styles.inputLabel}>Week of Reporting</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Week 1"
          value={formData.weekOfReporting || ""}
          onChangeText={(value) => handleInputChange("weekOfReporting", value)}
          editable={!isLoading}
        />

        <Text style={styles.inputLabel}>Date of Lecture</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 2024-01-15"
          value={formData.dateOfLecture || ""}
          onChangeText={(value) => handleInputChange("dateOfLecture", value)}
          editable={!isLoading}
        />

        <Text style={styles.inputLabel}>Actual Students Present</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 45"
          value={formData.actualStudentsPresent || ""}
          onChangeText={(value) =>
            handleInputChange("actualStudentsPresent", value)
          }
          keyboardType="numeric"
          editable={!isLoading}
        />

        <Text style={styles.inputLabel}>Total Registered Students</Text>
        <View style={styles.inputContainer}>
          <TextInput
            style={[styles.input, styles.inputWithLabel]}
            placeholder="Auto-filled from selected class"
            value={formData.totalRegisteredStudents || ""}
            editable={false}
            keyboardType="numeric"
          />
        </View>

        <Text style={styles.inputLabel}>Venue</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Room 101"
          value={formData.venue || ""}
          onChangeText={(value) => handleInputChange("venue", value)}
          editable={!isLoading}
        />

        <Text style={styles.inputLabel}>Scheduled Time</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. 09:00 - 11:00"
          value={formData.scheduledTime || ""}
          onChangeText={(value) => handleInputChange("scheduledTime", value)}
          editable={!isLoading}
        />

        <Text style={styles.inputLabel}>Topic Taught</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="What topic was covered?"
          value={formData.topicTaught || ""}
          onChangeText={(value) => handleInputChange("topicTaught", value)}
          multiline
          numberOfLines={4}
          editable={!isLoading}
        />

        <Text style={styles.inputLabel}>Learning Outcomes</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="What did students achieve?"
          value={formData.learningOutcomes || ""}
          onChangeText={(value) =>
            handleInputChange("learningOutcomes", value)
          }
          multiline
          numberOfLines={4}
          editable={!isLoading}
        />

        <Text style={styles.inputLabel}>Recommendations</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Any suggestions or issues?"
          value={formData.recommendations || ""}
          onChangeText={(value) => handleInputChange("recommendations", value)}
          multiline
          numberOfLines={4}
          editable={!isLoading}
        />

        {isLoading ? (
          <ActivityIndicator
            size="large"
            color="#007AFF"
            style={styles.loader}
          />
        ) : (
          <TouchableOpacity
            disabled={!user || !user.uid || isLoading || !selectedClass}
            style={styles.button}
            onPress={handleSubmit}
          >
            <Text style={styles.buttonText}>Submit Report</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
          disabled={isLoading}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal
        visible={classModalVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setClassModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Select Assigned Class</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {assignedClasses.length > 0 ? (
                assignedClasses.map((classItem) => (
                  <TouchableOpacity
                    key={classItem.id}
                    style={styles.classOption}
                    onPress={() => handleClassSelect(classItem)}
                  >
                    <Text style={styles.classOptionTitle}>
                      {classItem.moduleName} ({classItem.moduleCode})
                    </Text>
                    <Text style={styles.classOptionMeta}>
                      {classItem.courseCode} • Year {classItem.year}
                    </Text>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyOptionText}>
                  No assigned classes found
                </Text>
              )}
            </ScrollView>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setClassModalVisible(false)}
            >
              <Text style={styles.cancelButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: colors.darkBackground,
  },
  container: {
    padding: spacing.xl,
    paddingBottom: 40,
  },
  title: {
    fontSize: typography.title,
    fontWeight: "bold",
    color: colors.accentStrong,
    textAlign: "center",
    marginBottom: 8,
    marginTop: 20,
  },
  subtitle: {
    fontSize: typography.body,
    color: colors.textSubtle,
    textAlign: "center",
    marginBottom: 32,
  },
  input: {
    backgroundColor: colors.darkSurface,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.md,
    padding: spacing.lg,
    fontSize: typography.body,
    color: colors.textInverse,
    marginBottom: 16,
  },
  selector: {
    backgroundColor: colors.darkSurface,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: 16,
  },
  selectorText: {
    fontSize: typography.body,
    color: colors.textInverse,
  },
  selectorPlaceholder: {
    color: colors.textSubtle,
  },
  inputContainer: {
    position: "relative",
    marginBottom: 16,
  },
  inputWithLabel: {
    marginBottom: 0,
  },
  inputLabel: {
    fontSize: typography.caption,
    fontWeight: "600",
    color: colors.textInverse,
    marginBottom: 6,
    marginLeft: 4,
  },
  textArea: {
    height: 100,
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    padding: spacing.lg,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 12,
  },
  buttonText: {
    color: colors.textInverse,
    fontSize: typography.body,
    fontWeight: "600",
  },
  cancelButton: {
    backgroundColor: colors.darkSurface,
    borderRadius: radii.md,
    padding: spacing.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.accent,
    marginTop: 12,
  },
  cancelButtonText: {
    color: colors.textSubtle,
    fontSize: typography.body,
    fontWeight: "500",
  },
  loader: {
    marginTop: 16,
    marginBottom: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    padding: 20,
  },
  modalContainer: {
    backgroundColor: colors.darkSurface,
    borderRadius: radii.lg,
    padding: spacing.xl,
    maxHeight: "80%",
  },
  modalTitle: {
    fontSize: typography.sectionTitle,
    fontWeight: "bold",
    color: colors.accentStrong,
    marginBottom: 16,
    textAlign: "center",
  },
  classOption: {
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.md,
    padding: 14,
    marginBottom: 12,
    backgroundColor: colors.mutedSurface,
  },
  classOptionTitle: {
    fontSize: typography.body,
    fontWeight: "600",
    color: colors.textInverse,
    marginBottom: 4,
  },
  classOptionMeta: {
    fontSize: typography.caption,
    color: colors.textSubtle,
  },
  emptyOptionText: {
    fontSize: typography.body,
    color: colors.textSubtle,
    textAlign: "center",
    marginVertical: 20,
  },
});
