import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { browserTimezone } from "@heycapy/core/time/editor";
import { SearchBox } from "@/buckets/SearchBox";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useKeyboardHeight } from "@/components/use-keyboard-height";
import type { Result } from "@/server/request";
import { SPACE } from "@/theme/constants";
import { useColors } from "@/theme/ThemeProvider";
import { foundTimezones, placeLine, type Timezone } from "../account";
import { useLoadedAccount } from "../AccountProvider";
import { NO_PLACE, NOT_SAVED } from "../constants";
import { LoadProblem } from "../LoadProblem";
import { ROW } from "../row";
import type { PageProps } from "../Settings";

const HERE = "where this phone is";

function timeIn(timezone: string, now: Date): string {
  try {
    return now.toLocaleTimeString([], {
      timeZone: timezone,
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function TimezonePage({ onPage }: PageProps) {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const { api, account, moveTo } = useLoadedAccount();
  const [loaded, setLoaded] = useState<Result<{ timezones: Timezone[]; here: string | null }>>();
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState<string>();
  const [now] = useState(() => new Date());

  useEffect(() => {
    let left = false;
    void api.timezones(browserTimezone()).then((result) => {
      if (!left) setLoaded(result);
    });
    return () => {
      left = true;
    };
  }, [api, attempt]);

  if (!loaded) return <ActivityIndicator color={colors.mutedForeground} />;
  if (!loaded.ok) {
    return (
      <LoadProblem
        error={loaded.error}
        onRetry={() => {
          setLoaded(undefined);
          setAttempt((count) => count + 1);
        }}
      />
    );
  }

  const { timezones, here } = loaded.value;
  const current = account?.timezone?.id;

  async function pick(id: string) {
    if (saving) return;
    setSaving(id);
    const problem = await moveTo(id);
    setSaving(undefined);
    if (problem) Alert.alert(NOT_SAVED, problem);
    else onPage("account");
  }

  return (
    <View
      style={[
        styles.page,
        { paddingBottom: keyboard > 0 ? keyboard + SPACE.small : Math.max(bottom, SPACE.medium) },
      ]}
    >
      <FlatList
        data={foundTimezones(timezones, query, [here, current])}
        keyExtractor={({ id }) => id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: colors.muted }} />}
        ListEmptyComponent={
          <Text color="mutedForeground" style={styles.none}>
            {NO_PLACE}
          </Text>
        }
        renderItem={({ item, item: { id, city } }) => (
          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ checked: id === current, busy: id === saving }}
            onPress={() => void pick(id)}
            style={({ pressed }) => [
              ROW.row,
              styles.row,
              (pressed || id === saving) && ROW.pressed,
            ]}
          >
            <View style={styles.place}>
              <Text>{city}</Text>
              <Text size="small" color="mutedForeground" numberOfLines={1}>
                {id === here ? HERE : placeLine(item, query)}
              </Text>
            </View>
            {id === current && <Icon name="check" color="primary" size={20} />}
            <Text color="mutedForeground">{timeIn(id, now)}</Text>
          </Pressable>
        )}
      />
      <SearchBox label="search a city or country" value={query} onChange={setQuery} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  list: { paddingHorizontal: SPACE.medium },
  row: { paddingVertical: 8 },
  place: { flex: 1, gap: 2 },
  none: { textAlign: "center", padding: SPACE.large },
});
