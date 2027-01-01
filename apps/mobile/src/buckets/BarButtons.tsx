import { Fragment, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { BarButton } from "@/components/BarButton";
import { Capy } from "@/components/Capy";
import { Icon } from "@/components/Icon";
import { Text } from "@/components/Text";
import { BAR_HEIGHT, SPACE } from "@/theme/constants";
import { useBottomBar } from "./bottom-bar";
import { ADD_ITEM, BAR_BUTTON_NAMES, type BarButton as BarButtonName } from "./constants";
import { BucketPile } from "./BucketPile";
import { ListDot } from "./ListDot";

export type BarButtonsProps = {
  listName: string;
  // The open one first, then those after it
  colors: readonly [string, ...string[]];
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
  colors,
  onSwitch,
  onSearch,
  onCapy,
  onAdd,
  canAdd,
}: BarButtonsProps) {
  const { order, hidden, sizes } = useBottomBar();
  const shown = order.filter((button) => !hidden.includes(button) && (button !== "add" || canAdd));
  const addIsWide = canAdd && sizes.add === "wide";
  const bucketIsWide = sizes.lists === "wide";
  // With nothing wide, the room goes beside the bucket, so the others stay by the thumb
  const spare = !addIsWide && !bucketIsWide;
  const bucketIsLast = shown.at(-1) === "lists";

  const buttons: Record<BarButtonName, ReactNode> = {
    lists: (
      <BarButton
        label={`${listName}, switch list`}
        size={BAR_HEIGHT}
        onPress={onSwitch}
        style={[styles.bucket, bucketIsWide && styles.wide]}
        faceStyle={sizes.lists !== "icon" && styles.listFace}
      >
        {sizes.lists === "icon" ? (
          <BucketPile colors={colors} />
        ) : (
          <>
            <ListDot color={colors[0]} />
            <Text numberOfLines={1} style={styles.name}>
              {listName}
            </Text>
          </>
        )}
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
      <BarButton
        label={ADD_ITEM}
        size={BAR_HEIGHT}
        onPress={onAdd}
        strong
        style={addIsWide && styles.wide}
        faceStyle={addIsWide && styles.addFace}
      >
        <Icon name="plus" color="primaryForeground" />
        {addIsWide && (
          <Text strong color="primaryForeground" numberOfLines={1} style={styles.name}>
            {shown.length < order.length ? ADD_ITEM : BAR_BUTTON_NAMES.add}
          </Text>
        )}
      </BarButton>
    ),
  };

  return (
    <View style={styles.buttons}>
      {shown.map((button) => (
        <Fragment key={button}>
          {button === "lists" && spare && bucketIsLast && <View style={styles.room} />}
          {buttons[button]}
          {button === "lists" && spare && !bucketIsLast && <View style={styles.room} />}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  buttons: { flexDirection: "row", gap: 10 },
  room: { flex: 1 },
  wide: { flexGrow: 1 },
  // Its name gets shorter before anything else has to
  bucket: { flexShrink: 1, minWidth: BAR_HEIGHT },
  addFace: { gap: 6, paddingHorizontal: SPACE.medium },
  listFace: { justifyContent: "flex-start", gap: 10, paddingHorizontal: SPACE.medium },
  name: { flexShrink: 1 },
});
