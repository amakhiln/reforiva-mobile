import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { useTheme } from "@/ui/theme";
import { COLORS } from "./brand";
import { DOT, LEG, STEM } from "./ReforviaMark";

/** The finished Reforvia mark, as the launch splash ends: a tile with a gradient, the bold R and its waypoint dot. */
export function FinishedMark({ size, id = "fm" }: { size: number; id?: string }) {
  const { scheme } = useTheme();
  const c = COLORS[scheme];
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={c.from} />
          <Stop offset="1" stopColor={c.to} />
        </LinearGradient>
      </Defs>
      <Rect width={64} height={64} rx={16} fill={`url(#${id})`} />
      <G stroke={c.ink} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <Path d={STEM} />
        <Path d={LEG} />
      </G>
      <Circle cx={DOT.x} cy={DOT.y} r={DOT.r} fill={c.ink} />
    </Svg>
  );
}
