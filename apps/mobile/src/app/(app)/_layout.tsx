import { Stack } from "expo-router";
import { useSession } from "@/auth/SessionProvider";
import { RemindersProvider } from "@/reminders/RemindersProvider";
import { SyncProvider } from "@/sync/SyncProvider";
import { COLORS, LISTS_SHEET_HEIGHTS } from "@/theme/constants";

const DRAWER = {
  presentation: "formSheet",
  sheetGrabberVisible: true,
  contentStyle: { backgroundColor: COLORS.card },
} as const;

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
          <Stack.Screen
            name="lists"
            options={{ ...DRAWER, sheetAllowedDetents: LISTS_SHEET_HEIGHTS }}
          />
          <Stack.Screen name="add" options={{ ...DRAWER, sheetAllowedDetents: "fitToContents" }} />
          <Stack.Screen name="edit" options={{ presentation: "modal" }} />
        </Stack>
      </RemindersProvider>
    </SyncProvider>
  );
}
