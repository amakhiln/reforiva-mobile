import * as Haptics from "expo-haptics";

// Small taps for the main moments. Never worth failing over, so any error is dropped.
export const tap = () => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
export const oops = () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
export const yes = () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
