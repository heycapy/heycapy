import { Alert, StyleSheet, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Menu } from "@/components/Menu";
import { Text } from "@/components/Text";
import type { Person } from "@/item-form/people";
import { ROW } from "@/settings/row";
import { CONTROL_HEIGHT } from "@/theme/constants";

type PersonRowProps = {
  person: Person;
  isOwner: boolean;
  bucketName: string;
  // Both left out where there is nothing to change
  onRemove?: () => void;
  onMakeOwner?: () => void;
};

export function PersonRow({ person, isOwner, bucketName, onRemove, onMakeOwner }: PersonRowProps) {
  const { name } = person;

  const ask = (title: string, note: string, button: string, onPress: () => void) =>
    Alert.alert(title, note, [
      { text: "Cancel", style: "cancel" },
      { text: button, style: "destructive", onPress },
    ]);

  return (
    <View style={ROW.row}>
      <View accessible style={styles.person}>
        <Icon name="user" color="mutedForeground" />
        <Text numberOfLines={1} style={styles.name}>
          {name}
        </Text>
        {isOwner && <Text color="mutedForeground">owner</Text>}
      </View>
      {onRemove && onMakeOwner && (
        <Menu
          choices={[
            {
              label: "make owner",
              picked: false,
              onPick: () =>
                ask(
                  `Make ${name} the owner?`,
                  `You stay in “${bucketName}”, but only they can change it then.`,
                  "Make owner",
                  onMakeOwner
                ),
            },
            {
              label: "remove",
              picked: false,
              onPick: () =>
                ask(
                  `Remove ${name}?`,
                  `They can't see “${bucketName}” any more.`,
                  "Remove",
                  onRemove
                ),
            },
          ]}
        >
          <View
            accessible
            accessibilityRole="button"
            accessibilityLabel={`change ${name}`}
            style={styles.more}
          >
            <Icon name="more" color="mutedForeground" />
          </View>
        </Menu>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  person: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  name: { flexShrink: 1 },
  // Its icon has room around it, this lines it up with the edge
  more: {
    width: CONTROL_HEIGHT,
    height: CONTROL_HEIGHT,
    marginRight: -12,
    alignItems: "center",
    justifyContent: "center",
  },
});
