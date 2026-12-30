import { StyleSheet, View } from "react-native";
import { Loading } from "@/components/Loading";
import { Text } from "@/components/Text";
import { CHANNEL_PAGES, type Page } from "../constants";
import { LoadProblem } from "../LoadProblem";
import { OpenRow } from "../OpenRow";
import { Rows } from "../Rows";
import { SwitchRow } from "../SwitchRow";
import { useLoadedChannels } from "./ChannelsProvider";
import { channelSummary } from "./setup";

export function ChannelRows({ onPage }: { onPage: (page: Page) => void }) {
  const { setup, error, reload, turn } = useLoadedChannels();
  const summary = setup && channelSummary(setup);
  return (
    <View style={styles.channels}>
      <Text accessibilityRole="header" size="small" color="mutedForeground">
        also send my reminders to
      </Text>
      {!setup && !error && <Loading />}
      {error && <LoadProblem error={error} onRetry={() => void reload()} />}
      {setup && (
        <Rows>
          {CHANNEL_PAGES.map((page) =>
            page === "telegram" && !setup.telegram.available ? null : (
              <OpenRow
                key={page}
                label={page}
                value={summary?.[page]}
                onPress={() => onPage(page)}
              />
            )
          )}
          {setup.push.available && (
            <SwitchRow
              label="my web browser"
              on={setup.push.on}
              onChange={(on) => void turn({ push: { on } })}
            />
          )}
        </Rows>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ channels: { gap: 4 } });
