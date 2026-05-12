import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { spacing, typography } from "../../styles/theme";

export default function EmptyState({
  title,
  subtitle,
  textColor = "#666666",
}) {
  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: textColor }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: textColor }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 40,
    paddingHorizontal: spacing.xl,
  },
  title: {
    fontSize: 18,
    fontWeight: "500",
    marginBottom: spacing.sm,
    textAlign: "center",
  },
  subtitle: {
    fontSize: typography.caption,
    textAlign: "center",
    lineHeight: 20,
    opacity: 0.9,
  },
});
