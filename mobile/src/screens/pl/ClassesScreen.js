import React, { useState, useEffect } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  Alert,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../services/firebase";
import {
  collection,
  query,
  where,
  onSnapshot,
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
  getRolePalette,
} from "../../styles/theme";

export default function ClassesScreen() {
  const { facultyID, role } = useAuth();
  const palette = getRolePalette(role);
  const [classes, setClasses] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!facultyID) {
      setClasses([]);
      setLecturers([]);
      setLoading(false);
      return;
    }

    let classesLoaded = false;
    let lecturersLoaded = false;

    const classesQuery = query(
      collection(db, "classes"),
      where("facultyID", "==", facultyID),
    );

    const lecturersQuery = query(
      collection(db, "users"),
      where("facultyID", "==", facultyID),
      where("role", "==", "lecturer"),
    );

    const unsubscribeClasses = onSnapshot(
      classesQuery,
      (snapshot) => {
        setClasses(
          snapshot.docs.map((classDoc) => ({
            id: classDoc.id,
            ...classDoc.data(),
          })),
        );
        classesLoaded = true;
        if (lecturersLoaded) {
          setLoading(false);
        }
      },
      (error) => {
        console.error("Error fetching classes:", error);
        setLoading(false);
      },
    );

    const unsubscribeLecturers = onSnapshot(
      lecturersQuery,
      (snapshot) => {
        setLecturers(
          snapshot.docs.map((lecturerDoc) => ({
            id: lecturerDoc.id,
            ...lecturerDoc.data(),
          })),
        );
        lecturersLoaded = true;
        if (classesLoaded) {
          setLoading(false);
        }
      },
      (error) => {
        console.error("Error fetching lecturers:", error);
        setLoading(false);
      },
    );

    return () => {
      unsubscribeClasses();
      unsubscribeLecturers();
    };
  }, [facultyID]);

  const assignLecturer = async (lecturer) => {
    if (!selectedClass) {
      return;
    }

    setSubmitting(true);

    try {
      await updateDoc(doc(db, "classes", selectedClass.id), {
        lecturerUID: lecturer.id,
        lecturerId: lecturer.id,
        lecturerName: lecturer.name || "Unknown Lecturer",
      });

      setModalVisible(false);
      setSelectedClass(null);
      Alert.alert("Success", "Lecturer assigned successfully!");
    } catch (error) {
      console.error("Error assigning lecturer:", error);
      Alert.alert("Error", "Failed to assign lecturer. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar title="All Classes" color={palette.text} />

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={palette.button} />
          <AppText color={palette.secondaryText} style={styles.loadingText}>
            Loading classes...
          </AppText>
        </View>
      ) : (
        <FlatList
          data={classes}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => {
                setSelectedClass(item);
                setModalVisible(true);
              }}
              activeOpacity={0.85}
            >
              <AppCard
                backgroundColor={palette.surface}
                borderColor={palette.border}
              >
                <AppText
                  color={palette.text}
                  size={18}
                  weight="600"
                  style={styles.cardTitle}
                >
                  {item.moduleName}
                </AppText>
                <View style={styles.badge}>
                  <AppText color={colors.accent} size={typography.caption} weight="600">
                    {item.moduleCode}
                  </AppText>
                </View>
                <AppText color={palette.secondaryText} size={typography.caption}>
                  Course: {item.courseCode}
                </AppText>
                <AppText color={palette.secondaryText} size={typography.caption} style={styles.metaLine}>
                  Year {item.year}
                </AppText>
                <AppText color={palette.secondaryText} size={typography.caption} style={styles.metaLine}>
                  Assigned Lecturer: {item.lecturerName || item.lecturerUID || "Not assigned"}
                </AppText>
                <AppText color={palette.secondaryText} size={typography.caption} style={styles.metaLine}>
                  {item.totalRegisteredStudents || 0} students
                </AppText>
                <AppText color={colors.accent} size={13} style={styles.hint}>
                  Tap to assign lecturer
                </AppText>
              </AppCard>
            </TouchableOpacity>
          )}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          ListEmptyComponent={
            <EmptyState title="No classes found" textColor={palette.secondaryText} />
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: palette.surface }]}>
            <AppText
              color={palette.text}
              size={typography.sectionTitle}
              weight="700"
              align="center"
              style={styles.modalTitle}
            >
              Assign Lecturer
            </AppText>
            {selectedClass ? (
              <AppText
                color={palette.secondaryText}
                size={typography.caption}
                align="center"
                style={styles.modalSubtitle}
              >
                {selectedClass.moduleName} ({selectedClass.moduleCode})
              </AppText>
            ) : null}

            <FlatList
              data={lecturers}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.lecturerOption,
                    {
                      borderColor: palette.border,
                      backgroundColor: palette.background,
                    },
                  ]}
                  onPress={() => assignLecturer(item)}
                  disabled={submitting}
                >
                  <AppText color={palette.text} size={typography.body} weight="600" style={styles.optionName}>
                    {item.name}
                  </AppText>
                  <AppText color={palette.secondaryText} size={13}>
                    {item.email || item.id}
                  </AppText>
                </TouchableOpacity>
              )}
              keyExtractor={(item) => item.id}
              ListEmptyComponent={
                <AppText
                  color={palette.secondaryText}
                  size={typography.body}
                  align="center"
                  style={styles.emptyLecturerText}
                >
                  No lecturers found
                </AppText>
              }
              showsVerticalScrollIndicator={false}
            />

            <AppButton
              label="Close"
              variant="secondary"
              borderColor={colors.accent}
              textColor={colors.accent}
              onPress={() => setModalVisible(false)}
              disabled={submitting}
              style={styles.closeButton}
            />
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
  cardTitle: {
    marginBottom: spacing.xs,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: colors.lightBackground,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  metaLine: {
    marginTop: spacing.xs,
  },
  hint: {
    marginTop: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    padding: spacing.xl,
  },
  modalContainer: {
    borderRadius: radii.lg,
    padding: spacing.xl,
    maxHeight: "80%",
  },
  modalTitle: {
    marginBottom: spacing.xs,
  },
  modalSubtitle: {
    marginBottom: spacing.lg,
  },
  lecturerOption: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    marginBottom: spacing.sm,
  },
  optionName: {
    marginBottom: spacing.xs,
  },
  emptyLecturerText: {
    marginVertical: spacing.xl,
  },
  closeButton: {
    marginTop: spacing.lg,
  },
});
