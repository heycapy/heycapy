import { Stack } from "expo-router";
import { useSession } from "@/auth/SessionProvider";
import { SyncProvider } from "@/sync/SyncProvider";
import { COLORS } from "@/theme/constants";

export default function AppLayout() {
  const { session, signOut } = useSession();
  if (!session) return null;
  return (
    <SyncProvider key={session.token} session={session} endSession={signOut}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: COLORS.background },
        }}
      >
        <Stack.Screen name="add" options={{ presentation: "modal" }} />
      </Stack>
    </SyncProvider>
  );
}
