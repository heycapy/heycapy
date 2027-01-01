import { useState } from "react";
import { ALL_DAY_REMINDER_CLOCK } from "@heycapy/core/reminders/constants";
import { Linking, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { remindersText } from "@heycapy/core/reminders/early";
import { reminderChoices } from "@/item-form/reminder-choices";
import { REMINDERS_BLOCKED, REMINDERS_FAILED } from "@/reminders/constants";
import { useReminders } from "@/reminders/RemindersProvider";
import { UrgentNote } from "@/reminders/UrgentNote";
import { SPACE } from "@/theme/constants";
import {
  ALL_DAY_AT,
  ALL_DAY_NOTE,
  CHANNELS_PAGE,
  REPEAT_NAMES,
  USUAL_REMINDERS,
} from "../constants";
import { MenuRow } from "../MenuRow";
import { namedChoices } from "../named-choices";
import { OpenRow } from "../OpenRow";
import { QuietHoursRows } from "../QuietHoursRows";
import { Rows } from "../Rows";
import type { PageProps } from "../Settings";
import { SwitchRow } from "../SwitchRow";
import { TimeRow } from "../TimeRow";
import { useReminderSettings } from "../useReminderSettings";

export function RemindersPage({ onPage }: PageProps) {
  const { choice, allowed, failed, turnOn, turnOff } = useReminders();
  const { settings, change } = useReminderSettings();
  const { defaultReminders: reminders, notifyAt, repeat, notifyWhenOverdue } = settings ?? {};
  const [pickingTime, setPickingTime] = useState(false);
  const on = choice === "on";
  return (
    <>
      <Rows>
        <SwitchRow
          label="reminders on this phone"
          on={on}
          onChange={(next) => (next ? void turnOn() : turnOff())}
        />
      </Rows>
      {on && allowed === false && (
        <View style={styles.problem}>
          <Text accessibilityRole="alert" size="small" color="destructive">
            {REMINDERS_BLOCKED}
          </Text>
          <TextButton
            label="open the phone's settings"
            onPress={() => void Linking.openSettings()}
          />
        </View>
      )}
      {failed && (
        <Text accessibilityRole="alert" size="small" color="destructive" style={styles.problem}>
          {REMINDERS_FAILED}
        </Text>
      )}
      <UrgentNote />
      {settings && (
        <QuietHoursRows
          value={settings.quietHours}
          onChange={(quietHours) => change({ quietHours })}
        />
      )}
      {notifyAt !== undefined && (
        <View style={styles.usual}>
          <Rows>
            <TimeRow
              label={ALL_DAY_AT}
              value={notifyAt || ALL_DAY_REMINDER_CLOCK}
              open={pickingTime}
              onOpen={setPickingTime}
              onChange={(next) => change({ notifyAt: next })}
            />
          </Rows>
          <Text size="small" color="mutedForeground">
            {ALL_DAY_NOTE}
          </Text>
        </View>
      )}
      {reminders && (
        <View style={styles.usual}>
          <Rows>
            <MenuRow
              label="early reminder"
              value={remindersText(reminders)}
              choices={reminderChoices({
                reminders,
                onChange: (next) => change({ defaultReminders: next }),
              })}
            />
            {repeat && (
              <MenuRow
                label="repeat until it's done"
                value={REPEAT_NAMES[repeat]}
                choices={namedChoices(REPEAT_NAMES, repeat, (next) => change({ repeat: next }))}
              />
            )}
            {notifyWhenOverdue !== undefined && (
              <SwitchRow
                label="tell me when it's overdue"
                on={notifyWhenOverdue}
                onChange={(next) => change({ notifyWhenOverdue: next })}
              />
            )}
          </Rows>
          <Text size="small" color="mutedForeground">
            {USUAL_REMINDERS}
          </Text>
        </View>
      )}
      <OpenRow label={CHANNELS_PAGE} onPress={() => onPage(CHANNELS_PAGE)} />
    </>
  );
}

const styles = StyleSheet.create({
  usual: { gap: 4 },
  problem: { alignItems: "flex-start", gap: SPACE.small },
});
