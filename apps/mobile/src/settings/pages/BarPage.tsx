import { StyleSheet, View } from "react-native";
import {
  canHide,
  moveBarButton,
  showBarButton,
  shownButtons,
  sizeBar,
  useBottomBar,
} from "@/buckets/bottom-bar";
import {
  ADD_SIZES,
  BAR_BUTTON_NAMES,
  BAR_BUTTONS,
  BUCKET_SIZES,
  type BarButton,
} from "@/buckets/constants";
import { Reorder } from "@/components/Reorder";
import { Segments } from "@/components/Segments";
import { Text } from "@/components/Text";
import { SPACE } from "@/theme/constants";
import { BarPreview } from "../BarPreview";
import { ROW } from "../row";
import { SwitchRow } from "../SwitchRow";

const SIZE_WIDTH = 58;

export function BarPage() {
  const bar = useBottomBar();
  const { order, hidden, sizes } = bar;
  const away = order.filter((button) => hidden.includes(button));
  const showRow = (button: BarButton) => (
    <SwitchRow
      label={BAR_BUTTON_NAMES[button]}
      on={!hidden.includes(button)}
      onChange={(on) => showBarButton(button, on)}
    />
  );
  return (
    <>
      <BarPreview />
      <Text size="small" color="mutedForeground" style={styles.caption}>
        drag to change the order
      </Text>
      <Reorder
        ids={BAR_BUTTONS.filter((button) => !hidden.includes(button))}
        order={shownButtons(bar)}
        labelOf={(button) => BAR_BUTTON_NAMES[button]}
        onMove={moveBarButton}
        renderRow={(button) =>
          canHide(button) ? (
            showRow(button)
          ) : (
            <View style={ROW.row}>
              <Text numberOfLines={1} style={ROW.label}>
                {BAR_BUTTON_NAMES[button]}
              </Text>
              {button === "lists" && (
                <Sizes
                  label="size of bucket"
                  options={BUCKET_SIZES}
                  value={sizes.lists}
                  onPick={(lists) => sizeBar({ lists })}
                />
              )}
              {button === "add" && (
                <Sizes
                  label="size of add"
                  options={ADD_SIZES}
                  value={sizes.add}
                  onPick={(add) => sizeBar({ add })}
                />
              )}
            </View>
          )
        }
      />
      {away.length > 0 && (
        <View>
          <Text size="small" color="mutedForeground" style={styles.caption}>
            not in the bar
          </Text>
          {away.map((button) => (
            <View key={button}>{showRow(button)}</View>
          ))}
        </View>
      )}
    </>
  );
}

type SizesProps<Size> = {
  label: string;
  options: readonly Size[];
  value: Size;
  onPick: (size: Size) => void;
};

function Sizes<Size extends string>({ label, options, value, onPick }: SizesProps<Size>) {
  return (
    <View style={{ width: options.length * SIZE_WIDTH }}>
      <Segments
        label={label}
        options={options.map((size) => ({ value: size, label: size }))}
        isSelected={(size) => size === value}
        onPress={onPick}
      />
    </View>
  );
}

const styles = StyleSheet.create({ caption: { paddingTop: SPACE.medium } });
