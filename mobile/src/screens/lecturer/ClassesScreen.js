import React, { useEffect, useState } from "react";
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

export default function ClassesScreen() {
  const { user, role } = useAuth();
  const palette = getRolePalette(role);
  const [assignedClasses, setAssignedClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) {
      setAssignedClasses([]);
      setLoading(false);
      return () => {};
    }

    setLoading(true);

    return onSnapshot(
      query(collection(db, "classes"), where("lecturerUID", "==", user.uid)),
      (snapshot) => {
        setAssignedClasses(
          snapshot.docs.map((classDoc) => ({
            id: classDoc.id,
            ...classDoc.data(),
          })),
        );
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching assigned classes:", error);
        setAssignedClasses([]);
        setLoading(false);
      },
    );
  }, [user?.uid]);

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar
        title="My Classes"
        subtitle="Classes currently assigned to you."
        color={palette.accent}
      />

      {loading ? (
        <LoadingState
          color={palette.button}
          label="Loading classes..."
          textColor={palette.secondaryText}
        />
      ) : (
        <FlatList
          data={assignedClasses}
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
                {item.moduleName || item.className || "Unnamed Class"}
              </AppText>
              <ViewBadge label={item.moduleCode || item.courseCode || "N/A"} />
              <AppText color={palette.secondaryText} size={typography.caption}>
                Year {item.year || "N/A"}
              </AppText>
              <AppText
                color={palette.secondaryText}
                size={typography.caption}
                style={styles.metaLine}
              >
                {item.totalRegisteredStudents || 0} students registered
              </AppText>
            </AppCard>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No classes assigned yet"
              subtitle="Assigned lecturer classes will appear here."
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
    <AppText color={colors.accent} size={typography.caption} weight="600" style={styles.badge}>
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
  badge: {
    alignSelf: "flex-start",
    backgroundColor: colors.darkBackground,
    borderRadius: radii.pill,
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  metaLine: {
    marginTop: spacing.xs,
  },
});
