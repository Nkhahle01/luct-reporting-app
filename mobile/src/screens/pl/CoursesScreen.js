import React, { useState, useEffect } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  serverTimestamp,
  doc,
  updateDoc,
} from "firebase/firestore";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import HeaderBar from "../../components/layout/HeaderBar";
import EmptyState from "../../components/common/EmptyState";
import AppCard from "../../components/common/AppCard";
import AppButton from "../../components/common/AppButton";
import AppText from "../../components/common/AppText";
import {
  colors,
  radii,
  spacing,
  typography,
  shadows,
  getRolePalette,
} from "../../styles/theme";

export default function CoursesScreen() {
  const { facultyID, role } = useAuth();
  const palette = getRolePalette(role);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [courseCode, setCourseCode] = useState("");
  const [courseName, setCourseName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!facultyID) {
      setCourses([]);
      setLoading(false);
      return;
    }

    const coursesRef = collection(db, "courses");
    const coursesQuery = query(coursesRef, where("facultyID", "==", facultyID));

    const unsubscribe = onSnapshot(
      coursesQuery,
      (snapshot) => {
        const coursesData = snapshot.docs.map((courseDoc) => ({
          id: courseDoc.id,
          ...courseDoc.data(),
        }));
        setCourses(coursesData);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching courses:", error);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [facultyID]);

  const resetForm = () => {
    setCourseCode("");
    setCourseName("");
    setEditingCourse(null);
  };

  const openCreateModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (course) => {
    setEditingCourse(course);
    setCourseCode(course.courseCode || "");
    setCourseName(course.courseName || "");
    setModalVisible(true);
  };

  const saveCourse = async () => {
    if (!courseName || !courseCode) {
      Alert.alert("Error", "Please enter course name and code");
      return;
    }

    setSubmitting(true);

    try {
      const payload = {
        courseCode: courseCode.trim().toUpperCase(),
        courseName: courseName.trim(),
        facultyID,
      };

      if (editingCourse) {
        await updateDoc(doc(db, "courses", editingCourse.id), payload);
        Alert.alert("Success", "Course updated successfully!");
      } else {
        await addDoc(collection(db, "courses"), {
          ...payload,
          createdAt: serverTimestamp(),
        });
        Alert.alert("Success", "Course added successfully!");
      }

      setModalVisible(false);
      resetForm();
    } catch (error) {
      console.error("Error saving course:", error);
      Alert.alert("Error", "Failed to save course. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar title="Faculty Courses" color={palette.accent} />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={palette.button} />
          <AppText color={palette.secondaryText} style={styles.loadingText}>
            Loading courses...
          </AppText>
        </View>
      ) : (
        <FlatList
          data={courses}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => openEditModal(item)}
              activeOpacity={0.85}
            >
              <AppCard
                backgroundColor={palette.surface}
                borderColor={palette.border}
              >
                <AppText
                  color={palette.border}
                  size={typography.caption}
                  weight="600"
                  style={styles.courseCode}
                >
                  {item.courseCode}
                </AppText>
                <AppText
                  color={palette.accent}
                  size={typography.body}
                  weight="700"
                  style={styles.courseName}
                >
                  {item.courseName}
                </AppText>
                <AppText color={palette.secondaryText} size={13}>
                  Tap to edit
                </AppText>
              </AppCard>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <EmptyState
              title="No courses found"
              subtitle="Add your first course to get started"
              textColor={palette.secondaryText}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity
        style={[styles.fab, shadows.floating, { backgroundColor: palette.button }]}
        onPress={openCreateModal}
        activeOpacity={0.85}
      >
        <AppText color={palette.buttonText} size={32} weight="700" style={styles.fabText}>
          +
        </AppText>
      </TouchableOpacity>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: palette.surface }]}>
            <AppText
              color={palette.accent}
              size={typography.sectionTitle}
              weight="700"
              align="center"
              style={styles.modalTitle}
            >
              {editingCourse ? "Edit Course" : "Add New Course"}
            </AppText>

            <AppText color={palette.accent} size={typography.caption} weight="600" style={styles.label}>
              Course Code:
            </AppText>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.mutedSurface,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              value={courseCode}
              onChangeText={setCourseCode}
              placeholder="Enter course code"
              placeholderTextColor={palette.secondaryText}
              autoCapitalize="characters"
            />

            <AppText color={palette.accent} size={typography.caption} weight="600" style={styles.label}>
              Course Name:
            </AppText>
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.mutedSurface,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              value={courseName}
              onChangeText={setCourseName}
              placeholder="Enter course name"
              placeholderTextColor={palette.secondaryText}
            />

            <View style={styles.modalButtons}>
              <AppButton
                label="Cancel"
                variant="secondary"
                borderColor={palette.border}
                textColor={palette.text}
                onPress={() => {
                  setModalVisible(false);
                  resetForm();
                }}
                disabled={submitting}
                style={styles.modalButton}
              />
              <AppButton
                label={editingCourse ? "Save Changes" : "Add Course"}
                onPress={saveCourse}
                loading={submitting}
                backgroundColor={palette.button}
                textColor={palette.buttonText}
                style={styles.modalButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: spacing.sm,
  },
  listContainer: {
    paddingBottom: spacing.xl,
  },
  courseCode: {
    marginBottom: spacing.xs,
  },
  courseName: {
    marginBottom: spacing.sm,
  },
  fab: {
    position: "absolute",
    right: spacing.xl,
    bottom: spacing.xl,
    borderRadius: radii.pill,
    width: 56,
    height: 56,
    justifyContent: "center",
    alignItems: "center",
  },
  fabText: {
    lineHeight: 36,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  modalContainer: {
    borderRadius: radii.lg,
    padding: spacing.xxl,
    width: "90%",
    maxHeight: "80%",
  },
  modalTitle: {
    marginBottom: spacing.xl,
  },
  label: {
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.md,
    fontSize: typography.body,
    marginBottom: spacing.lg,
  },
  modalButtons: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  modalButton: {
    flex: 1,
  },
});
