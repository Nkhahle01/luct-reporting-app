import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  Alert,
} from "react-native";
import { router } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import EmptyState from "../../components/common/EmptyState";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import HeaderBar from "../../components/layout/HeaderBar";
import ReportCard from "../../components/reports/ReportCard";
import ReportFilters from "../../components/reports/ReportFilters";
import ReportList from "../../components/reports/ReportList";
import StatusBadge from "../../components/reports/StatusBadge";
import {
  approveReport,
  filterReportsByQuery,
  finalizeReport,
  groupReportsByClass,
  savePrlFeedback,
  sortReportsByDateDesc,
  subscribeToApprovedFacultyReports,
  subscribeToFacultyReports,
  subscribeToLecturerReports,
  subscribeToStudentOwnReports,
} from "../../services/reportService";
import { colors, radii, spacing, typography, getRolePalette } from "../../styles/theme";

export default function ReportsScreen({ role: roleProp }) {
  const { user, role: authRole, facultyID, courseID, year, classID, classIDs } =
    useAuth();
  const role = roleProp || authRole;
  const palette = getRolePalette(role);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);

    if (role === "student") {
      return subscribeToStudentOwnReports(
        { studentUID: user?.uid, facultyID, courseID, year, classID, classIDs },
        (studentReports) => {
          setReports(sortReportsByDateDesc(studentReports));
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching student reports:", error);
          setLoading(false);
        },
      );
    }

    if (role === "lecturer") {
      return subscribeToLecturerReports(
        user?.uid,
        (lecturerReports) => {
          setReports(sortReportsByDateDesc(lecturerReports));
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching lecturer reports:", error);
          setLoading(false);
        },
      );
    }

    if (role === "prl") {
      return subscribeToFacultyReports(
        facultyID,
        {},
        (facultyReports) => {
          setReports(sortReportsByDateDesc(facultyReports));
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching faculty reports:", error);
          setLoading(false);
        },
      );
    }

    if (role === "pl") {
      return subscribeToApprovedFacultyReports(
        facultyID,
        (facultyReports) => {
          setReports(sortReportsByDateDesc(facultyReports));
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching approved reports:", error);
          setLoading(false);
        },
      );
    }

    setReports([]);
    setLoading(false);
    return () => {};
  }, [classID, classIDs, courseID, facultyID, role, user?.uid, year]);

  const filteredReports = useMemo(
    () => filterReportsByQuery(reports, searchQuery),
    [reports, searchQuery],
  );

  const sectionedReports = useMemo(
    () => groupReportsByClass(filteredReports),
    [filteredReports],
  );

  const isGroupedRole = role === "prl";
  const shouldShowSearch = role === "lecturer" || role === "student";
  const canSubmitReport = role === "lecturer";
  const canApprove = role === "prl";
  const canFinalize = role === "pl";
  const canEditFeedback = role === "prl";

  const openReportDetails = (report) => {
    setSelectedReport(report);
    setDetailModalVisible(true);
  };

  const closeReportDetails = () => {
    setDetailModalVisible(false);
    setSelectedReport(null);
  };

  const openFeedbackModal = (report) => {
    setSelectedReport(report);
    setFeedback(report.prlFeedback || "");
    setFeedbackModalVisible(true);
  };

  const closeFeedbackModal = () => {
    setFeedbackModalVisible(false);
    setSelectedReport(null);
    setFeedback("");
  };

  const handleApproveReport = async (reportID) => {
    if (submitting) {
      return;
    }

    try {
      setSubmitting(true);
      await approveReport(reportID, user.uid);
      Alert.alert("Success", "Report approved successfully!");
    } catch (error) {
      console.error("Error approving report:", error);
      Alert.alert("Error", "Failed to approve report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinalizeReport = async (reportID) => {
    if (submitting) {
      return;
    }

    try {
      setSubmitting(true);
      await finalizeReport(reportID, user.uid);
      Alert.alert("Success", "Report finalized successfully!");
    } catch (error) {
      console.error("Error finalizing report:", error);
      Alert.alert("Error", "Failed to finalize report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveFeedback = async () => {
    if (!selectedReport || feedback.trim() === "") {
      Alert.alert("Error", "Please enter feedback");
      return;
    }

    try {
      setSubmitting(true);
      await savePrlFeedback(selectedReport.id, feedback, user.uid);
      closeFeedbackModal();
      Alert.alert("Success", "Feedback submitted successfully!");
    } catch (error) {
      console.error("Error submitting feedback:", error);
      Alert.alert("Error", "Failed to submit feedback. Please try again.");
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

  const canAccessReports =
    role === "student" || role === "lecturer" || role === "prl" || role === "pl";

  const renderReportItem = ({ item }) => {
    const feedbackReceived = Boolean(item.prlFeedback);

    return (
      <TouchableOpacity activeOpacity={0.75} onPress={() => openReportDetails(item)}>
        <ReportCard
          palette={palette}
          title={item.lecturerName || item.courseCode || item.courseName}
          subtitle={item.courseName || item.moduleName}
          body={item.topicTaught}
          meta={item.dateOfLecture}
          headerRight={<StatusBadge status={item.status} />}
          footer={
            <View>
              {item.totalRegisteredStudents != null ? (
                <Text style={[styles.metaText, { color: palette.secondaryText }]}>
                  Registered Students: {item.totalRegisteredStudents || "N/A"}
                </Text>
              ) : null}

              {feedbackReceived ? (
                <View style={styles.feedbackBadge}>
                  <Text style={styles.feedbackBadgeText}>Feedback received</Text>
                </View>
              ) : null}

              <View style={styles.actionRow}>
                {canApprove && item.status === "pending" ? (
                  <TouchableOpacity
                    style={[
                      styles.primaryButton,
                      { backgroundColor: palette.button },
                      submitting && styles.disabled,
                    ]}
                    onPress={() => handleApproveReport(item.id)}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color={colors.textInverse} />
                    ) : (
                      <Text style={styles.primaryButtonText}>Approve</Text>
                    )}
                  </TouchableOpacity>
                ) : null}

                {canFinalize && item.status === "approved" ? (
                  <TouchableOpacity
                    style={[
                      styles.primaryButton,
                      { backgroundColor: palette.button },
                      submitting && styles.disabled,
                    ]}
                    onPress={() => handleFinalizeReport(item.id)}
                    disabled={submitting}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color={colors.textInverse} />
                    ) : (
                      <Text style={styles.primaryButtonText}>Finalize</Text>
                    )}
                  </TouchableOpacity>
                ) : null}

                {canEditFeedback ? (
                  <TouchableOpacity
                    style={[
                      styles.secondaryButton,
                      { borderColor: palette.border },
                      submitting && styles.disabled,
                    ]}
                    onPress={() => openFeedbackModal(item)}
                    disabled={submitting}
                  >
                    <Text
                      style={[
                        styles.secondaryButtonText,
                        { color: palette.text },
                      ]}
                    >
                      {feedbackReceived ? "Edit Feedback" : "Add Feedback"}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          }
        />
      </TouchableOpacity>
    );
  };

  const emptyTitle =
    role === "lecturer"
      ? "No reports found"
      : role === "pl"
        ? "No reports to review"
        : "No reports found";
  const emptySubtitle =
    role === "lecturer"
      ? "Submit your first lecture report."
      : role === "pl"
        ? "Approved faculty reports will appear here for finalization."
        : role === "student"
          ? "Your lecture reports will appear here."
          : "Reports from classes in your faculty will appear here.";

  if (!canAccessReports) {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <HeaderBar title="Reports" color={palette.text} />
        <EmptyState
          title="Reports unavailable"
          subtitle="Reports are not available for this role."
          textColor={palette.secondaryText}
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar
        title={getScreenTitle(role)}
        subtitle={getScreenSubtitle(role)}
        color={role === "student" || role === "pl" ? palette.text : palette.accent}
      />

      {shouldShowSearch ? (
        <ReportFilters
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by course, code, topic, or date..."
          palette={palette}
        />
      ) : null}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={palette.button} />
          <Text style={[styles.loadingText, { color: palette.secondaryText }]}>
            Loading reports...
          </Text>
        </View>
      ) : (
        <ReportList
          variant={isGroupedRole ? "section" : "flat"}
          data={isGroupedRole ? sectionedReports : filteredReports}
          renderItem={renderReportItem}
          keyExtractor={(item) => item.id}
          palette={palette}
          renderEmpty={
            <EmptyState
              title={emptyTitle}
              subtitle={emptySubtitle}
              textColor={palette.secondaryText}
            />
          }
        />
      )}

      {canSubmitReport ? (
        <TouchableOpacity
          style={[styles.submitButton, { backgroundColor: palette.button }]}
          onPress={() => router.push("/lecturer/report-form")}
        >
          <Text style={styles.submitButtonText}>Submit New Report</Text>
        </TouchableOpacity>
      ) : null}

      <Modal
        visible={detailModalVisible}
        animationType="slide"
        transparent
        onRequestClose={closeReportDetails}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.detailModalContainer,
              { backgroundColor: palette.surface },
            ]}
          >
            {selectedReport ? (
              <>
                <Text style={[styles.modalTitle, { color: palette.accent }]}>
                  Report Details
                </Text>
                <ScrollView style={styles.modalContent}>
                  <DetailRow
                    label="Course"
                    value={selectedReport.courseName || selectedReport.moduleName}
                    palette={palette}
                  />
                  <DetailRow
                    label="Code"
                    value={selectedReport.courseCode || selectedReport.moduleCode}
                    palette={palette}
                  />
                  <DetailRow
                    label="Lecturer"
                    value={selectedReport.lecturerName}
                    palette={palette}
                  />
                  <DetailRow
                    label="Date"
                    value={selectedReport.dateOfLecture}
                    palette={palette}
                  />
                  <DetailRow
                    label="Topic"
                    value={selectedReport.topicTaught}
                    palette={palette}
                  />
                  <DetailRow
                    label="Registered Students"
                    value={selectedReport.totalRegisteredStudents || "N/A"}
                    palette={palette}
                  />
                  <DetailRow
                    label="Actual Students Present"
                    value={selectedReport.actualStudentsPresent || "N/A"}
                    palette={palette}
                  />
                  {selectedReport.prlFeedback ? (
                    <DetailRow
                      label="PRL Feedback"
                      value={selectedReport.prlFeedback}
                      palette={palette}
                    />
                  ) : null}
                  {selectedReport.plRating ? (
                    <DetailRow
                      label="PL Rating"
                      value={`⭐`.repeat(selectedReport.plRating)}
                      palette={palette}
                    />
                  ) : null}
                  <View style={styles.detailRow}>
                    <Text
                      style={[styles.detailLabel, { color: palette.secondaryText }]}
                    >
                      Status
                    </Text>
                    <StatusBadge status={selectedReport.status || "pending"} />
                  </View>
                </ScrollView>
              </>
            ) : null}
            <TouchableOpacity
              style={[styles.closeButton, { backgroundColor: palette.button }]}
              onPress={closeReportDetails}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal
        visible={feedbackModalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeFeedbackModal}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.feedbackModalContainer,
              { backgroundColor: palette.surface },
            ]}
          >
            <Text style={[styles.modalTitle, { color: palette.accent }]}>
              PRL Feedback
            </Text>
            {selectedReport ? (
              <Text style={[styles.modalSubtitle, { color: palette.text }]}>
                {selectedReport.lecturerName} -{" "}
                {selectedReport.moduleName || selectedReport.courseName}
              </Text>
            ) : null}
            <TextInput
              style={[
                styles.feedbackInput,
                {
                  backgroundColor:
                    palette.background === colors.darkBackground
                      ? colors.mutedSurface
                      : palette.surface,
                  borderColor: palette.border,
                  color: palette.text,
                },
              ]}
              value={feedback}
              onChangeText={setFeedback}
              placeholder="Enter feedback here..."
              placeholderTextColor={palette.secondaryText}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[
                  styles.modalCancelButton,
                  { borderColor: palette.border },
                ]}
                onPress={closeFeedbackModal}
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
                onPress={handleSaveFeedback}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.textInverse} />
                ) : (
                  <Text style={styles.modalSubmitText}>Save Feedback</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

function DetailRow({ label, value, palette }) {
  return (
    <View style={styles.detailRow}>
      <Text style={[styles.detailLabel, { color: palette.secondaryText }]}>
        {label}
      </Text>
      <Text style={[styles.detailValue, { color: palette.text }]}>{value}</Text>
    </View>
  );
}

function getScreenTitle(role) {
  if (role === "lecturer") {
    return "My Reports";
  }

  if (role === "pl") {
    return "Reports for Final Review";
  }

  if (role === "student") {
    return "My Reports";
  }

  return "Reports for Review";
}

function getScreenSubtitle(role) {
  if (role === "lecturer") {
    return "Track submitted reports and review feedback.";
  }

  if (role === "pl") {
    return "Finalize approved reports in your faculty.";
  }

  if (role === "student") {
    return "Review reports linked to your academic record.";
  }

  return "Approve reports and capture PRL feedback.";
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
  metaText: {
    fontSize: 13,
    marginTop: spacing.sm,
  },
  feedbackBadge: {
    alignSelf: "flex-start",
    backgroundColor: colors.accentStrong,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    marginTop: spacing.sm,
  },
  feedbackBadgeText: {
    color: "#000000",
    fontSize: 10,
    fontWeight: "bold",
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  primaryButton: {
    flex: 1,
    borderRadius: radii.sm,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  primaryButtonText: {
    color: colors.textInverse,
    fontSize: 15,
    fontWeight: "600",
  },
  secondaryButton: {
    flex: 1,
    borderRadius: radii.sm,
    paddingVertical: spacing.md,
    alignItems: "center",
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: "600",
  },
  submitButton: {
    borderRadius: radii.md,
    padding: spacing.lg,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  submitButtonText: {
    color: colors.textInverse,
    fontSize: typography.body,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  detailModalContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "82%",
    padding: spacing.xl,
  },
  feedbackModalContainer: {
    margin: spacing.xl,
    borderRadius: radii.lg,
    padding: spacing.xl,
  },
  modalTitle: {
    fontSize: typography.sectionTitle,
    fontWeight: "bold",
    marginBottom: spacing.md,
    textAlign: "center",
  },
  modalSubtitle: {
    fontSize: typography.caption,
    marginBottom: spacing.lg,
    textAlign: "center",
  },
  modalContent: {
    maxHeight: 320,
  },
  detailRow: {
    marginBottom: spacing.md,
  },
  detailLabel: {
    fontSize: typography.small,
    marginBottom: spacing.xs,
  },
  detailValue: {
    fontSize: typography.caption,
    lineHeight: 20,
  },
  closeButton: {
    borderRadius: radii.md,
    padding: spacing.lg,
    alignItems: "center",
    marginTop: spacing.md,
  },
  closeButtonText: {
    color: colors.textInverse,
    fontSize: typography.body,
    fontWeight: "600",
  },
  feedbackInput: {
    borderWidth: 1,
    borderRadius: radii.sm,
    minHeight: 120,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  modalButtons: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  modalCancelButton: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  modalCancelText: {
    fontSize: 15,
    fontWeight: "600",
  },
  modalSubmitButton: {
    flex: 1,
    borderRadius: radii.sm,
    paddingVertical: spacing.md,
    alignItems: "center",
  },
  modalSubmitText: {
    color: colors.textInverse,
    fontSize: 15,
    fontWeight: "600",
  },
  disabled: {
    opacity: 0.6,
  },
});
