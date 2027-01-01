import { View } from "react-native";
import { BarButtons } from "@/buckets/BarButtons";
import { canHide, moveBarButton, showBarButton, sizeBar, useBottomBar } from "@/buckets/bottom-bar";
import {
  ADD_SIZES,
  BAR_BUTTON_NAMES,
  BAR_BUTTONS,
  BUCKET_SIZES,
  TODAY_LIST,
} from "@/buckets/constants";
import { pileColors } from "@/buckets/pile";
import { Reorder } from "@/components/Reorder";
import { Segments } from "@/components/Segments";
import { Text } from "@/components/Text";
import { useTheme } from "@/theme/ThemeProvider";
import { ROW } from "../row";
import { SwitchRow } from "../SwitchRow";

const SIZE_WIDTH = 58;
const SAMPLE = [0, 1, 2].map((id) => ({ id, colorIndex: id }));

export function BarPage() {
  const { theme } = useTheme();
  const { order, hidden, sizes } = useBottomBar();
  return (
    <>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <BarButtons listName={TODAY_LIST} colors={pileColors(theme, SAMPLE)} canAdd />
      </View>
      <Reorder
        ids={BAR_BUTTONS}
        order={order}
        labelOf={(button) => BAR_BUTTON_NAMES[button]}
        onMove={moveBarButton}
        renderRow={(button) =>
          canHide(button) ? (
            <SwitchRow
              label={BAR_BUTTON_NAMES[button]}
              on={!hidden.includes(button)}
              onChange={(on) => showBarButton(button, on)}
            />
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
