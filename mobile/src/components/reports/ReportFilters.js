import React from "react";
import { View, TextInput, StyleSheet } from "react-native";
import { colors, radii, spacing, typography } from "../../styles/theme";

export default function ReportFilters({
  value,
  onChangeText,
  placeholder = "Search reports...",
  palette,
}) {
  return (
    <View style={styles.container}>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor:
              palette.background === colors.darkBackground
                ? colors.mutedSurface
                : palette.surface,
            borderColor: palette.border,
            color: palette.text,
          },
        ]}
        placeholder={placeholder}
        placeholderTextColor={palette.secondaryText}
        value={value}
        onChangeText={onChangeText}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  input: {
    borderRadius: radii.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: typography.body,
    borderWidth: 1,
  },
});
