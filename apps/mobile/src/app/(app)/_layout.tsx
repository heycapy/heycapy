import { Stack } from "expo-router";
import { useSession } from "@/auth/SessionProvider";
import { ItemActionsProvider } from "@/buckets/ItemActionsProvider";
import { RemindersProvider } from "@/reminders/RemindersProvider";
import { SettingsPanel } from "@/settings/SettingsPanel";
import { SyncProvider } from "@/sync/SyncProvider";
import { DRAWER_HEIGHTS } from "@/theme/constants";
import { useColors } from "@/theme/ThemeProvider";

const DRAWER = {
  presentation: "formSheet",
  sheetGrabberVisible: true,
} as const;

export default function AppLayout() {
  const colors = useColors();
  const drawer = { ...DRAWER, contentStyle: { backgroundColor: colors.card } };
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
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen
                name="lists"
                options={{ ...drawer, sheetAllowedDetents: DRAWER_HEIGHTS }}
              />
              <Stack.Screen
                name="add"
                options={{ ...drawer, sheetAllowedDetents: "fitToContents" }}
              />
              <Stack.Screen
                name="bucket"
                options={{ ...drawer, sheetAllowedDetents: "fitToContents" }}
              />
              <Stack.Screen
                name="move"
                options={{ ...drawer, sheetAllowedDetents: "fitToContents" }}
              />
              <Stack.Screen
                name="edit"
                options={{ ...drawer, sheetAllowedDetents: DRAWER_HEIGHTS }}
              />
            </Stack>
          </SettingsPanel>
        </ItemActionsProvider>
      </RemindersProvider>
    </SyncProvider>
  );
}
