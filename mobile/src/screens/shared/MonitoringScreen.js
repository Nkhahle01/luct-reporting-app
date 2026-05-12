import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  SectionList,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  ScrollView,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import HeaderBar from "../../components/layout/HeaderBar";
import ReportCard from "../../components/reports/ReportCard";
import StatusBadge from "../../components/reports/StatusBadge";
import {
  exportReportsToWorkbook,
  groupReportsByClass,
  subscribeToFacultyReports,
  subscribeToLecturerReports,
  subscribeToStudentReports,
  updateReport,
} from "../../services/reportService";
import { colors, radii, spacing, typography, getRolePalette } from "../../styles/theme";

function renderLoadingState(color, label) {
  return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={color} />
      <Text style={[styles.loadingText, { color }]}>{label}</Text>
    </View>
  );
}

export default function MonitoringScreen({ role: roleProp }) {
  const { user, role: authRole, facultyID, courseID, year, classID, classIDs } =
    useAuth();
  const role = roleProp || authRole;
  const palette = getRolePalette(role);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    setLoading(true);

    if (role === "student") {
      return subscribeToStudentReports(
        { studentUID: user?.uid, facultyID, courseID, year, classID, classIDs },
        ({ reports: studentReports }) => {
          setReports(studentReports);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching student reports:", error);
          setLoading(false);
        },
      );
    }

    if (role === "prl") {
      return subscribeToFacultyReports(
        facultyID,
        {},
        (facultyReports) => {
          setReports(facultyReports);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching faculty reports:", error);
          setLoading(false);
        },
      );
    }

    if (role === "pl") {
      return subscribeToFacultyReports(
        facultyID,
        { status: "finalized" },
        (facultyReports) => {
          setReports(facultyReports);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching finalized reports:", error);
          setLoading(false);
        },
      );
    }

    if (role === "lecturer") {
      return subscribeToLecturerReports(
        user?.uid,
        (lecturerReports) => {
          setReports(lecturerReports);
          setLoading(false);
        },
        (error) => {
          console.error("Error fetching lecturer reports:", error);
          setLoading(false);
        },
      );
    }

    setReports([]);
    setLoading(false);
    return () => {};
  }, [classID, classIDs, courseID, facultyID, role, user?.uid, year]);

  const reportSections = useMemo(() => groupReportsByClass(reports), [reports]);

  const lecturerMetrics = useMemo(() => {
    const totalReports = reports.length;
    const pendingReportsCount = reports.filter(
      (report) => report.status === "pending",
    ).length;
    const totalPercentage = reports.reduce((sum, report) => {
      const totalRegisteredStudents = Number(
        report.totalRegisteredStudents || 0,
      );
      const actualStudentsPresent = Number(report.actualStudentsPresent || 0);

      if (!totalRegisteredStudents) {
        return sum;
      }

      return sum + (actualStudentsPresent / totalRegisteredStudents) * 100;
    }, 0);

    return {
      totalReports,
      pendingReportsCount,
      averageAttendance: totalReports
        ? Math.round(totalPercentage / totalReports)
        : 0,
    };
  }, [reports]);

  const handleExportReports = async () => {
    if (!reports.length) {
      Alert.alert("No Reports", "There are no finalized reports to export.");
      return;
    }

    try {
      setExporting(true);
      const result = await exportReportsToWorkbook(reports);

      if (!result.canShare) {
        Alert.alert("Exported", `File saved to: ${result.fileUri}`);
      }
    } catch (error) {
      console.error("Error exporting reports:", error);
      Alert.alert(
        "Export Error",
        error?.message || "Failed to export finalized reports.",
      );
    } finally {
      setExporting(false);
    }
  };

  const openFeedbackModal = (report) => {
    setSelectedReport(report);
    setFeedback(report.prlFeedback || "");
    setModalVisible(true);
  };

  const closeFeedbackModal = () => {
    setModalVisible(false);
    setSelectedReport(null);
    setFeedback("");
  };

  const submitFeedback = async () => {
    if (!selectedReport || feedback.trim() === "") {
      Alert.alert("Error", "Please enter feedback");
      return;
    }

    try {
      setSubmitting(true);
      await updateReport(selectedReport.id, {
        prlFeedback: feedback.trim(),
        prlUID: user.uid,
      });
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

  const canViewMonitoring =
    role === "lecturer" || role === "prl" || role === "pl";

  if (!canViewMonitoring && role !== "student") {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <HeaderBar title="Monitoring" color={palette.text} />
        <EmptyState
          title="Monitoring unavailable"
          subtitle="Students can view attendance and ratings only."
          textColor={palette.secondaryText}
        />
      </ScreenWrapper>
    );
  }

  if (role === "lecturer") {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <HeaderBar title="Monitoring Dashboard" color={palette.accent} />
        {loading ? (
          renderLoadingState(palette.button, "Loading dashboard...")
        ) : (
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.metricGrid}>
              <MetricCard
                label="Total Reports Submitted"
                value={lecturerMetrics.totalReports}
                palette={palette}
              />
              <MetricCard
                label="Average Attendance"
                value={`${lecturerMetrics.averageAttendance}%`}
                palette={palette}
              />
              <MetricCard
                label="Pending Reports Count"
                value={lecturerMetrics.pendingReportsCount}
                palette={palette}
              />
            </View>
          </ScrollView>
        )}
      </ScreenWrapper>
    );
  }

  if (role === "student") {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <HeaderBar title="Lecture Monitoring" color={palette.text} />
        {loading ? (
          <LoadingState
            color={palette.button}
            label="Loading reports..."
            textColor={palette.secondaryText}
          />
        ) : (
          <FlatList
            data={reports}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            renderItem={({ item }) => (
              <ReportCard
                palette={palette}
                title={item.moduleName || item.courseName}
                subtitle={item.lecturerName}
                body={item.dateOfLecture}
                meta={`Week: ${item.weekOfReporting || "N/A"}`}
              />
            )}
            ListEmptyComponent={
              <EmptyState title="No reports found" textColor={palette.secondaryText} />
            }
            showsVerticalScrollIndicator={false}
          />
        )}
      </ScreenWrapper>
    );
  }

  if (role === "pl") {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <HeaderBar title="Monitoring Dashboard" color={palette.text} />
        <TouchableOpacity
          style={[
            styles.exportButton,
            { backgroundColor: palette.button },
            exporting && styles.disabled,
          ]}
          onPress={handleExportReports}
          disabled={exporting || loading}
        >
          <Text style={styles.exportButtonText}>
            {exporting ? "Exporting..." : "Export Reports"}
          </Text>
        </TouchableOpacity>

        {loading ? (
          renderLoadingState(palette.button, "Loading data...")
        ) : (
          <FlatList
            data={reports}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContainer}
            renderItem={({ item }) => (
              <ReportCard
                palette={palette}
                title={item.courseName}
                subtitle={item.lecturerName}
                body={item.topicTaught}
                meta={item.dateOfLecture}
                headerRight={<StatusBadge status={item.status} />}
              />
            )}
            ListEmptyComponent={
              <EmptyState
                title="No finalized reports found"
                textColor={palette.secondaryText}
              />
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
        title="Monitoring"
        subtitle="Reports from classes in your faculty will appear here."
        color={palette.accent}
      />
      {loading ? (
        renderLoadingState(palette.button, "Loading reports...")
      ) : (
        <SectionList
          sections={reportSections}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: palette.accent }]}>
                {section.title}
              </Text>
              {section.subtitle ? (
                <Text
                  style={[
                    styles.sectionSubtitle,
                    { color: palette.secondaryText },
                  ]}
                >
                  {section.subtitle}
                </Text>
              ) : null}
            </View>
          )}
          renderItem={({ item }) => (
            <ReportCard
              palette={palette}
              title={item.lecturerName}
              subtitle={item.moduleName || item.courseName}
              body={`${item.dateOfLecture}\n${item.topicTaught}`}
              meta={`Registered Students: ${item.totalRegisteredStudents || "N/A"}`}
              headerRight={<StatusBadge status={item.status} />}
              footer={
                <>
                  {item.prlFeedback ? (
                    <View style={styles.feedbackBlock}>
                      <Text style={[styles.feedbackLabel, { color: palette.border }]}>
                        PRL Feedback:
                      </Text>
                      <Text style={[styles.feedbackText, { color: palette.text }]}>
                        {item.prlFeedback}
                      </Text>
                    </View>
                  ) : null}
                  <TouchableOpacity
                    style={[
                      styles.secondaryButton,
                      { borderColor: palette.border },
                      submitting && styles.disabled,
                    ]}
                    onPress={() => openFeedbackModal(item)}
                    disabled={submitting}
                  >
                    <Text style={styles.secondaryButtonText}>
                      {item.prlFeedback ? "Edit Feedback" : "Add Feedback"}
                    </Text>
                  </TouchableOpacity>
                </>
              }
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title="No reports found"
              subtitle="Reviewed reports will appear here."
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
        onRequestClose={closeFeedbackModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: palette.surface }]}>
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
                    role === "prl" ? colors.mutedSurface : palette.surface,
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
                onPress={submitFeedback}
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

function MetricCard({ label, value, palette }) {
  return (
    <View style={[styles.metricCard, { backgroundColor: palette.surface }]}>
      <Text style={[styles.metricValue, { color: palette.accent }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: palette.secondaryText }]}>
        {label}
      </Text>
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
  metricGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  metricCard: {
    width: "48%",
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: "center",
  },
  metricValue: {
    fontSize: 32,
    fontWeight: "bold",
    marginBottom: spacing.xs,
  },
  metricLabel: {
    fontSize: typography.small,
    textAlign: "center",
  },
  exportButton: {
    borderRadius: radii.sm,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginBottom: spacing.lg,
  },
  exportButtonText: {
    color: colors.textInverse,
    fontSize: typography.body,
    fontWeight: "600",
  },
  sectionHeader: {
    paddingVertical: spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  sectionSubtitle: {
    fontSize: typography.small,
    marginTop: 2,
  },
  feedbackBlock: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "#333333",
  },
  feedbackLabel: {
    fontSize: typography.small,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  feedbackText: {
    fontSize: typography.caption,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  secondaryButton: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingVertical: spacing.md,
    alignItems: "center",
    marginTop: spacing.md,
  },
  secondaryButtonText: {
    color: colors.textInverse,
    fontSize: 15,
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
  },
  modalCard: {
    width: "100%",
    borderRadius: radii.lg,
    padding: spacing.xl,
  },
  modalTitle: {
    fontSize: typography.sectionTitle,
    fontWeight: "bold",
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  modalSubtitle: {
    fontSize: typography.caption,
    marginBottom: spacing.lg,
    textAlign: "center",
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
