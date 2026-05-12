import React, { useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";
import AppText from "../../components/common/AppText";
import { colors, radii, spacing, typography } from "../../styles/theme";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setIsLoading(true);
    const result = await login(email, password);
    setIsLoading(false);

    if (!result.success) {
      Alert.alert("Login Failed", result.error);
    }
    // On success, auth state will change and navigate automatically
    // or you can add explicit navigation here
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <AppText color={colors.accentStrong} size={18} weight="700" align="center" style={styles.universityName}>
          LIMKOKWING UNIVERSITY
        </AppText>
        <AppText color={colors.accent} size={12} weight="600" align="center" style={styles.country}>
          LESOTHO
        </AppText>
        <View style={styles.separator} />

        <AppText color={colors.textInverse} size={typography.title} weight="700" align="center" style={styles.title}>
          Welcome Back
        </AppText>
        <AppText color={colors.textSubtle} size={typography.body} align="center" style={styles.subtitle}>
          Sign in to continue
        </AppText>

        <TextInput
          style={styles.input}
          placeholder="Email"
          placeholderTextColor="#888"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!isLoading}
        />

        <TextInput
          style={styles.input}
          placeholder="Password"
          placeholderTextColor="#888"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          editable={!isLoading}
        />

        {isLoading ? (
          <ActivityIndicator
            size="large"
            color="#632390"
            style={styles.loader}
          />
        ) : (
          <TouchableOpacity style={styles.button} onPress={handleLogin}>
            <AppText color={colors.textInverse} size={typography.body} weight="600">
              Sign In
            </AppText>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.linkContainer}
          onPress={() => router.push("/register")}
          disabled={isLoading}
        >
          <AppText color={colors.accentStrong} size={14} weight="500">
            Don&apos;t have an account? Sign Up
          </AppText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.darkBackground,
    padding: spacing.xl,
  },
  card: {
    backgroundColor: colors.darkSurface,
    borderRadius: radii.lg,
    padding: spacing.xxl,
    width: "100%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  universityName: {
    letterSpacing: 2,
    marginBottom: spacing.xs,
  },
  country: {
    marginBottom: spacing.lg,
  },
  separator: {
    height: 1,
    backgroundColor: colors.accentStrong,
    marginBottom: spacing.xxl,
  },
  title: {
    marginBottom: spacing.xs,
  },
  subtitle: {
    marginBottom: 32,
  },
  input: {
    backgroundColor: colors.mutedSurface,
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.md,
    padding: spacing.lg,
    fontSize: typography.body,
    color: colors.textInverse,
    marginBottom: spacing.lg,
  },
  button: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    padding: spacing.lg,
    alignItems: "center",
    marginTop: spacing.sm,
  },
  loader: {
    marginTop: spacing.lg,
  },
  linkContainer: {
    marginTop: spacing.xl,
    alignItems: "center",
  },
});
