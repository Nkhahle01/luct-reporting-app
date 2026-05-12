import React from "react";
import { View, StyleSheet } from "react-native";
import { colors, radii, spacing, shadows } from "../../styles/theme";

export default function AppCard({
  children,
  backgroundColor = colors.lightSurface,
  borderColor = colors.border,
  style,
}) {
  return (
    <View
      style={[
        styles.card,
        shadows.card,
        {
          backgroundColor,
          borderLeftColor: borderColor,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    borderLeftWidth: 3,
  },
});
