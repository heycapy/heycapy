import { Fragment, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { BarButton } from "@/components/BarButton";
import { Capy } from "@/components/Capy";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { BAR_HEIGHT, SPACE } from "@/theme/constants";
import { useBottomBar } from "./bottom-bar";
import type { BarButton as BarButtonName } from "./constants";
import { ListDot } from "./ListDot";

export type BarButtonsProps = {
  listName: string;
  color: string;
  onSwitch?: () => void;
  onSearch?: () => void;
  onCapy?: () => void;
  onAdd?: () => void;
  // Left out where nothing can be added
  canAdd: boolean;
};

// In the person's own order, without the ones they hid
export function BarButtons({
  listName,
  color,
  onSwitch,
  onSearch,
  onCapy,
  onAdd,
  canAdd,
}: BarButtonsProps) {
  const { order, hidden } = useBottomBar();
  const shown = order.filter((button) => !hidden.includes(button) && (button !== "add" || canAdd));

  const buttons: Record<BarButtonName, ReactNode> = {
    lists: (
      <BarButton
        label={`${listName}, switch list`}
        size={BAR_HEIGHT}
        onPress={onSwitch}
        style={styles.list}
        faceStyle={styles.listFace}
      >
        <ListDot color={color} />
        <Text numberOfLines={1} style={styles.name}>
          {listName}
        </Text>
      </BarButton>
    ),
    search: (
      <BarButton label="search" size={BAR_HEIGHT} onPress={onSearch}>
        <Icon name="search" size={22} />
      </BarButton>
    ),
    capy: (
      <BarButton label="ask capy" size={BAR_HEIGHT} onPress={onCapy}>
        <Capy size={32} moves={false} />
      </BarButton>
    ),
    add: (
      <BarButton label="add item" size={BAR_HEIGHT} onPress={onAdd} strong>
        <Icon name="plus" color="primaryForeground" />
      </BarButton>
    ),
  };

  return (
    <View style={styles.buttons}>
      {shown.map((button) => (
        <Fragment key={button}>{buttons[button]}</Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: "row", gap: 10 },
  list: { flex: 1 },
  listFace: { justifyContent: "flex-start", gap: 10, paddingHorizontal: SPACE.medium },
  name: { flex: 1 },
});
