import {
  Stack,
  usePathname,
  useRootNavigationState,
  useRouter,
} from "expo-router";
import { AuthProvider, useAuth } from "../src/context/AuthContext";
import { ActivityIndicator, View, Text } from "react-native";
import { useEffect } from "react";

function RootLayoutNav() {
  const { user, role, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (loading || !navigationState?.key) {
      return;
    }

    // This root guard only resolves auth entry points and sends users into
    // the correct role layout. Screen-level navigation remains inside the
    // role trees under mobile/app/* and mobile/src/navigation/*.
    const isAuthRoute = pathname === "/login" || pathname === "/register";
    const isSeedRoute = pathname === "/seed";
    const isRootRoute = pathname === "/";

    if (!user) {
      if (!isAuthRoute && !isSeedRoute && pathname !== "/login") {
        router.replace("/login");
      }
      return;
    }

    if (!role) {
      return;
    }

    const roleRoot = `/${role}`;
    const isInRoleTree =
      pathname === roleRoot || pathname.startsWith(`${roleRoot}/`);

    if (
      pathname !== roleRoot &&
      (isAuthRoute || isRootRoute || (!isInRoleTree && !isSeedRoute))
    ) {
      router.replace(roleRoot);
    }
  }, [user, role, loading, navigationState?.key, pathname, router]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.message}>Loading...</Text>
      </View>
    );
  }

  if (user && !role) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.message}>Signing in...</Text>
      </View>
    );
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootLayoutNav />
    </AuthProvider>
  );
}

const styles = {
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  message: {
    marginTop: 12,
    fontSize: 16,
    color: "#666666",
  },
};
