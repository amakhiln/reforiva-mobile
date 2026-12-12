import { View } from "react-native";
import Svg, { Line } from "react-native-svg";
import { MONO_FONT, Tag } from "@/ui/Tag";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

const TICKS = 60;
const SIZE = 148; // the web's gauge is 208; this one is shorter so the session card shows without scrolling

/** How many of the 60 ticks are lit: the share of planned sessions done, never past the total. */
export const litTicks = (done: number, total: number) => (total > 0 ? Math.round((Math.min(done, total) / total) * TICKS) : 0);

/** Tick-mark gauge, as on the web: filled ticks show how far through the week's plan you are. Every fifth tick is longer. */
export function Dial({ done, total, label }: { done: number; total: number; label: string }) {
  const { colors } = useTheme();
  const lit = litTicks(done, total);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${done} of ${total} ${label}`} style={{ width: SIZE, height: SIZE, alignSelf: "center" }}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 200 200" style={{ transform: [{ rotate: "-90deg" }] }}>
        {Array.from({ length: TICKS }, (_, i) => {
          const a = (i / TICKS) * Math.PI * 2;
          const long = i % 5 === 0;
          const r1 = long ? 78 : 84;
          return (
            <Line
              key={i}
              x1={100 + Math.cos(a) * r1}
              y1={100 + Math.sin(a) * r1}
              x2={100 + Math.cos(a) * 94}
              y2={100 + Math.sin(a) * 94}
              strokeWidth={long ? 3 : 2}
              strokeLinecap="round"
              stroke={i < lit ? colors.accent : colors.border}
            />
          );
        })}
      </Svg>
      <View style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontFamily: MONO_FONT, fontSize: 40, fontWeight: "600", lineHeight: 42 }} maxFontSizeMultiplier={1.2}>
          {done}
          <Text tone="muted" style={{ fontFamily: MONO_FONT, fontSize: 40, fontWeight: "600" }}>{`/${total}`}</Text>
        </Text>
        <Tag size={10} style={{ marginTop: 4 }} maxFontSizeMultiplier={1.2}>{label}</Tag>
      </View>
    </View>
  );
}
