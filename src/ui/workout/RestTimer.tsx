import { useEffect, useRef, useState } from "react";
import { Pressable, Vibration, View } from "react-native";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

type Props = { endsAt: number; total: number; onAdjust: (deltaSeconds: number) => void; onDismiss: () => void };

export function RestTimer({ endsAt, total, onAdjust, onDismiss }: Props) {
  const { colors } = useTheme();
  const [now, setNow] = useState(() => Date.now());
  const fired = useRef(false);

  useEffect(() => {
    fired.current = false;
  }, [endsAt]);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  const remainingMs = Math.max(0, endsAt - now);
  const finished = remainingMs === 0;
  useEffect(() => {
    if (!finished || fired.current) return;
    fired.current = true;
    Vibration.vibrate([0, 220, 120, 220]);
    const t = setTimeout(onDismiss, 3500);
    return () => clearTimeout(t);
  }, [finished, onDismiss]);

  const remaining = Math.ceil(remainingMs / 1000);
  const pct = Math.min(100, Math.max(0, ((total * 1000 - remainingMs) / (total * 1000)) * 100));
  const mm = Math.floor(remaining / 60);
  const ss = String(remaining % 60).padStart(2, "0");
  const chip = { minHeight: 44, minWidth: 48, borderRadius: 10, paddingHorizontal: 10, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: colors.surface2 };

  return (
    <View style={{ borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
      <View style={{ height: 4, backgroundColor: colors.surface2 }}>
        <View style={{ height: 4, width: `${pct}%`, backgroundColor: colors.accent }} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 12 }}>
        <View
          accessible
          accessibilityRole="timer"
          accessibilityLabel={finished ? "Rest over" : `Rest, ${mm} minutes ${remaining % 60} seconds left`}
          style={{ flex: 1 }}
        >
          <Text tone="muted" size={12} weight="600">{finished ? "REST OVER" : "REST"}</Text>
          <Text size={30} weight="600" tone={finished ? "accent" : "text"}>{finished ? "Go!" : `${mm}:${ss}`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Subtract 15 seconds" onPress={() => onAdjust(-15)} style={chip}>
          <Text size={14} weight="500">−15s</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Add 15 seconds" onPress={() => onAdjust(15)} style={chip}>
          <Text size={14} weight="500">+15s</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Skip rest" onPress={onDismiss} style={[chip, { backgroundColor: colors.accent }]}>
          <Text size={14} weight="600" style={{ color: colors.accentInk }}>Skip</Text>
        </Pressable>
      </View>
    </View>
  );
}
