import { useState } from "react";
import { Pressable, StyleSheet } from "react-native";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useLookParts } from "@/looks/LookProvider";
import { NameEditor } from "@/settings/NameEditor";
import { CONTROL_HEIGHT } from "@/theme/constants";
import { BUCKET_NAME_MAX_LENGTH } from "./constants";

type BucketNameProps = {
  name: string;
  icon: string | null;
  // Left out for someone who can only look
  onRename?: (name: string) => Promise<string | undefined>;
};

export function BucketName({ name, icon, onRename }: BucketNameProps) {
  const { heading } = useLookParts();
  const [editing, setEditing] = useState(false);

  if (editing && onRename) {
    return (
      <NameEditor
        label="name"
        value={name}
        maxLength={BUCKET_NAME_MAX_LENGTH}
        onSave={onRename}
        onClose={() => setEditing(false)}
      />
    );
  }

  return (
    <Pressable
      accessibilityRole={onRename ? "button" : "header"}
      accessibilityLabel={onRename ? `rename ${name}` : name}
      disabled={!onRename}
      onPress={() => setEditing(true)}
      style={({ pressed }) => [styles.name, pressed && styles.pressed]}
    >
      <Text numberOfLines={1} style={[heading, styles.text]}>
        {icon ? `${icon} ${name}` : name}
      </Text>
      {onRename && <Icon name="edit" color="mutedForeground" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  name: { minHeight: CONTROL_HEIGHT, flexDirection: "row", alignItems: "center", gap: 8 },
  text: { flexShrink: 1 },
  pressed: { opacity: 0.6 },
});
