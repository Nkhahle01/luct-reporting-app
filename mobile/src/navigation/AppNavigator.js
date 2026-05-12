import React from "react";
import { Text, View, StyleSheet } from "react-native";
import { useAuth } from "../context/AuthContext";
import StudentStack from "./StudentStack";
import LecturerStack from "./LecturerStack";
import AdminStack from "./AdminStack";

export default function AppNavigator({ roleOverride }) {
  const { role: authRole } = useAuth();
  const activeRole = roleOverride || authRole;

  if (activeRole === "student") {
    return <StudentStack />;
  }

  if (activeRole === "lecturer") {
    return <LecturerStack />;
  }

  if (activeRole === "prl" || activeRole === "pl") {
    return <AdminStack role={activeRole} />;
  }

  return (
    <View style={styles.centered}>
      <Text style={styles.message}>No navigation available for this role.</Text>
    </View>
  );
}

export { StudentStack, LecturerStack, AdminStack };

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  message: {
    fontSize: 16,
    color: "#666666",
    textAlign: "center",
  },
});
