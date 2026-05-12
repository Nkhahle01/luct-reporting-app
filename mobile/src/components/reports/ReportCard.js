import React from "react";
import { View, StyleSheet } from "react-native";
import AppCard from "../common/AppCard";
import AppText from "../common/AppText";
import { spacing, typography } from "../../styles/theme";

export default function ReportCard({
  palette,
  title,
  subtitle,
  body,
  meta,
  headerRight,
  footer,
  children,
}) {
  return (
    <AppCard backgroundColor={palette.surface} borderColor={palette.border}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <AppText color={palette.text} size={18} weight="600" style={styles.title}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText color={palette.secondaryText} size={typography.caption}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {headerRight}
      </View>

      {body ? (
        <AppText color={palette.text} size={typography.caption} style={styles.body}>
          {body}
        </AppText>
      ) : null}
      {meta ? (
        <AppText color={palette.secondaryText} size={13} style={styles.meta}>
          {meta}
        </AppText>
      ) : null}
      {children}
      {footer}
    </AppCard>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  headerText: {
    flex: 1,
  },
  title: {
    marginBottom: spacing.xs,
  },
  body: {
    lineHeight: 20,
    marginBottom: spacing.sm,
  },
  meta: {
    marginTop: spacing.xs,
  },
});
