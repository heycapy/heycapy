import { useState } from "react";
import { StyleSheet } from "react-native";
import {
  BottomSheet,
  Button,
  DatePicker,
  Form,
  Group,
  Host,
  HStack,
  Image as Symbol,
  NavigationStack,
  Picker,
  Section,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  background,
  buttonBorderShape,
  buttonStyle,
  controlSize,
  datePickerStyle,
  foregroundStyle,
  labelsHidden,
  listRowBackground,
  navigationBarTitleDisplayMode,
  navigationTitle,
  padding,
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
import { SPACE } from "@/theme/constants";
import { useTheme } from "@/theme/ThemeProvider";
import { FIRST_END_DAYS } from "./constants";
import { CustomRepeatPage } from "./CustomRepeatPage";
import { endChoices, isChoice, repeatChoices } from "@heycapy/core/items/repeat-choices";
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
const ON_A_DAY = "on a day";
const PILL = [buttonBorderShape("capsule"), controlSize("large")];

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
  // Kept here until "done", so going back or pulling the drawer down changes nothing
  const [draft, setDraft] = useState(value);
  // While its page is open: what "back" returns to
  const [beforeCustom, setBeforeCustom] = useState<{ value: RecurringConfig | null } | null>(null);
  const choices = repeatChoices(day, draft);
  // An end is set on its own here, so it doesn't make a repeat custom
  const endless = draft && { ...draft, endDate: null };
  const chosen = endless && choices.findIndex((choice) => isChoice(choice, endless, day));
  const selected = chosen === null ? NEVER : chosen < 0 ? CUSTOM : chosen;
  const row = [listRowBackground(colors.muted)];
  const page = [
    scrollContentBackground("hidden"),
    background(colors.card),
    navigationBarTitleDisplayMode("inline"),
  ];
  const end = draft && (
    <EndSection
      end={draft.endDate}
      day={day}
      background={colors.muted}
      onChange={(endDate) => setDraft({ ...draft, endDate })}
    />
  );

  function pick(index: number) {
    const config = choices[index]?.config;
    setDraft(config ? { ...config, endDate: draft?.endDate ?? null } : null);
  }

  function openCustom() {
    setBeforeCustom({ value: draft });
    if (!draft) setDraft(CUSTOM_REPEAT);
  }

  function back() {
    if (!beforeCustom) return onClose();
    setDraft(beforeCustom.value);
    setBeforeCustom(null);
  }

  function done() {
    if (draft !== value) onChange(draft);
    onClose();
  }

  return (
    <VStack spacing={0} modifiers={[tint(colors.primary), background(colors.card)]}>
      <NavigationStack>
        {beforeCustom ? (
          <CustomRepeatPage
            value={draft ?? CUSTOM_REPEAT}
            day={day}
            rowModifiers={row}
            modifiers={[...page, navigationTitle("custom")]}
            onChange={setDraft}
          >
            {end}
          </CustomRepeatPage>
        ) : (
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
              <Button onPress={openCustom}>
                <HStack>
                  <Text modifiers={[foregroundStyle(colors.foreground)]}>custom</Text>
                  <Spacer />
                  <Text modifiers={[foregroundStyle(colors.mutedForeground)]}>
                    {endless && selected === CUSTOM ? describeRepeat(endless) : ""}
                  </Text>
                  <Symbol systemName="chevron.right" size={13} color={colors.mutedForeground} />
                </HStack>
              </Button>
            </Section>
            {end}
          </Form>
        )}
      </NavigationStack>
      <HStack modifiers={[padding({ horizontal: SPACE.medium, vertical: SPACE.small })]}>
        <Button onPress={back} modifiers={[buttonStyle("bordered"), ...PILL]}>
          <Text modifiers={[foregroundStyle(colors.foreground)]}>back</Text>
        </Button>
        <Spacer />
        <Button onPress={done} modifiers={[buttonStyle("borderedProminent"), ...PILL]}>
          <Text modifiers={[foregroundStyle(colors.primaryForeground)]}>done</Text>
        </Button>
      </HStack>
    </VStack>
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
