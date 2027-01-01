import { Pressable, StyleSheet, View } from "react-native";
import { useSession } from "@/auth/SessionProvider";
import { Face } from "@/components/Face";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { useSync } from "@/sync/SyncProvider";
import { OWN_PICTURE_SIZE } from "./constants";
import { ownProfile } from "./own-profile";
import { ROW } from "./row";

export function AccountRow({ onPress }: { onPress: () => void }) {
  const { session } = useSession();
  const { snapshot } = useSync();
  if (!session) return null;
  const { id, email } = session.user;
  const { name, avatar } = ownProfile(snapshot?.records ?? [], id);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={["account", name, email].filter(Boolean).join(", ")}
      onPress={onPress}
      style={({ pressed }) => [ROW.row, pressed && ROW.pressed]}
    >
      <Face userId={id} avatar={avatar} size={OWN_PICTURE_SIZE} />
      <View style={styles.who}>
        <Text strong numberOfLines={1}>
          {name ?? "account"}
        </Text>
        <Text size="small" color="mutedForeground" numberOfLines={1}>
          {email}
        </Text>
      </View>
      <View style={ROW.arrow}>
        <Icon name="right" color="mutedForeground" size={16} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({ who: { flex: 1 } });
