import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { colors, radii, spacing, typography } from "../../styles/theme";

const STATUS_CONFIG = {
  pending: { color: colors.textSubtle, label: "pending" },
  approved: { color: colors.accentStrong, label: "approved" },
  finalized: { color: colors.success, label: "finalized" },
};

export default function StatusBadge({ status }) {
  const config = STATUS_CONFIG[status] || STATUS_CONFIG.pending;

  return (
    <View style={[styles.badge, { backgroundColor: config.color }]}>
      <Text style={styles.label}>{config.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  label: {
    color: colors.darkBackground,
    fontSize: typography.small,
    fontWeight: "600",
  },
});
