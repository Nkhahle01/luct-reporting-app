import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { spacing } from "../../styles/theme";

export default function StarRating({
  value = 0,
  onChange,
  filledColor = "#FFD700",
  emptyColor = "#E0E0E0",
  size = 28,
}) {
  return (
    <View style={styles.container}>
      {[0, 1, 2, 3, 4].map((index) => {
        const star = (
          <Text
            style={{
              fontSize: size,
              color: index < value ? filledColor : emptyColor,
            }}
          >
            {"\u2605"}
          </Text>
        );

        if (!onChange) {
          return <View key={index}>{star}</View>;
        }

        return (
          <TouchableOpacity
            key={index}
            onPress={() => onChange(index + 1)}
            style={styles.touchTarget}
          >
            {star}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  touchTarget: {
    paddingHorizontal: spacing.xs,
  },
});
