import React from "react";
import { Text, StyleSheet } from "react-native";
import { typography } from "../../styles/theme";

export default function AppText({
  children,
  color,
  size = typography.body,
  weight = "400",
  align,
  style,
  numberOfLines,
}) {
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[
        styles.base,
        {
          color,
          fontSize: size,
          fontWeight: weight,
          textAlign: align,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  base: {
    includeFontPadding: false,
  },
});
