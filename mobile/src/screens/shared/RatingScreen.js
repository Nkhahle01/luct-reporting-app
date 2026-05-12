import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import EmptyState from "../../components/common/EmptyState";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import HeaderBar from "../../components/layout/HeaderBar";
import ReportCard from "../../components/reports/ReportCard";
import StarRating from "../../components/ratings/StarRating";
import { subscribeToStudentReports } from "../../services/reportService";
import {
  subscribeToFacultyRatings,
  submitRating,
  subscribeToFacultyRatingSummary,
  subscribeToLecturerRatings,
} from "../../services/ratingService";
import { colors, radii, spacing, typography, getRolePalette } from "../../styles/theme";

export default function RatingScreen({ role: roleProp }) {
  const { user, role: authRole, facultyID, courseID, year, classID, classIDs } =
    useAuth();
  const role = roleProp || authRole;
  const palette = getRolePalette(role);
  const [loading, setLoading] = useState(true);
  const [ratings, setRatings] = useState([]);
  const [reports, setReports] = useState([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [ratingValue, setRatingValue] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);

    if (role === "student") {
      return subscribeToStudentReports(
        { studentUID: user?.uid, facultyID, courseID, year, classID, classIDs },
        ({ reports: studentReports, classes }) => {
          const classMap = new Map(
            classes.map((classItem) => [classItem.id, classItem]),
          );

          const enrichedReports = studentReports.map((report) => {
            const matchingClass = classMap.get(report.classID);

            return {
              ...report,
              classID: report.classID,
              moduleCode: matchingClass?.moduleCode || report.moduleCode,
              moduleName: matchingClass?.moduleName || report.moduleName,
            };
          });

          setReports(enrichedReports);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching student ratings data:", error);
          setLoading(false);
        },
      );
    }

    if (role === "prl") {
      return subscribeToFacultyRatings(
        facultyID,
        (facultyRatings) => {
          setRatings(facultyRatings);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching ratings:", error);
          setLoading(false);
        },
      );
    }

    if (role === "pl") {
      return subscribeToFacultyRatingSummary(
        facultyID,
        (summary) => {
          setRatings(summary);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching faculty ratings:", error);
          setLoading(false);
        },
      );
    }

    if (role === "lecturer") {
      return subscribeToLecturerRatings(
        user?.uid,
        (lecturerRatings) => {
          setRatings(lecturerRatings);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching lecturer ratings:", error);
          setLoading(false);
        },
      );
    }

    setLoading(false);
    return () => {};
  }, [classID, classIDs, courseID, facultyID, role, user?.uid, year]);

  const lecturerAverage = useMemo(() => {
    if (!ratings.length) {
      return 0;
    }

    const total = ratings.reduce(
      (sum, ratingItem) => sum + Number(ratingItem.rating || 0),
      0,
    );

    return (total / ratings.length).toFixed(1);
  }, [ratings]);

  const openRatingModal = (report) => {
    setSelectedReport(report);
    setRatingValue(0);
    setComment("");
    setModalVisible(true);
  };

  const closeRatingModal = () => {
    setModalVisible(false);
    setSelectedReport(null);
    setRatingValue(0);
    setComment("");
  };

  const handleSubmitRating = async () => {
    if (!selectedReport || ratingValue === 0) {
      Alert.alert("Error", "Please select a rating");
      return;
    }

    try {
      setSubmitting(true);
      await submitRating({
        classID: selectedReport.classID || null,
        lecturerUID: selectedReport.lecturerUID,
        lecturerName: selectedReport.lecturerName,
        moduleCode: selectedReport.moduleCode || selectedReport.courseCode,
        rating: ratingValue,
        comment: comment.trim(),
        studentUID: user.uid,
      });
      closeRatingModal();
      Alert.alert("Success", "Rating submitted successfully!");
    } catch (error) {
      console.error("Error submitting rating:", error);
      Alert.alert("Error", "Failed to submit rating. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user?.uid) {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <View style={styles.centered}>
          <Text style={[styles.loadingText, { color: palette.secondaryText }]}>
            Signing in...
          </Text>
        </View>
      </ScreenWrapper>
    );
  }

  const canSubmitStudentRating = role === "student";
  const isAggregatedAdminView = role === "prl" || role === "pl";

  if (role === "student") {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <HeaderBar title="Rate Lecturers" color={palette.text} />
        {loading ? (
          <LoadingState color={palette.button} label="Loading reports..." />
        ) : (
          <FlatList
            data={reports}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => openRatingModal(item)}>
                <ReportCard
                  palette={palette}
                  title={item.lecturerName}
                  subtitle={item.moduleName || item.courseName}
                  meta={item.dateOfLecture}
                />
              </TouchableOpacity>
            )}
            ListEmptyComponent={
              <EmptyState
                title="No reports found"
                subtitle="Submit ratings for completed lectures."
                textColor={palette.secondaryText}
              />
            }
            showsVerticalScrollIndicator={false}
          />
        )}

        <Modal
          visible={modalVisible}
          transparent
          animationType="slide"
          onRequestClose={closeRatingModal}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { backgroundColor: palette.surface }]}>
              {selectedReport ? (
                <>
                  <Text style={[styles.modalTitle, { color: palette.text }]}>
                    Rate {selectedReport.lecturerName}
                  </Text>
                  <Text
                    style={[styles.modalSubtitle, { color: palette.secondaryText }]}
                  >
                    {selectedReport.moduleName || selectedReport.courseName}
                  </Text>

                  <Text style={[styles.modalLabel, { color: palette.text }]}>
                    Rating:
                  </Text>
                  <View style={styles.starRow}>
                    <StarRating
                      value={ratingValue}
                      onChange={setRatingValue}
                      filledColor={colors.accentStrong}
                    />
                  </View>

                  <Text style={[styles.modalLabel, { color: palette.text }]}>
                    Comment (optional):
                  </Text>
                  <TextInput
                    style={[
                      styles.commentInput,
                      {
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={comment}
                    onChangeText={setComment}
                    placeholder="Share your feedback..."
                    placeholderTextColor={palette.secondaryText}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />

                  <View style={styles.modalButtons}>
                    <TouchableOpacity
                      style={[
                        styles.modalCancelButton,
                        { borderColor: palette.border },
                      ]}
                      onPress={closeRatingModal}
                      disabled={submitting}
                    >
                      <Text style={[styles.modalCancelText, { color: palette.text }]}>
                        Cancel
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.modalSubmitButton,
                        { backgroundColor: palette.button },
                        submitting && styles.disabled,
                      ]}
                      onPress={handleSubmitRating}
                      disabled={submitting || !canSubmitStudentRating}
                    >
                      {submitting ? (
                        <ActivityIndicator
                          size="small"
                          color={colors.textInverse}
                        />
                      ) : (
                        <Text style={styles.modalSubmitText}>Submit Rating</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </>
              ) : null}
            </View>
          </View>
        </Modal>
      </ScreenWrapper>
    );
  }

  if (role === "lecturer") {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <HeaderBar title="Student Ratings" color={palette.accent} />
        <View style={styles.averageContainer}>
          <Text style={[styles.averageLabel, { color: palette.text }]}>
            Average Rating:
          </Text>
          <Text style={[styles.averageValue, { color: palette.accent }]}>
            {lecturerAverage}
          </Text>
        </View>

        {loading ? (
          <LoadingState color={palette.button} label="Loading ratings..." />
        ) : (
          <FlatList
            data={ratings}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            renderItem={({ item }) => (
              <ReportCard
                palette={palette}
                title={`${"⭐".repeat(Number(item.rating || 0))}`}
                body={item.comment || "No comment"}
                meta={`Student: ${item.studentUID}`}
              />
            )}
            ListEmptyComponent={
              <EmptyState title="No ratings yet" textColor={palette.secondaryText} />
            }
          />
        )}
      </ScreenWrapper>
    );
  }

  if (role === "pl") {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <HeaderBar title="Lecturer Ratings" color={palette.text} />
        {loading ? (
          <LoadingState color={palette.button} label="Loading ratings..." />
        ) : (
          <FlatList
            data={ratings}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            renderItem={({ item }) => (
              <ReportCard
                palette={palette}
                title={item.lecturerName}
                body={`Average Rating: ${item.averageRating} / 5`}
                meta={`Ratings Submitted: ${item.ratingCount}`}
              />
            )}
            ListEmptyComponent={
              <EmptyState title="No ratings found" textColor={palette.secondaryText} />
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar
        title={isAggregatedAdminView ? "Student Ratings" : "Ratings"}
        color={palette.text}
      />
      {loading ? (
        <LoadingState color={palette.button} label="Loading ratings..." />
      ) : (
          <FlatList
            data={ratings}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            renderItem={({ item }) => (
              <ReportCard
                palette={palette}
                title={item.lecturerName}
                body={item.comment}
              >
                <View style={styles.starRow}>
                  <StarRating
                    value={Number(item.rating || 0)}
                    filledColor={colors.accentStrong}
                  />
                </View>
              </ReportCard>
            )}
            ListEmptyComponent={
              <EmptyState title="No ratings found" textColor={palette.secondaryText} />
            }
            showsVerticalScrollIndicator={false}
          />
      )}
    </ScreenWrapper>
  );
}

function LoadingState({ color, label }) {
  return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={color} />
      <Text style={[styles.loadingText, { color }]}>{label}</Text>
    </View>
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
    fontSize: typography.body,
  },
  listContainer: {
    paddingBottom: spacing.xl,
  },
  averageContainer: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  averageLabel: {
    fontSize: typography.body,
    marginBottom: spacing.xs,
  },
  averageValue: {
    fontSize: 48,
    fontWeight: "bold",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  modalCard: {
    width: "100%",
    borderRadius: radii.md,
    padding: spacing.xl,
  },
  modalTitle: {
    fontSize: typography.sectionTitle,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  modalSubtitle: {
    fontSize: typography.body,
    textAlign: "center",
    marginBottom: spacing.xl,
  },
  modalLabel: {
    fontSize: typography.body,
    fontWeight: "500",
    marginBottom: spacing.sm,
  },
  starRow: {
    marginBottom: spacing.xl,
  },
  commentInput: {
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.md,
    minHeight: 100,
    marginBottom: spacing.xl,
  },
  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  modalCancelButton: {
    flex: 1,
    borderRadius: radii.sm,
    padding: spacing.md,
    borderWidth: 1,
    alignItems: "center",
  },
  modalCancelText: {
    fontSize: typography.body,
    fontWeight: "500",
  },
  modalSubmitButton: {
    flex: 1,
    borderRadius: radii.sm,
    padding: spacing.md,
    alignItems: "center",
  },
  modalSubmitText: {
    color: colors.textInverse,
    fontSize: typography.body,
    fontWeight: "500",
  },
  disabled: {
    opacity: 0.6,
  },
});
