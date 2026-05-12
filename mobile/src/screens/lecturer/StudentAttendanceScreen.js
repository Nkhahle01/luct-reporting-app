import React, { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet } from "react-native";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { useAuth } from "../../context/AuthContext";
import EmptyState from "../../components/common/EmptyState";
import LoadingState from "../../components/common/LoadingState";
import AppCard from "../../components/common/AppCard";
import AppText from "../../components/common/AppText";
import HeaderBar from "../../components/layout/HeaderBar";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import { db } from "../../services/firebase";
import { colors, getRolePalette, radii, spacing, typography } from "../../styles/theme";

export default function StudentAttendanceScreen() {
  const { user, role } = useAuth();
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

    return onSnapshot(
      query(collection(db, "reports"), where("lecturerUID", "==", user.uid)),
      (snapshot) => {
        setReports(
          snapshot.docs.map((reportDoc) => ({
            id: reportDoc.id,
            ...reportDoc.data(),
          })),
        );
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching attendance from reports:", error);
        setReports([]);
        setLoading(false);
      },
    );
  }, [user?.uid]);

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
          totalRegisteredStudents,
          actualStudentsPresent,
          attendancePercentage,
        };
      }),
    [reports],
  );

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar
        title="Attendance"
        subtitle="Attendance summaries from your submitted lecture reports."
        color={palette.accent}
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
                {item.moduleName || item.courseName || "Unknown Module"}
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
              <ViewBadge label={`${item.attendancePercentage}% attendance`} />
            </AppCard>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No attendance records found"
              subtitle="Attendance summaries will appear after you submit lecture reports."
              textColor={palette.secondaryText}
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </ScreenWrapper>
  );
}

function ViewBadge({ label }) {
  return (
    <AppText color={colors.textInverse} size={12} weight="600" style={styles.badge}>
      {label}
    </AppText>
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
  badge: {
    alignSelf: "flex-start",
    backgroundColor: colors.accent,
    borderRadius: radii.pill,
    overflow: "hidden",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginTop: spacing.md,
  },
});
