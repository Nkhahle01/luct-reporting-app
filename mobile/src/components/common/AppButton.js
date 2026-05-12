import React from "react";
import { TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import AppText from "./AppText";
import { colors, radii, spacing, typography, shadows } from "../../styles/theme";

export default function AppButton({
  label,
  onPress,
  disabled = false,
  loading = false,
  variant = "primary",
  backgroundColor,
  textColor,
  borderColor,
  style,
}) {
  const isPrimary = variant === "primary";

  return (
    <TouchableOpacity
      style={[
        styles.button,
        isPrimary ? shadows.card : null,
        isPrimary
          ? {
              backgroundColor: backgroundColor || colors.accent,
            }
          : {
              backgroundColor: "transparent",
              borderColor: borderColor || colors.accent,
              borderWidth: 1,
            },
        (disabled || loading) && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={textColor || colors.textInverse}
        />
      ) : (
        <AppText
          color={
            textColor ||
            (isPrimary ? colors.textInverse : borderColor || colors.accent)
          }
          size={typography.body}
          weight="600"
        >
          {label}
        </AppText>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radii.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: {
    opacity: 0.6,
  },
});
