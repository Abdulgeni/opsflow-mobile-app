import { useEffect } from "react";
import { Stack } from "expo-router";
import { colors } from "@/constants/theme";
import { connectSocket, disconnectSocket } from "@/lib/socket";

export default function AppLayout() {
  useEffect(() => {
    connectSocket();
    return () => disconnectSocket();
  }, []);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.charcoal },
        headerTintColor: colors.white,
        contentStyle: { backgroundColor: colors.ivory },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="property/[id]" options={{ title: "Property" }} />
      <Stack.Screen name="workflow/[id]" options={{ title: "Workflow" }} />
    </Stack>
  );
}
