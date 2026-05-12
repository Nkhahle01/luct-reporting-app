import React from "react";
import { View, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import HeaderBar from "../../components/layout/HeaderBar";
import AppButton from "../../components/common/AppButton";
import AppCard from "../../components/common/AppCard";
import AppText from "../../components/common/AppText";
import { colors, spacing, typography, getRolePalette } from "../../styles/theme";

function getRoleLabel(role) {
  if (!role) {
    return "Profile";
  }

  return `${role.charAt(0).toUpperCase()}${role.slice(1)} Profile`;
}

export default function ProfileScreen({ role: roleProp }) {
  const {
    user,
    role: authRole,
    name,
    facultyID,
    courseID,
    year,
    classID,
    classIDs,
    logout,
    loading,
  } = useAuth();
  const role = roleProp || authRole;
  const palette = getRolePalette(role);
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
      router.replace("/login");
    } catch {
      Alert.alert("Logout Error", "Failed to logout. Please try again.");
    }
  };

  if (loading) {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <View style={styles.centered}>
          <AppText color={palette.secondaryText} style={styles.info}>
            Loading...
          </AppText>
        </View>
      </ScreenWrapper>
    );
  }

  if (!user) {
    return (
      <ScreenWrapper backgroundColor={palette.background}>
        <View style={styles.centered}>
          <AppText color={palette.secondaryText} style={styles.info}>
            Signing in...
          </AppText>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar
        title={getRoleLabel(role)}
        color={palette.accent}
        rightActionLabel="Logout"
        onRightAction={handleLogout}
      />

      <AppCard
        backgroundColor={palette.surface}
        borderColor={palette.border}
        style={styles.card}
      >
        <AppText color={palette.secondaryText} size={typography.small} weight="600" style={styles.label}>
          Name
        </AppText>
        <AppText color={palette.text} size={typography.body} style={styles.value}>
          {name || "N/A"}
        </AppText>

        <AppText color={palette.secondaryText} size={typography.small} weight="600" style={styles.label}>
          Email
        </AppText>
        <AppText color={palette.text} size={typography.body} style={styles.value}>
          {user.email || "N/A"}
        </AppText>

        <AppText color={palette.secondaryText} size={typography.small} weight="600" style={styles.label}>
          Role
        </AppText>
        <AppText color={palette.text} size={typography.body} style={styles.value}>
          {role || "N/A"}
        </AppText>

        {facultyID ? (
          <>
            <AppText color={palette.secondaryText} size={typography.small} weight="600" style={styles.label}>
              Faculty
            </AppText>
            <AppText color={palette.text} size={typography.body} style={styles.value}>
              {facultyID}
            </AppText>
          </>
        ) : null}

        {courseID ? (
          <>
            <AppText color={palette.secondaryText} size={typography.small} weight="600" style={styles.label}>
              Course
            </AppText>
            <AppText color={palette.text} size={typography.body} style={styles.value}>
              {courseID}
            </AppText>
          </>
        ) : null}

        {year ? (
          <>
            <AppText color={palette.secondaryText} size={typography.small} weight="600" style={styles.label}>
              Year
            </AppText>
            <AppText color={palette.text} size={typography.body} style={styles.value}>
              {year}
            </AppText>
          </>
        ) : null}

        {classID ? (
          <>
            <AppText color={palette.secondaryText} size={typography.small} weight="600" style={styles.label}>
              Primary Class
            </AppText>
            <AppText color={palette.text} size={typography.body}>
              {classID}
            </AppText>
          </>
        ) : null}

        {classIDs?.length ? (
          <>
            <AppText
              color={palette.secondaryText}
              size={typography.small}
              weight="600"
              style={styles.label}
            >
              Enrolled Classes
            </AppText>
            <AppText color={palette.text} size={typography.body}>
              {classIDs.join(", ")}
            </AppText>
          </>
        ) : null}
      </AppCard>

      <AppButton
        label="Logout"
        onPress={handleLogout}
        backgroundColor={colors.danger}
        textColor={colors.textInverse}
        style={styles.button}
      />
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    borderWidth: 1,
  },
  label: {
    fontSize: typography.small,
    fontWeight: "600",
    marginBottom: spacing.xs,
  },
  value: {
    fontSize: typography.body,
    marginBottom: spacing.lg,
  },
  info: {
    fontSize: typography.body,
  },
  button: {
    marginTop: spacing.xl,
  },
});
