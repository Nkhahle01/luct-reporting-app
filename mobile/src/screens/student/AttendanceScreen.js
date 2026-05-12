import React, { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";
import { useAuth } from "../../context/AuthContext";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import AppCard from "../../components/common/AppCard";
import AppText from "../../components/common/AppText";
import HeaderBar from "../../components/layout/HeaderBar";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import { subscribeToStudentOwnReports } from "../../services/reportService";
import { getRolePalette, spacing, typography } from "../../styles/theme";

export default function AttendanceScreen() {
  const { user, role, facultyID, courseID, year, classID, classIDs } = useAuth();
  const palette = getRolePalette(role);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setReports([]);
      setLoading(false);
      return () => {};
    }

    setLoading(true);

    return subscribeToStudentOwnReports(
      {
        studentUID: user.uid,
        facultyID,
        courseID,
        year,
        classID,
        classIDs,
      },
      (studentReports) => {
        setReports(studentReports);
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching attendance reports:", error);
        setReports([]);
        setLoading(false);
      },
    );
  }, [classID, classIDs, courseID, facultyID, user?.uid, year]);

  const attendanceItems = useMemo(
    () =>
      reports.map((report) => {
        const totalRegisteredStudents = Number(report.totalRegisteredStudents || 0);
        const actualStudentsPresent = Number(report.actualStudentsPresent || 0);
        const attendancePercentage = totalRegisteredStudents
          ? Math.round((actualStudentsPresent / totalRegisteredStudents) * 100)
          : 0;

        return {
          ...report,
          attendancePercentage,
          totalRegisteredStudents,
          actualStudentsPresent,
        };
      }),
    [reports],
  );

  if (!user?.uid) {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <LoadingState
          color={palette.button}
          label="Signing in..."
          textColor={palette.secondaryText}
        />
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar
        title="Attendance"
        subtitle="Track attendance across your enrolled classes."
        color={palette.text}
      />

      {loading ? (
        <LoadingState
          color={palette.button}
          label="Loading attendance..."
          textColor={palette.secondaryText}
        />
      ) : (
        <FlatList
          data={attendanceItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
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
                {item.moduleName || item.courseName || "Untitled Lecture"}
              </AppText>
              <AppText color={palette.secondaryText} size={typography.caption}>
                {item.moduleCode || item.courseCode || "No code"}
              </AppText>
              <AppText
                color={palette.secondaryText}
                size={typography.caption}
                style={styles.metaLine}
              >
                Date: {item.dateOfLecture || "N/A"}
              </AppText>
              <AppText
                color={palette.secondaryText}
                size={typography.caption}
                style={styles.metaLine}
              >
                Present: {item.actualStudentsPresent} / {item.totalRegisteredStudents}
              </AppText>
              <View style={styles.badgeRow}>
                <View
                  style={[
                    styles.badge,
                    { backgroundColor: palette.button },
                  ]}
                >
                  <AppText color={palette.buttonText} size={12} weight="600">
                    {item.attendancePercentage}% attendance
                  </AppText>
                </View>
              </View>
            </AppCard>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No attendance records found"
              subtitle="Attendance will appear once lecture reports are submitted for your classes."
              textColor={palette.secondaryText}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    paddingBottom: spacing.xl,
    flexGrow: 1,
  },
  cardTitle: {
    marginBottom: spacing.xs,
  },
  metaLine: {
    marginTop: spacing.xs,
  },
  badgeRow: {
    marginTop: spacing.md,
  },
  badge: {
    alignSelf: "flex-start",
    borderRadius: 999,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
});
