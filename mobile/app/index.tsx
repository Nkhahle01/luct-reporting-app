import { View } from "react-native";
import { SeedButton, SeedAcademicButton } from "../src/seed";

export default function Index() {
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
      }}
    >
      <SeedButton />
      <View style={{ height: 16 }} />
      <SeedAcademicButton />
    </View>
  );
}
