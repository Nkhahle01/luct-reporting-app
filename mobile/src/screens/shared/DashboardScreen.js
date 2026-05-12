import React from "react";
import { View, StyleSheet, Alert } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import HeaderBar from "../../components/layout/HeaderBar";
import AppCard from "../../components/common/AppCard";
import AppText from "../../components/common/AppText";
import { spacing, getRolePalette } from "../../styles/theme";

function getDashboardTitle(role) {
  if (!role) {
    return "Dashboard";
  }

  return `${role.toUpperCase()} Dashboard`;
}

function getRoleSummary(role) {
  if (role === "student") {
    return "View your academic activity from one place.";
  }

  if (role === "lecturer") {
    return "Manage your teaching activity from one dashboard.";
  }

  if (role === "prl" || role === "pl") {
    return "Review faculty-wide academic activity and oversight data.";
  }

  return "Your account overview.";
}

export default function DashboardScreen({ role: roleProp }) {
  const { user, name, role: authRole, logout, loading } = useAuth();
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
          <AppText color={palette.secondaryText}>Loading...</AppText>
        </View>
      </ScreenWrapper>
    );
  }

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <HeaderBar
        title={getDashboardTitle(role)}
        subtitle={getRoleSummary(role)}
        color={role === "student" || role === "pl" ? palette.text : palette.accent}
        rightActionLabel="Logout"
        onRightAction={handleLogout}
      />

      <AppCard backgroundColor={palette.surface} borderColor={palette.border}>
        <AppText color={palette.secondaryText} size={13} weight="600">
          Name
        </AppText>
        <AppText color={palette.text} size={18} style={styles.value}>
          {name || "N/A"}
        </AppText>

        <AppText color={palette.secondaryText} size={13} weight="600">
          Email
        </AppText>
        <AppText color={palette.text} size={18} style={styles.value}>
          {user?.email || "N/A"}
        </AppText>

        <AppText color={palette.secondaryText} size={13} weight="600">
          Role
        </AppText>
        <AppText color={palette.text} size={18}>
          {role || "N/A"}
        </AppText>
      </AppCard>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  value: {
    marginBottom: spacing.lg,
  },
});
