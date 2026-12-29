import { ScrollView, StyleSheet } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { bucketColor } from "@/buckets/color";
import { ListDot } from "@/buckets/ListDot";
import { ToolButton, ToolMenu, ToolSwitch } from "@/components/ToolButton";
import { TOOL_PADDING } from "@/theme/constants";
import { useTheme } from "@/theme/ThemeProvider";
import type { InputId } from "./DetailInput";
import { detailsOf } from "./details";
import type { Draft } from "./draft";
import { isMenu, menuOf } from "./menus";
import type { Person } from "./people";
import { remindsYou } from "./reminder-times";
import { useUrgentSwitch } from "./use-urgent-switch";

type AddToolsProps = {
  buckets: SyncedBucket[];
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  zone: string;
  panel: InputId | null;
  // The bucket's own fields are shown
  more: boolean;
  onChange: (changed: Partial<Draft>) => void;
  onMove: (bucket: SyncedBucket) => void;
  onOpen: (panel: InputId) => void;
  onClose: () => void;
  onMore: () => void;
};

const nameOf = ({ icon, name }: SyncedBucket) => (icon ? `${icon} ${name}` : name);

// One line of everything but the title and the date, only icons until something is set
export function AddTools({
  buckets,
  bucket,
  people,
  draft,
  zone,
  panel,
  more,
  onChange,
  onMove,
  onOpen,
  onClose,
  onMore,
}: AddToolsProps) {
  const { theme } = useTheme();
  const now = new Date();
  const setUrgent = useUrgentSwitch(remindsYou(people, draft.assigned), onChange);
  const onCustom = (custom: InputId | null) => {
    if (custom) onOpen(custom);
    else if (panel) onClose();
  };

  return (
    <ScrollView
      horizontal
      keyboardShouldPersistTaps="always"
      showsHorizontalScrollIndicator={false}
      style={styles.tools}
    >
      {buckets.length > 1 && (
        <ToolMenu
          label={`bucket, ${bucket.name}`}
          mark={<ListDot color={bucketColor(theme, bucket.colorIndex)} />}
          text={bucket.name}
          choices={buckets.map((choice) => ({
            label: nameOf(choice),
            picked: choice.id === bucket.id,
            onPick: () => onMove(choice),
          }))}
        />
      )}
      {detailsOf(bucket, draft, people, zone, now).map(({ id, icon, name, value, set }) => {
        if (id === "due") return null;
        if (id === "urgent") {
          return (
            <ToolSwitch
              key={id}
              label={name}
              icon={icon}
              text={set ? name : undefined}
              set={set}
              onPress={() => setUrgent(!set)}
            />
          );
        }
        return isMenu(id) ? (
          <ToolMenu
            key={id}
            label={`${name}, ${value}`}
            icon={icon}
            text={set ? value : undefined}
            set={set}
            choices={menuOf(id, { bucket, people, draft, now, onChange, onCustom })}
          />
        ) : (
          <ToolButton key={id} label={name} icon={icon} set={set} open={more} onPress={onMore} />
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ tools: { flex: 1, marginLeft: -TOOL_PADDING } });
