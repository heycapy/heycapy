import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { SessionProvider, useSession } from "@/auth/SessionProvider";
import { LookProvider } from "@/looks/LookProvider";
import { COLORS } from "@/theme/constants";
import { FONT_FILES } from "@/theme/fonts";

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="light" />
      <LookProvider>
        <Screens />
      </LookProvider>
    </SessionProvider>
  );
}

function Screens() {
  const { session } = useSession();
  const [fontsLoaded, fontsFailed] = useFonts(FONT_FILES);
  // The launch screen stays up until there are screens to show. If the fonts can't load, the app
  // opens in the phone's own
  if (session === undefined || (!fontsLoaded && !fontsFailed)) return null;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Protected guard={session !== null}>
        <Stack.Screen name="(app)/index" />
      </Stack.Protected>
      <Stack.Protected guard={session === null}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}
