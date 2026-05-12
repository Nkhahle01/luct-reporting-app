import React from "react";
import { View, StyleSheet } from "react-native";
import { spacing } from "../../styles/theme";

export default function ScreenWrapper({ children, backgroundColor }) {
  return (
    <View style={[styles.container, { backgroundColor }]}>{children}</View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.xl,
  },
});
