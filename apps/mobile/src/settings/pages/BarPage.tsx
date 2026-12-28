import { View } from "react-native";
import { BarButtons } from "@/buckets/BarButtons";
import { canHide, moveBarButton, showBarButton, useBottomBar } from "@/buckets/bottom-bar";
import { BAR_BUTTON_NAMES, BAR_BUTTONS, TODAY_LIST } from "@/buckets/constants";
import { Reorder } from "@/components/Reorder";
import { Text } from "@/components/Text";
import { useColors } from "@/theme/ThemeProvider";
import { SwitchRow } from "../SwitchRow";

export function BarPage() {
  const colors = useColors();
  const { order, hidden } = useBottomBar();
  return (
    <>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <BarButtons listName={TODAY_LIST} color={colors.primary} canAdd />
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
            <Text>{BAR_BUTTON_NAMES[button]}</Text>
          )
        }
      />
    </>
  );
}
