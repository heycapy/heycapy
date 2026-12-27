import { Stack } from "expo-router";
import { useSession } from "@/auth/SessionProvider";
import { RemindersProvider } from "@/reminders/RemindersProvider";
import { SyncProvider } from "@/sync/SyncProvider";
import { COLORS } from "@/theme/constants";

export default function AppLayout() {
  const { session, signOut } = useSession();
  if (!session) return null;
  return (
    <SyncProvider key={session.token} session={session} endSession={signOut}>
      <RemindersProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: COLORS.background },
          }}
        >
          <Stack.Screen name="add" options={{ presentation: "modal" }} />
          <Stack.Screen name="edit" options={{ presentation: "modal" }} />
        </Stack>
      </RemindersProvider>
    </SyncProvider>
  );
}
