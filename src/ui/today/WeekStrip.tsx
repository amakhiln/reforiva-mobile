import { View } from "react-native";
import { COLORS } from "@/ui/splash/brand";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import type { StripDay } from "./weekDays";

/** Seven days, each a small chip: a tick for done, a ring for today, a dot for planned, a dash for rest. */
export function WeekStrip({ days }: { days: StripDay[] }) {
  const { scheme, colors } = useTheme();
  const c = COLORS[scheme];
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
      {days.map((d) => {
        const done = d.status === "done";
        const today = d.status === "today";
        return (
          <View key={d.day} accessible accessibilityLabel={d.spoken} style={{ alignItems: "center", gap: 8, flex: 1 }}>
            <Text tone="muted" size={12} weight="600" maxFontSizeMultiplier={1.3}>{d.label}</Text>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: done ? c.from : "transparent",
                borderWidth: today ? 2 : d.status === "planned" || d.status === "missed" || d.status === "skipped" ? 1 : 0,
                borderColor: today ? c.from : colors.border,
              }}
            >
              {done ? (
                <Text weight="700" size={15} style={{ color: c.ink }}>✓</Text>
              ) : d.status === "rest" ? (
                <Text tone="muted" size={14}>–</Text>
              ) : d.status === "missed" || d.status === "skipped" ? (
                <Text tone="muted" size={13}>{d.status === "skipped" ? "↷" : "·"}</Text>
              ) : (
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: today ? c.from : colors.muted }} />
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}
