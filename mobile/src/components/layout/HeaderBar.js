import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { colors, radii, spacing, typography } from "../../styles/theme";

export default function HeaderBar({
  title,
  subtitle,
  color = "#333333",
  rightActionLabel,
  onRightAction,
  rightActionColor = colors.danger,
}) {
  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.textBlock}>
          <Text style={[styles.title, { color }]}>{title}</Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color }]}>{subtitle}</Text>
          ) : null}
        </View>
        {rightActionLabel && onRightAction ? (
          <TouchableOpacity
            style={[styles.actionButton, { borderColor: rightActionColor }]}
            onPress={onRightAction}
            activeOpacity={0.85}
          >
            <Text style={[styles.actionText, { color: rightActionColor }]}>
              {rightActionLabel}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    fontSize: typography.title,
    fontWeight: "bold",
  },
  subtitle: {
    fontSize: typography.caption,
    marginTop: spacing.xs,
    opacity: 0.8,
  },
  actionButton: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  actionText: {
    fontSize: typography.caption,
    fontWeight: "600",
  },
});
