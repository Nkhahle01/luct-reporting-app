import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import AppText from "./AppText";
import { spacing, typography } from "../../styles/theme";

export default function LoadingState({
  color,
  label = "Loading...",
  textColor,
  compact = false,
}) {
  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      <ActivityIndicator size="large" color={color} />
      <AppText
        color={textColor || color}
        size={typography.body}
        style={styles.label}
      >
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  compactContainer: {
    flex: 0,
    paddingVertical: spacing.md,
  },
  label: {
    marginTop: spacing.sm,
  },
});
