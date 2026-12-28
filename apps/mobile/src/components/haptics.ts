import { impactAsync, ImpactFeedbackStyle } from "expo-haptics";

// Only a nicety: some phones can't, or have it turned off
export const tapFeedback = () => void impactAsync(ImpactFeedbackStyle.Light).catch(() => undefined);
