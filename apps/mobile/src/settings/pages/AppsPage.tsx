import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { OpenRow } from "../OpenRow";
import { useLoadedChannels } from "../reminder-channels/ChannelsProvider";
import { CHANNEL_NOTES } from "../reminder-channels/constants";
import { appPlace } from "../reminder-channels/setup";
import { Rows } from "../Rows";
import type { PageProps } from "../Settings";

export function AppsPage({ onPage }: PageProps) {
  const { setup, setApp } = useLoadedChannels();
  if (!setup) return null;
  const { apps, appsMax } = setup;

  function open(id: number | undefined) {
    setApp(id);
    onPage("app");
  }

  return (
    <>
      <Text color="mutedForeground">{CHANNEL_NOTES.apps}</Text>
      <Rows>
        {apps.map((app) => (
          <OpenRow
            key={app.id}
            label={app.name}
            value={app.on ? appPlace(app) : "off"}
            onPress={() => open(app.id)}
          />
        ))}
      </Rows>
      <View style={styles.add}>
        {apps.length < appsMax ? (
          <TextButton label="add an app" onPress={() => open(undefined)} />
        ) : (
          <Text size="small" color="mutedForeground">
            {appsMax} is the most you can add
          </Text>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({ add: { alignItems: "flex-start" } });
