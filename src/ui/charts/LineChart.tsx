import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Svg, { G, Circle, Line, Path, Text as SvgText } from "react-native-svg";
import { formatCompact, nearestIndex, niceRange } from "@/lib/chartMath";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

export type LinePoint = { x: number; y: number; label: string; detail?: string };
type Props = { points: LinePoint[]; unit: string; ariaLabel: string };

const H = 200;
const M = { t: 14, r: 16, b: 28, l: 44 };

/** One series in the accent colour, thin marks, tap or drag to read a value. A screen reader steps through the points. */
export function LineChart({ points, unit, ariaLabel }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(320);
  const [active, setActive] = useState<number | null>(null);
  if (points.length === 0) return <Text tone="muted" style={{ textAlign: "center", paddingVertical: 32 }}>No data for this metric yet.</Text>;

  const plotW = width - M.l - M.r;
  const plotH = H - M.t - M.b;
  const ys = points.map((p) => p.y);
  const ticks = niceRange(Math.min(...ys), Math.max(...ys));
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];
  const x0 = points[0].x;
  const x1 = points[points.length - 1].x;
  const px = (x: number) => (points.length === 1 || x1 === x0 ? M.l + plotW / 2 : M.l + ((x - x0) / (x1 - x0)) * plotW);
  const py = (y: number) => M.t + plotH - ((y - yMin) / (yMax - yMin)) * plotH;
  const xs = points.map((p) => px(p.x));
  const path = points.map((p, i) => `${i ? "L" : "M"}${px(p.x).toFixed(1)},${py(p.y).toFixed(1)}`).join(" ");
  const pick = (locationX: number) => setActive(nearestIndex(xs, locationX));
  const step = (d: number) => setActive((cur) => Math.min(points.length - 1, Math.max(0, (cur ?? points.length - 1) + d)));
  const a = active != null ? points[active] : null;
  const labels = [0, points.length > 2 ? Math.floor((points.length - 1) / 2) : -1, points.length > 1 ? points.length - 1 : -1].filter((i, n, arr) => i >= 0 && arr.indexOf(i) === n);

  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(Math.max(240, Math.round(e.nativeEvent.layout.width)))} style={{ gap: 8 }}>
      <View
        accessible
        accessibilityLabel={ariaLabel}
        accessibilityRole="adjustable"
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? 1 : -1)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => pick(e.nativeEvent.locationX)}
        onResponderMove={(e) => pick(e.nativeEvent.locationX)}
        onResponderRelease={() => setActive(null)}
      >
        <Svg width={width} height={H}>
          {ticks.map((t) => (
            <G key={t}>
              <Line x1={M.l} x2={M.l + plotW} y1={py(t)} y2={py(t)} stroke={colors.border} strokeWidth={1} />
              <SvgText x={M.l - 8} y={py(t) + 4} textAnchor="end" fontSize={11} fill={colors.muted}>{formatCompact(Math.round(t * 10) / 10)}</SvgText>
            </G>
          ))}
          {labels.map((i) => (
            <SvgText key={i} x={xs[i]} y={H - 8} textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"} fontSize={11} fill={colors.muted}>{points[i].label}</SvgText>
          ))}
          {points.length > 1 && <Path d={path} stroke={colors.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />}
          {points.map((p, i) => (
            <Circle key={i} cx={xs[i]} cy={py(p.y)} r={active === i ? 5 : 3} fill={colors.accent} />
          ))}
        </Svg>
      </View>
      {a ? (
        <Text accessibilityLiveRegion="polite" size={14}>
          {`${a.label} · ${formatCompact(Math.round(a.y * 10) / 10)} ${unit}${a.detail ? ` · ${a.detail}` : ""}`}
        </Text>
      ) : (
        <Text tone="muted" size={12}>Touch the chart to read a value.</Text>
      )}
    </View>
  );
}
