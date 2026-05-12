import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import LoadingState from "../../components/common/LoadingState";
import AppText from "../../components/common/AppText";
import {
  subscribeToClassesByCourseAndYear,
  subscribeToCoursesByFaculty,
  subscribeToFaculties,
  YEAR_OPTIONS,
} from "../../utils/academic";
import { colors, radii, spacing, typography } from "../../styles/theme";

const ROLE_OPTIONS = ["student", "lecturer", "prl", "pl"];

export default function RegisterScreen() {
  const { register } = useAuth();
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("student");
  const [submitting, setSubmitting] = useState(false);

  const [faculties, setFaculties] = useState([]);
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);

  const [selectedFacultyID, setSelectedFacultyID] = useState("");
  const [selectedCourseID, setSelectedCourseID] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [selectedClasses, setSelectedClasses] = useState([]);

  const [loadingFaculties, setLoadingFaculties] = useState(true);
  const [loadingCourses, setLoadingCourses] = useState(false);
  const [loadingClasses, setLoadingClasses] = useState(false);

  const [facultyListEmpty, setFacultyListEmpty] = useState(false);
  const [courseListEmpty, setCourseListEmpty] = useState(false);
  const [classListEmpty, setClassListEmpty] = useState(false);

  const [facultyModalVisible, setFacultyModalVisible] = useState(false);
  const [courseModalVisible, setCourseModalVisible] = useState(false);
  const [yearModalVisible, setYearModalVisible] = useState(false);
  const [classModalVisible, setClassModalVisible] = useState(false);

  useEffect(() => {
    setLoadingFaculties(true);

    return subscribeToFaculties(
      (fetchedFaculties) => {
        setFaculties(fetchedFaculties);
        setFacultyListEmpty(fetchedFaculties.length === 0);
        setLoadingFaculties(false);
      },
      (error) => {
        console.error("Error loading faculties:", error);
        setFacultyListEmpty(true);
        setLoadingFaculties(false);
      },
    );
  }, []);

  useEffect(() => {
    if (role !== "student") {
      setSelectedFacultyID("");
      setSelectedCourseID("");
      setSelectedYear("");
      setSelectedClasses([]);
      setCourses([]);
      setClasses([]);
      setCourseListEmpty(false);
      setClassListEmpty(false);
      setLoadingCourses(false);
      setLoadingClasses(false);
      return;
    }

    setSelectedCourseID("");
    setSelectedYear("");
    setSelectedClasses([]);
    setClasses([]);
    setCourseListEmpty(false);
    setClassListEmpty(false);

    if (!selectedFacultyID) {
      setCourses([]);
      setLoadingCourses(false);
      return () => {};
    }

    setLoadingCourses(true);

    return subscribeToCoursesByFaculty(
      selectedFacultyID,
      (fetchedCourses) => {
        setCourses(fetchedCourses);
        setCourseListEmpty(fetchedCourses.length === 0);
        setLoadingCourses(false);
      },
      (error) => {
        console.error("Error loading courses:", error);
        setCourses([]);
        setCourseListEmpty(true);
        setLoadingCourses(false);
      },
    );
  }, [role, selectedFacultyID]);

  useEffect(() => {
    setSelectedClasses([]);
    setClasses([]);
    setClassListEmpty(false);

    if (role !== "student" || !selectedCourseID || !selectedYear) {
      setLoadingClasses(false);
      return () => {};
    }

    setLoadingClasses(true);

    return subscribeToClassesByCourseAndYear(
      {
        courseID: selectedCourseID,
        year: selectedYear,
      },
      (fetchedClasses) => {
        const mappedClasses = fetchedClasses.map((classItem) => ({
          ...classItem,
          label:
            classItem.className ||
            `${classItem.moduleName} (${classItem.moduleCode})`,
          value: classItem.id,
        }));

        setClasses(mappedClasses);
        setClassListEmpty(mappedClasses.length === 0);
        setLoadingClasses(false);
      },
      (error) => {
        console.error("Error loading classes:", error);
        setClasses([]);
        setClassListEmpty(true);
        setLoadingClasses(false);
      },
    );
  }, [role, selectedCourseID, selectedYear]);

  useEffect(() => {
    if (
      selectedFacultyID &&
      !faculties.some((faculty) => faculty.id === selectedFacultyID)
    ) {
      setSelectedFacultyID("");
    }
  }, [faculties, selectedFacultyID]);

  useEffect(() => {
    if (
      selectedCourseID &&
      !courses.some((course) => course.courseID === selectedCourseID)
    ) {
      setSelectedCourseID("");
    }
  }, [courses, selectedCourseID]);

  const selectedFaculty = useMemo(
    () => faculties.find((faculty) => faculty.id === selectedFacultyID),
    [faculties, selectedFacultyID],
  );
  const selectedCourse = useMemo(
    () => courses.find((course) => course.courseID === selectedCourseID),
    [courses, selectedCourseID],
  );
  const selectedClassLabels = useMemo(
    () =>
      classes
        .filter((classItem) => selectedClasses.includes(classItem.value))
        .map((classItem) => classItem.label),
    [classes, selectedClasses],
  );

  const toggleClass = (classID) => {
    setSelectedClasses((previousSelectedClasses) =>
      previousSelectedClasses.includes(classID)
        ? previousSelectedClasses.filter(
            (selectedClassID) => selectedClassID !== classID,
          )
        : [...previousSelectedClasses, classID],
    );
  };

  const handleRegister = async () => {
    if (!email || !password || !name) {
      Alert.alert("Error", "Please fill in all fields.");
      return;
    }

    if (
      role === "student" &&
      (!selectedFacultyID || !selectedCourseID || !selectedYear)
    ) {
      Alert.alert(
        "Missing Details",
        "Please select a faculty, course, and year of study.",
      );
      return;
    }

    if (role === "student" && !selectedClasses.length) {
      Alert.alert(
        "Missing Classes",
        "Please select at least one class for your registration.",
      );
      return;
    }

    setSubmitting(true);

    try {
      const result = await register(email, password, name, role, {
        facultyID: selectedFacultyID,
        courseID: selectedCourseID,
        year: selectedYear,
        classIDs: selectedClasses,
      });

      if (!result.success) {
        Alert.alert("Registration Failed", result.error);
        return;
      }

      Alert.alert("Success", "Account created successfully.");
      router.replace(`/${role}`);
    } catch (error) {
      console.error("Registration crash:", error);
      Alert.alert("Error", "Something went wrong during registration.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderSelector = ({
    label,
    value,
    placeholder,
    onPress,
    disabled = false,
  }) => (
    <>
      <AppText color={colors.textInverse} size={typography.caption} style={styles.label}>
        {label}
      </AppText>
      <TouchableOpacity
        style={[styles.selectorButton, disabled && styles.selectorButtonDisabled]}
        onPress={onPress}
        disabled={disabled}
      >
        <AppText
          color={value ? colors.textInverse : colors.textSubtle}
          size={typography.body}
          style={disabled ? styles.disabledText : null}
        >
          {value || placeholder}
        </AppText>
      </TouchableOpacity>
    </>
  );

  const renderOptionModal = ({
    visible,
    title,
    options,
    selectedValue,
    onSelect,
    onClose,
    emptyText,
  }) => (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <AppText
            color={colors.accentStrong}
            size={typography.sectionTitle}
            weight="700"
            align="center"
            style={styles.modalTitle}
          >
            {title}
          </AppText>
          <FlatList
            data={options}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  item.value === selectedValue && styles.optionButtonSelected,
                ]}
                onPress={() => {
                  onSelect(item.value);
                  onClose();
                }}
              >
                <AppText color={colors.textInverse} size={typography.body} weight="600">
                  {item.label}
                </AppText>
                {item.description ? (
                  <AppText color={colors.textSubtle} size={typography.small} style={styles.optionDescription}>
                    {item.description}
                  </AppText>
                ) : null}
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <AppText
                color={colors.textSubtle}
                align="center"
                style={styles.emptyOptionText}
              >
                {emptyText}
              </AppText>
            }
            showsVerticalScrollIndicator={false}
          />
          <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
            <AppText color={colors.textInverse} weight="600">
              Close
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  const renderMultiSelectModal = ({
    visible,
    title,
    options,
    selectedValues,
    onToggle,
    onClose,
    emptyText,
  }) => (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <AppText
            color={colors.accentStrong}
            size={typography.sectionTitle}
            weight="700"
            align="center"
            style={styles.modalTitle}
          >
            {title}
          </AppText>
          <FlatList
            data={options}
            keyExtractor={(item) => item.value}
            renderItem={({ item }) => {
              const isSelected = selectedValues.includes(item.value);

              return (
                <TouchableOpacity
                  style={[
                    styles.optionButton,
                    isSelected && styles.optionButtonSelected,
                  ]}
                  onPress={() => onToggle(item.value)}
                >
                  <AppText color={colors.textInverse} size={typography.body} weight="600">
                    {item.label}
                  </AppText>
                  {item.description ? (
                    <AppText color={colors.textSubtle} size={typography.small} style={styles.optionDescription}>
                      {item.description}
                    </AppText>
                  ) : null}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <AppText
                color={colors.textSubtle}
                align="center"
                style={styles.emptyOptionText}
              >
                {emptyText}
              </AppText>
            }
            showsVerticalScrollIndicator={false}
          />
          <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
            <AppText color={colors.textInverse} weight="600">
              Done
            </AppText>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <AppText
        color={colors.accentStrong}
        size={typography.title}
        weight="700"
        align="center"
        style={styles.title}
      >
        Register
      </AppText>

      <TextInput
        placeholder="Full Name"
        placeholderTextColor={colors.textSubtle}
        style={styles.input}
        value={name}
        onChangeText={setName}
        editable={!submitting}
      />

      <TextInput
        placeholder="Email"
        placeholderTextColor={colors.textSubtle}
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        editable={!submitting}
      />

      <TextInput
        placeholder="Password"
        placeholderTextColor={colors.textSubtle}
        style={styles.input}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        editable={!submitting}
      />

      <AppText color={colors.textInverse} size={typography.caption} style={styles.label}>
        Select Role
      </AppText>

      <View style={styles.roleContainer}>
        {ROLE_OPTIONS.map((roleOption) => (
          <TouchableOpacity
            key={roleOption}
            style={[
              styles.roleButton,
              role === roleOption && styles.roleButtonSelected,
            ]}
            onPress={() => setRole(roleOption)}
            disabled={submitting}
          >
            <AppText color={colors.textInverse} weight="600">
              {roleOption.toUpperCase()}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>

      {role === "student" ? (
        <View style={styles.studentSection}>
          <AppText
            color={colors.accentStrong}
            size={typography.body}
            weight="700"
            style={styles.sectionTitle}
          >
            Student Academic Details
          </AppText>

          {loadingFaculties ? (
            <LoadingState
              color={colors.accentStrong}
              label="Loading faculties..."
              textColor={colors.textInverse}
              compact
            />
          ) : (
            renderSelector({
              label: "Faculty",
              value: selectedFaculty?.name || selectedFaculty?.facultyName || "",
              placeholder: "Select faculty",
              onPress: () => setFacultyModalVisible(true),
            })
          )}

          {!loadingFaculties && facultyListEmpty ? (
            <AppText color={colors.textSubtle} size={typography.small} style={styles.helperText}>
              No faculties were found. A fallback list is being shown where available.
            </AppText>
          ) : null}

          {loadingCourses ? (
            <LoadingState
              color={colors.accentStrong}
              label="Loading courses..."
              textColor={colors.textInverse}
              compact
            />
          ) : (
            renderSelector({
              label: "Course",
              value: selectedCourse
                ? `${selectedCourse.courseCode} - ${selectedCourse.courseName}`
                : "",
              placeholder: selectedFacultyID
                ? "Select course"
                : "Select faculty first",
              onPress: () => setCourseModalVisible(true),
              disabled: !selectedFacultyID,
            })
          )}

          {!loadingCourses && selectedFacultyID && courseListEmpty ? (
            <AppText color={colors.textSubtle} size={typography.small} style={styles.helperText}>
              No courses were found for the selected faculty.
            </AppText>
          ) : null}

          {renderSelector({
            label: "Year of Study",
            value: selectedYear ? `Year ${selectedYear}` : "",
            placeholder: "Select year",
            onPress: () => setYearModalVisible(true),
          })}

          {loadingClasses ? (
            <LoadingState
              color={colors.accentStrong}
              label="Loading classes..."
              textColor={colors.textInverse}
              compact
            />
          ) : (
            renderSelector({
              label: "Classes",
              value: selectedClassLabels.length
                ? `${selectedClassLabels.length} classes selected`
                : "",
              placeholder:
                selectedCourseID && selectedYear
                  ? "Select classes"
                  : "Select course and year first",
              onPress: () => setClassModalVisible(true),
              disabled: !selectedCourseID || !selectedYear,
            })
          )}

          {!loadingClasses && selectedCourseID && selectedYear && classListEmpty ? (
            <AppText color={colors.textSubtle} size={typography.small} style={styles.helperText}>
              No classes were found for the selected course and year.
            </AppText>
          ) : null}
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
        onPress={handleRegister}
        disabled={submitting}
      >
        <AppText color={colors.textInverse} size={typography.body} weight="700">
          {submitting ? "Registering..." : "Register"}
        </AppText>
      </TouchableOpacity>

      {renderOptionModal({
        visible: facultyModalVisible,
        title: "Select Faculty",
        options: faculties.map((faculty) => ({
          value: faculty.id,
          label: faculty.name || faculty.facultyName || faculty.code || faculty.id,
          description: faculty.code || "",
        })),
        selectedValue: selectedFacultyID,
        onSelect: setSelectedFacultyID,
        onClose: () => setFacultyModalVisible(false),
        emptyText: "No faculties available",
      })}

      {renderOptionModal({
        visible: courseModalVisible,
        title: "Select Course",
        options: courses.map((course) => ({
          value: course.courseID,
          label: `${course.courseCode} - ${course.courseName}`,
          description: course.facultyID || "",
        })),
        selectedValue: selectedCourseID,
        onSelect: setSelectedCourseID,
        onClose: () => setCourseModalVisible(false),
        emptyText: selectedFacultyID
          ? "No courses found for this faculty"
          : "Select a faculty first",
      })}

      {renderOptionModal({
        visible: yearModalVisible,
        title: "Select Year of Study",
        options: YEAR_OPTIONS.map((yearOption) => ({
          value: String(yearOption),
          label: `Year ${yearOption}`,
        })),
        selectedValue: selectedYear,
        onSelect: setSelectedYear,
        onClose: () => setYearModalVisible(false),
        emptyText: "No years available",
      })}

      {renderMultiSelectModal({
        visible: classModalVisible,
        title: "Select Classes",
        options: classes.map((classItem) => ({
          value: classItem.value,
          label: classItem.label,
          description: classItem.lecturerName
            ? `Lecturer: ${classItem.lecturerName}`
            : classItem.moduleCode || "",
        })),
        selectedValues: selectedClasses,
        onToggle: toggleClass,
        onClose: () => setClassModalVisible(false),
        emptyText:
          selectedCourseID && selectedYear
            ? "No classes found for this course and year"
            : "Select a course and year first",
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
    backgroundColor: colors.darkBackground,
  },
  container: {
    padding: spacing.xl,
    paddingVertical: 36,
  },
  title: {
    marginBottom: spacing.xl,
  },
  input: {
    backgroundColor: colors.darkSurface,
    color: colors.textInverse,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.sm,
    padding: spacing.md,
    fontSize: typography.body,
    marginBottom: spacing.md,
  },
  label: {
    marginBottom: spacing.sm,
  },
  roleContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: spacing.lg,
  },
  roleButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.accent,
    marginRight: spacing.sm,
    marginBottom: spacing.sm,
  },
  roleButtonSelected: {
    backgroundColor: colors.accent,
  },
  studentSection: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  selectorButton: {
    backgroundColor: colors.darkSurface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.accent,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    marginBottom: spacing.md,
  },
  selectorButtonDisabled: {
    opacity: 0.5,
  },
  disabledText: {
    opacity: 0.8,
  },
  helperText: {
    marginTop: -2,
    marginBottom: spacing.md,
  },
  submitButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.sm,
    padding: spacing.md,
    alignItems: "center",
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    justifyContent: "flex-end",
  },
  modalContainer: {
    backgroundColor: "#111111",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.xl,
    maxHeight: "72%",
  },
  modalTitle: {
    marginBottom: spacing.lg,
  },
  optionButton: {
    backgroundColor: colors.darkSurface,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.sm,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  optionButtonSelected: {
    backgroundColor: "#2d1442",
  },
  optionDescription: {
    marginTop: spacing.xs,
  },
  emptyOptionText: {
    marginVertical: spacing.xl,
  },
  modalCloseButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.sm,
    padding: spacing.md,
    alignItems: "center",
    marginTop: spacing.sm,
  },
});
