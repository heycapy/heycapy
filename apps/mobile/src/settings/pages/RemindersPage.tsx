import { Linking, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { TextButton } from "@/components/TextButton";
import { reminderChoices } from "@/item-form/reminder-choices";
import { REMINDERS_BLOCKED, REMINDERS_FAILED } from "@/reminders/constants";
import { useReminders } from "@/reminders/RemindersProvider";
import { SPACE } from "@/theme/constants";
import { ChannelRows } from "../ChannelRows";
import { REPEAT_NAMES, USUAL_REMINDERS } from "../constants";
import { remindersText } from "../default-reminders";
import { MenuRow } from "../MenuRow";
import { namedChoices } from "../named-choices";
import { QuietHoursRows } from "../QuietHoursRows";
import { Rows } from "../Rows";
import { SwitchRow } from "../SwitchRow";
import { useReminderSettings } from "../useReminderSettings";

export function RemindersPage() {
  const { choice, allowed, failed, turnOn, turnOff } = useReminders();
  const { settings, change } = useReminderSettings();
  const {
    defaultReminders: reminders,
    repeat,
    notifyWhenOverdue,
    medium,
    workingChannels,
  } = settings ?? {};
  const on = choice === "on";
  return (
    <>
      <Rows>
        <SwitchRow
          label="on this phone"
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
      {settings && (
        <QuietHoursRows
          value={settings.quietHours}
          onChange={(quietHours) => change({ quietHours })}
        />
      )}
      {reminders && (
        <View style={styles.usual}>
          <Rows>
            <MenuRow
              label="remind me"
              value={remindersText(reminders)}
              choices={reminderChoices({
                reminders,
                allDay: false,
                onChange: (next) => change({ defaultReminders: next }),
              })}
            />
            {repeat && (
              <MenuRow
                label="keep reminding"
                value={REPEAT_NAMES[repeat]}
                choices={namedChoices(REPEAT_NAMES, repeat, (next) => change({ repeat: next }))}
              />
            )}
            {notifyWhenOverdue !== undefined && (
              <SwitchRow
                label="tell when overdue"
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
      {workingChannels && medium !== undefined && (
        <ChannelRows
          picked={medium}
          working={workingChannels}
          onChange={(next) => change({ medium: next })}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  usual: { gap: 4 },
  problem: { alignItems: "flex-start", gap: SPACE.small },
});
