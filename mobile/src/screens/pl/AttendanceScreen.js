import React from "react";
import { View, StyleSheet } from "react-native";
import { useAuth } from "../../context/AuthContext";
import ScreenWrapper from "../../components/layout/ScreenWrapper";
import HeaderBar from "../../components/layout/HeaderBar";
import AppText from "../../components/common/AppText";
import { getRolePalette } from "../../styles/theme";

export default function AttendanceScreen() {
  const { role } = useAuth();
  const palette = getRolePalette(role);

  return (
    <ScreenWrapper backgroundColor={palette.background}>
      <View style={styles.centered}>
        <HeaderBar title="Attendance" color={palette.text} />
        <AppText color={palette.secondaryText}>Attendance Screen</AppText>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
