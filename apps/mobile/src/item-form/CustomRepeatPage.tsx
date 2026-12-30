import type { ComponentProps, PropsWithChildren } from "react";
import {
  Button,
  Form,
  HStack,
  Image as Symbol,
  Picker,
  Section,
  Spacer,
  Text,
} from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  foregroundStyle,
  frame,
  labelsHidden,
  pickerStyle,
  tag,
} from "@expo/ui/swift-ui/modifiers";
import { LAST_DAY_OF_MONTH, RECURRING_FREQUENCIES } from "@heycapy/core/items/constants";
import { describeRepeat } from "@heycapy/core/items/repeat-label";
import { toggleRepeatDay } from "@heycapy/core/items/repeat";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { MONDAY_FIRST, WEEKDAY_NAMES } from "@heycapy/core/time/constants";
import { useColors } from "@/theme/ThemeProvider";
import { REPEAT_WHEEL_MAX } from "./constants";

type Modifiers = ComponentProps<typeof Form>["modifiers"];

type CustomRepeatPageProps = PropsWithChildren<{
  value: RecurringConfig;
  modifiers: Modifiers;
  rowModifiers: Modifiers;
  onChange: (value: RecurringConfig) => void;
}>;

const WHEEL = [pickerStyle("wheel"), labelsHidden()];
const WHEELS_HEIGHT = 150;
const SAME_DAY = "same day";
const LAST_DAY = "last day";

export function CustomRepeatPage({
  value,
  modifiers,
  rowModifiers,
  onChange,
  children,
}: CustomRepeatPageProps) {
  const colors = useColors();
  const { interval, frequency } = value;
  const amounts = Array.from({ length: Math.max(REPEAT_WHEEL_MAX, interval) }, (_, i) => i + 1);

  return (
    <Form modifiers={modifiers}>
      <Section
        modifiers={rowModifiers}
        footer={<Text>{`repeats ${describeRepeat({ ...value, endDate: null })}`}</Text>}
      >
        <HStack spacing={0} modifiers={[frame({ height: WHEELS_HEIGHT })]}>
          <Text modifiers={[foregroundStyle(colors.mutedForeground)]}>every</Text>
          <Picker
            label="how many"
            selection={interval}
            onSelectionChange={(next) => onChange({ ...value, interval: next })}
            modifiers={WHEEL}
          >
            {amounts.map((amount) => (
              <Text key={amount} modifiers={[tag(amount)]}>
                {String(amount)}
              </Text>
            ))}
          </Picker>
          <Picker
            label="unit"
            selection={frequency}
            onSelectionChange={(next) => {
              if (next === frequency) return;
              onChange({ ...value, frequency: next, weekdays: undefined, anchorDay: undefined });
            }}
            modifiers={WHEEL}
          >
            {RECURRING_FREQUENCIES.map((unit) => (
              <Text key={unit.value} modifiers={[tag(unit.value)]}>
                {interval === 1 ? unit.label : `${unit.label}s`}
              </Text>
            ))}
          </Picker>
        </HStack>
      </Section>
      {frequency === "weekly" && (
        <Section
          title={value.weekdays?.length ? "on" : "on the due date's day"}
          modifiers={rowModifiers}
        >
          {MONDAY_FIRST.map((day) => {
            const on = value.weekdays?.includes(day) ?? false;
            return (
              <Button
                key={day}
                onPress={() => onChange(toggleRepeatDay(value, day))}
                modifiers={on ? [accessibilityAddTraits(["isSelected"])] : undefined}
              >
                <HStack>
                  <Text modifiers={[foregroundStyle(colors.foreground)]}>
                    {WEEKDAY_NAMES[day] ?? ""}
                  </Text>
                  <Spacer />
                  {on && <Symbol systemName="checkmark" size={16} color={colors.primary} />}
                </HStack>
              </Button>
            );
          })}
        </Section>
      )}
      {frequency === "monthly" && (
        <Section title="on" modifiers={rowModifiers}>
          <Picker
            label="on"
            selection={value.anchorDay === LAST_DAY_OF_MONTH ? LAST_DAY : SAME_DAY}
            onSelectionChange={(next) =>
              onChange({ ...value, anchorDay: next === LAST_DAY ? LAST_DAY_OF_MONTH : undefined })
            }
            modifiers={[pickerStyle("inline"), labelsHidden()]}
          >
            {[SAME_DAY, LAST_DAY].map((choice) => (
              <Text key={choice} modifiers={[tag(choice)]}>
                {choice}
              </Text>
            ))}
          </Picker>
        </Section>
      )}
      {children}
    </Form>
  );
}
