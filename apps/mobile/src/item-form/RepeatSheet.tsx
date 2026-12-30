import { useState } from "react";
import { StyleSheet } from "react-native";
import {
  BottomSheet,
  Button,
  DatePicker,
  Form,
  Group,
  Host,
  LabeledContent,
  NavigationDestination,
  NavigationLink,
  NavigationStack,
  Picker,
  Section,
  Text,
  Toolbar,
  ToolbarItem,
} from "@expo/ui/swift-ui";
import {
  background,
  datePickerStyle,
  labelsHidden,
  listRowBackground,
  navigationBarTitleDisplayMode,
  navigationTitle,
  pickerStyle,
  presentationDragIndicator,
  scrollContentBackground,
  tag,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { CUSTOM_REPEAT } from "@heycapy/core/items/constants";
import { describeRepeat } from "@heycapy/core/items/repeat-label";
import type { RecurringConfig } from "@heycapy/core/rules/schemas";
import { browserTimezone } from "@heycapy/core/time/editor";
import { localDateString } from "@heycapy/core/time/zoned";
import { useTheme } from "@/theme/ThemeProvider";
import { FIRST_END_DAYS } from "./constants";
import { CustomRepeatPage } from "./CustomRepeatPage";
import { endChoices, isChoice, repeatChoices } from "./repeat-choices";
import { asDate, dayAfter } from "./when";

export const HAS_REPEAT_SHEET = true;

export type RepeatSheetProps = {
  open: boolean;
  value: RecurringConfig | null;
  // The due date, "YYYY-MM-DD"
  day: string;
  onChange: (value: RecurringConfig | null) => void;
  onClose: () => void;
};

const NEVER = -1;
const CUSTOM = -2;
const CUSTOM_PAGE = "custom";
const ON_A_DAY = "on a day";

export function RepeatSheet({ open, ...sheet }: RepeatSheetProps) {
  const { theme } = useTheme();
  return (
    <Host colorScheme={theme.scheme} seedColor={theme.colors.primary} style={styles.host}>
      <BottomSheet
        isPresented={open}
        onIsPresentedChange={(presented) => {
          if (!presented) sheet.onClose();
        }}
      >
        <Group modifiers={[presentationDragIndicator("visible")]}>
          <RepeatPages {...sheet} />
        </Group>
      </BottomSheet>
    </Host>
  );
}

function RepeatPages({ value, day, onChange, onClose }: Omit<RepeatSheetProps, "open">) {
  const { theme } = useTheme();
  const { colors } = theme;
  const choices = repeatChoices(day, value);
  // An end is set on its own here, so it doesn't make a repeat custom
  const endless = value && { ...value, endDate: null };
  const chosen = endless && choices.findIndex((choice) => isChoice(choice, endless, day));
  const selected = chosen === null ? NEVER : chosen < 0 ? CUSTOM : chosen;
  const row = [listRowBackground(colors.muted)];
  const page = [
    scrollContentBackground("hidden"),
    background(colors.card),
    navigationBarTitleDisplayMode("inline"),
  ];

  function pick(index: number) {
    const config = choices[index]?.config;
    onChange(config ? { ...config, endDate: value?.endDate ?? null } : null);
  }

  return (
    <NavigationStack
      modifiers={[tint(colors.primary)]}
      onPathChange={(path) => {
        if (path.includes(CUSTOM_PAGE) && !value) onChange(CUSTOM_REPEAT);
      }}
    >
      <Toolbar>
        <Form modifiers={[...page, navigationTitle("repeat")]}>
          <Section modifiers={row}>
            <Picker
              label="repeat"
              selection={selected}
              onSelectionChange={pick}
              modifiers={[pickerStyle("inline"), labelsHidden()]}
            >
              <Text modifiers={[tag(NEVER)]}>never</Text>
              {choices.map(({ label }, index) => (
                <Text key={label} modifiers={[tag(index)]}>
                  {label}
                </Text>
              ))}
            </Picker>
            <NavigationLink value={CUSTOM_PAGE}>
              <LabeledContent label="custom">
                <Text>{endless && selected === CUSTOM ? describeRepeat(endless) : ""}</Text>
              </LabeledContent>
            </NavigationLink>
          </Section>
          {value && (
            <EndSection
              end={value.endDate}
              day={day}
              background={colors.muted}
              onChange={(endDate) => onChange({ ...value, endDate })}
            />
          )}
        </Form>
        <Toolbar.Content>
          <ToolbarItem placement="confirmationAction">
            <Button label="done" systemImage="checkmark" onPress={onClose} />
          </ToolbarItem>
        </Toolbar.Content>
      </Toolbar>
      <NavigationDestination value={CUSTOM_PAGE}>
        <CustomRepeatPage
          value={value ?? CUSTOM_REPEAT}
          rowModifiers={row}
          modifiers={[...page, navigationTitle("custom")]}
          onChange={onChange}
        />
      </NavigationDestination>
    </NavigationStack>
  );
}

type EndSectionProps = {
  end: string | null | undefined;
  day: string;
  background: string;
  onChange: (end: string | null) => void;
};

function EndSection({ end, day, background, onChange }: EndSectionProps) {
  const choices = endChoices(day);
  const match = choices.find((choice) => choice.end === (end ?? null));
  // A day picked by hand can be the same as a choice's
  const [byHand, setByHand] = useState(false);
  const onADay = byHand || !match;
  const zone = browserTimezone();

  function pick(label: string) {
    setByHand(label === ON_A_DAY);
    if (label !== ON_A_DAY) return onChange(choices.find((c) => c.label === label)?.end ?? null);
    if (!end) onChange(dayAfter(day, FIRST_END_DAYS));
  }

  return (
    <Section modifiers={[listRowBackground(background)]}>
      <Picker
        label="ends"
        selection={onADay ? ON_A_DAY : match.label}
        onSelectionChange={pick}
        modifiers={[pickerStyle("menu")]}
      >
        {choices.map(({ label }) => (
          <Text key={label} modifiers={[tag(label)]}>
            {label}
          </Text>
        ))}
        <Text modifiers={[tag(ON_A_DAY)]}>on a day…</Text>
      </Picker>
      {onADay && end && (
        <DatePicker
          title="last day"
          selection={asDate(end, zone)}
          range={{ start: asDate(day, zone) }}
          onDateChange={(date) => onChange(localDateString(date, zone))}
          modifiers={[datePickerStyle("compact")]}
        />
      )}
    </Section>
  );
}

const styles = StyleSheet.create({ host: { position: "absolute", width: 1, height: 1 } });
