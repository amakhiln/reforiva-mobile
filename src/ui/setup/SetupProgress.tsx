import { View } from "react-native";
import { routeStops, type Answers, type StepId } from "@/lib/intake";
import { COLORS } from "@/ui/splash/brand";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

/** One bar split into the five sections of setup; each fills as its questions are reached. */
export function SetupProgress({ step, answers, section, position, total }: { step: StepId; answers: Answers; section: string; position: number; total: number }) {
  const { scheme, colors } = useTheme();
  const c = COLORS[scheme];
  const stops = routeStops(step, answers);
  return (
    <View accessible accessibilityLabel={`${section}, question ${position} of ${total}`} style={{ gap: 8 }}>
      <View style={{ flexDirection: "row", gap: 4 }}>
        {stops.map((s) => (
          <View key={s.section} style={{ flex: Math.max(1, s.total), height: 6, borderRadius: 3, backgroundColor: colors.surface2, overflow: "hidden" }}>
            <View style={{ width: `${s.total ? (s.done / s.total) * 100 : 0}%`, height: 6, backgroundColor: c.from }} />
          </View>
        ))}
      </View>
      <Text tone="muted" size={12} weight="600">{`${section.toUpperCase()}  ·  ${position} OF ${total}`}</Text>
    </View>
  );
}
