import { Stack } from "expo-router";
import { Platform } from "react-native";
import { BucketPanel } from "@/bucket-settings/BucketPanel";
import { useSession } from "@/auth/SessionProvider";
import { ChatProvider } from "@/capy/ChatProvider";
import { ItemActionsProvider } from "@/buckets/ItemActionsProvider";
import { RemindersProvider } from "@/reminders/RemindersProvider";
import { SettingsPanel } from "@/settings/SettingsPanel";
import { SyncProvider } from "@/sync/SyncProvider";
import { ANDROID_DRAWER_RADIUS, DRAWER_HEIGHTS } from "@/theme/constants";
import { useColors } from "@/theme/ThemeProvider";
import { WidgetLists } from "@/widget/WidgetLists";

const DRAWER = {
  presentation: "formSheet",
  sheetGrabberVisible: true,
  // An iPhone rounds it by itself
  ...(Platform.OS === "android" && { sheetCornerRadius: ANDROID_DRAWER_RADIUS }),
} as const;

export default function AppLayout() {
  const colors = useColors();
  const drawer = { ...DRAWER, contentStyle: { backgroundColor: colors.card } };
  const { session, signOut } = useSession();
  if (!session) return null;
  return (
    <SyncProvider key={session.token} session={session} endSession={signOut}>
      <RemindersProvider>
        <WidgetLists />
        <ItemActionsProvider>
          <ChatProvider session={session}>
            <BucketPanel>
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
                    name="capy"
                    options={{
                      ...drawer,
                      // At part of the height, Android puts the box to type in below the screen
                      sheetAllowedDetents: Platform.OS === "android" ? [1] : DRAWER_HEIGHTS,
                      // As high as the drawer, or an iPhone lets the box to type in go off the screen
                      contentStyle: { ...drawer.contentStyle, bottom: 0 },
                    }}
                  />
                  <Stack.Screen
                    name="search"
                    options={{
                      ...DRAWER,
                      sheetAllowedDetents: [1],
                      // The rows are made for the list's own color. As high as the drawer, like capy's
                      contentStyle: { backgroundColor: colors.background, bottom: 0 },
                    }}
                  />
                  <Stack.Screen
                    name="arrange"
                    options={{
                      ...drawer,
                      sheetAllowedDetents: [1],
                      contentStyle: { ...drawer.contentStyle, bottom: 0 },
                    }}
                  />
                  <Stack.Screen
                    name="add"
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
            </BucketPanel>
          </ChatProvider>
        </ItemActionsProvider>
      </RemindersProvider>
    </SyncProvider>
  );
}
