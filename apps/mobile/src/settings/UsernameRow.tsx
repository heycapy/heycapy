import { useState } from "react";
import { Pressable, View } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import type { Account } from "./account";
import { USERNAME_MAX_LENGTH } from "./constants";
import { NameEditor } from "./NameEditor";
import { ROW } from "./row";

type UsernameRowProps = {
  username: string;
  changes: Account["changes"];
  // Answers with what was wrong, if anything
  onRename: (username: string) => Promise<string | undefined>;
};

export function UsernameRow({ username, changes, onRename }: UsernameRowProps) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <NameEditor
        label="username"
        value={username}
        maxLength={USERNAME_MAX_LENGTH}
        note={changes.note}
        locked={!changes.allowed}
        handle
        onSave={onRename}
        onClose={() => setEditing(false)}
      />
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`username, ${username}`}
      accessibilityHint="opens it to edit"
      onPress={() => setEditing(true)}
      style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
    >
      <Text>username</Text>
      <Text color="mutedForeground" numberOfLines={1} style={ROW.value}>
        {username}
      </Text>
      <View style={ROW.arrow}>
        <Icon name="right" color="mutedForeground" size={16} />
      </View>
    </Pressable>
  );
}
