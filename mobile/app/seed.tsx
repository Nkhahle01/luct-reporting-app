import { View, Text } from "react-native";
import { SeedButton, SeedAcademicButton } from "../src/seed";

export default function SeedScreen() {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
        backgroundColor: "#ffffff",
      }}
    >
      <Text
        style={{
          fontSize: 24,
          fontWeight: "bold",
          marginBottom: 24,
          color: "#333333",
        }}
      >
        Temporary Seed Tools
      </Text>
      <View style={{ width: "100%", maxWidth: 320 }}>
        <SeedButton />
        <View style={{ height: 16 }} />
        <SeedAcademicButton />
      </View>
    </View>
  );
}
