import { Stack } from "expo-router";
import { useFonts } from "expo-font";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SessionProvider, useSession } from "@/auth/SessionProvider";
import { LookProvider } from "@/looks/LookProvider";
import { FONT_FILES } from "@/theme/fonts";
import { ThemeProvider, useColors } from "@/theme/ThemeProvider";

export default function RootLayout() {
  return (
    <GestureHandlerRootView>
      <SessionProvider>
        <ThemeProvider>
          <LookProvider>
            <Screens />
          </LookProvider>
        </ThemeProvider>
      </SessionProvider>
    </GestureHandlerRootView>
  );
}

function Screens() {
  const colors = useColors();
  const { session } = useSession();
  const [fontsLoaded, fontsFailed] = useFonts(FONT_FILES);
  // The launch screen stays up until there are screens to show. If the fonts can't load, the app
  // opens in the phone's own
  if (session === undefined || (!fontsLoaded && !fontsFailed)) return null;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={session !== null}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={session === null}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
    </Stack>
  );
}
