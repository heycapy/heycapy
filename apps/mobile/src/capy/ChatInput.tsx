import { Pressable, StyleSheet, TextInput, View } from "react-native";
import { CHAT_MESSAGE_MAX_LENGTH } from "@heycapy/core/capy/chat";
import { Icon } from "@/components/Icon";
import { useLookParts } from "@/looks/LookProvider";
import { CONTROL_HEIGHT, FONT_SIZE, SPACE } from "@/theme/constants";
import { themedStyles } from "@/theme/themed-styles";
import { useColors } from "@/theme/ThemeProvider";

type ChatInputProps = {
  value: string;
  waiting: boolean;
  disabled: boolean;
  onChange: (text: string) => void;
  onFocus: () => void;
  onSend: () => void;
  onStop: () => void;
};

export function ChatInput({
  value,
  waiting,
  disabled,
  onChange,
  onFocus,
  onSend,
  onStop,
}: ChatInputProps) {
  const colors = useColors();
  const styles = useStyles();
  const { font, barRadius } = useLookParts();
  const off = disabled || (!waiting && value.trim() === "");
  return (
    <View style={[styles.box, { borderRadius: barRadius }]}>
      <TextInput
        accessibilityLabel="message"
        value={value}
        onChangeText={onChange}
        onFocus={onFocus}
        placeholder="ask capy"
        placeholderTextColor={colors.mutedForeground}
        selectionColor={colors.primary}
        maxLength={CHAT_MESSAGE_MAX_LENGTH}
        editable={!disabled}
        multiline
        returnKeyType="send"
        submitBehavior="submit"
        onSubmitEditing={waiting ? undefined : onSend}
        style={[styles.input, font.regular]}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={waiting ? "stop" : "send"}
        accessibilityState={{ disabled: off }}
        disabled={off}
        onPress={waiting ? onStop : onSend}
        style={({ pressed }) => [
          styles.send,
          { borderRadius: barRadius },
          pressed && styles.pressed,
          off && styles.off,
        ]}
      >
        <Icon name={waiting ? "stop" : "arrow-up"} color="primaryForeground" />
      </Pressable>
    </View>
  );
}

const useStyles = themedStyles((colors) =>
  StyleSheet.create({
    box: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: SPACE.small,
      padding: 4,
      paddingLeft: SPACE.medium,
      backgroundColor: colors.muted,
    },
    input: {
      flex: 1,
      minHeight: CONTROL_HEIGHT,
      maxHeight: 120,
      padding: 0,
      paddingTop: 13,
      paddingBottom: 13,
      color: colors.foreground,
      fontSize: FONT_SIZE.body,
    },
    send: {
      width: CONTROL_HEIGHT,
      height: CONTROL_HEIGHT,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
    },
    pressed: { opacity: 0.75 },
    off: { opacity: 0.4 },
  })
);
