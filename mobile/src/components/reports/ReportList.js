import React from "react";
import { FlatList, SectionList, View, Text, StyleSheet } from "react-native";
import { spacing, typography } from "../../styles/theme";

export default function ReportList({
  variant = "flat",
  data,
  renderItem,
  renderEmpty,
  palette,
  keyExtractor,
}) {
  if (variant === "section") {
    return (
      <SectionList
        sections={data}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: palette.accent }]}>
              {section.title}
            </Text>
            {section.subtitle ? (
              <Text
                style={[styles.sectionSubtitle, { color: palette.secondaryText }]}
              >
                {section.subtitle}
              </Text>
            ) : null}
          </View>
        )}
        keyExtractor={keyExtractor}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={renderEmpty}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
      />
    );
  }

  return (
    <FlatList
      data={data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      contentContainerStyle={styles.listContainer}
      ListEmptyComponent={renderEmpty}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  listContainer: {
    paddingBottom: spacing.xl,
  },
  sectionHeader: {
    paddingVertical: spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
  },
  sectionSubtitle: {
    fontSize: typography.small,
    marginTop: 2,
  },
});
