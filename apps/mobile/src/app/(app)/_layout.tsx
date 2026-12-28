import { Stack } from "expo-router";
import { useSession } from "@/auth/SessionProvider";
import { ItemActionsProvider } from "@/buckets/ItemActionsProvider";
import { RemindersProvider } from "@/reminders/RemindersProvider";
import { SettingsPanel } from "@/settings/SettingsPanel";
import { SyncProvider } from "@/sync/SyncProvider";
import { COLORS, DRAWER_HEIGHTS } from "@/theme/constants";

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
        <ItemActionsProvider>
          <SettingsPanel>
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: COLORS.background },
              }}
            >
              <Stack.Screen
                name="lists"
                options={{ ...DRAWER, sheetAllowedDetents: DRAWER_HEIGHTS }}
              />
              <Stack.Screen
                name="add"
                options={{ ...DRAWER, sheetAllowedDetents: "fitToContents" }}
              />
              <Stack.Screen
                name="bucket"
                options={{ ...DRAWER, sheetAllowedDetents: "fitToContents" }}
              />
              <Stack.Screen
                name="move"
                options={{ ...DRAWER, sheetAllowedDetents: "fitToContents" }}
              />
              <Stack.Screen
                name="edit"
                options={{ ...DRAWER, sheetAllowedDetents: DRAWER_HEIGHTS }}
              />
            </Stack>
          </SettingsPanel>
        </ItemActionsProvider>
      </RemindersProvider>
    </SyncProvider>
  );
}
