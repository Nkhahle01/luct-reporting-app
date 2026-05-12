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
import { getRolePalette, spacing, typography } from "../../styles/theme";

export default function CoursesScreen() {
  const { facultyID, role, user } = useAuth();
  const palette = getRolePalette(role);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!facultyID || !user?.uid) {
      setClasses([]);
      setLoading(false);
      return () => {};
    }

    setLoading(true);

    return onSnapshot(
      query(collection(db, "classes"), where("facultyID", "==", facultyID)),
      (snapshot) => {
        setClasses(
          snapshot.docs.map((classDoc) => ({
            id: classDoc.id,
            ...classDoc.data(),
          })),
        );
        setLoading(false);
      },
      (error) => {
        console.error("Error fetching PRL classes:", error);
        setClasses([]);
        setLoading(false);
      },
    );
  }, [facultyID, user?.uid]);

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar
        title="Classes"
        subtitle="Classes in your faculty are listed here."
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
          data={classes}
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
              <AppText color={palette.secondaryText} size={typography.caption}>
                {item.moduleCode || item.courseCode || "No code"}
              </AppText>
              <AppText
                color={palette.secondaryText}
                size={typography.caption}
                style={styles.metaLine}
              >
                Course: {item.courseCode || item.courseID || "N/A"}
              </AppText>
              <AppText
                color={palette.secondaryText}
                size={typography.caption}
                style={styles.metaLine}
              >
                Year {item.year || "N/A"}
              </AppText>
              <AppText
                color={palette.secondaryText}
                size={typography.caption}
                style={styles.metaLine}
              >
                Lecturer: {item.lecturerName || "Not assigned"}
              </AppText>
            </AppCard>
          )}
          ListEmptyComponent={
            <EmptyState
              title="No classes found"
              subtitle="Classes in your faculty will appear here."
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
});
