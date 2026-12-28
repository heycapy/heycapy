import { ScrollView, StyleSheet } from "react-native";
import type { SyncedBucket } from "@heycapy/core/buckets/list";
import { bucketColor } from "@/buckets/color";
import { ListDot } from "@/buckets/ListDot";
import { ToolButton, ToolMenu } from "@/components/ToolButton";
import { TOOL_PADDING } from "@/theme/constants";
import type { InputId } from "./DetailInput";
import { detailsOf } from "./details";
import type { Draft } from "./draft";
import { isMenu, menuOf } from "./menus";
import type { Person } from "./people";
import type { ReminderTimes } from "./reminder-times";

type AddToolsProps = {
  buckets: SyncedBucket[];
  bucket: SyncedBucket;
  people: Person[];
  draft: Draft;
  zone: string;
  timeOf: ReminderTimes;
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
  timeOf,
  panel,
  more,
  onChange,
  onMove,
  onOpen,
  onClose,
  onMore,
}: AddToolsProps) {
  const now = new Date();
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
          mark={<ListDot color={bucketColor(bucket.colorIndex)} />}
          text={bucket.name}
          choices={buckets.map((choice) => ({
            label: nameOf(choice),
            picked: choice.id === bucket.id,
            onPick: () => onMove(choice),
          }))}
        />
      )}
      {detailsOf(bucket, draft, people, zone, now, timeOf).map(
        ({ id, icon, name, value, short, set }) => {
          if (id === "due") return null;
          return isMenu(id) ? (
            <ToolMenu
              key={id}
              label={`${name}, ${value}`}
              icon={icon}
              text={set ? (short ?? value) : undefined}
              set={set}
              choices={menuOf(id, { bucket, people, draft, now, timeOf, onChange, onCustom })}
            />
          ) : (
            <ToolButton key={id} label={name} icon={icon} set={set} open={more} onPress={onMore} />
          );
        }
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({ tools: { flex: 1, marginLeft: -TOOL_PADDING } });
