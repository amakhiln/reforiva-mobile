import { useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Svg, { G, Line, Path, Text as SvgText } from "react-native-svg";
import { barPath, formatCompact, nearestIndex, niceTicks } from "@/lib/chartMath";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

export type Bar = { key: string; axisLabel: string; value: number; title: string; detail?: string };
type Props = { bars: Bar[]; unit: string; ariaLabel: string };

const H = 200;
const M = { t: 14, r: 12, b: 28, l: 44 };

export function BarChart({ bars, unit, ariaLabel }: Props) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(320);
  const [active, setActive] = useState<number | null>(null);
  if (bars.length === 0) return <Text tone="muted" style={{ textAlign: "center", paddingVertical: 32 }}>No data yet.</Text>;

  const plotW = width - M.l - M.r;
  const plotH = H - M.t - M.b;
  const ticks = niceTicks(Math.max(...bars.map((b) => b.value)));
  const top = ticks[ticks.length - 1] || 1;
  const slot = plotW / bars.length;
  const bw = Math.max(4, slot * 0.6);
  const centers = bars.map((_, i) => M.l + slot * i + slot / 2);
  const step = (d: number) => setActive((cur) => Math.min(bars.length - 1, Math.max(0, (cur ?? bars.length - 1) + d)));
  const a = active != null ? bars[active] : null;
  const every = Math.ceil(bars.length / 4);

  return (
    <View onLayout={(e: LayoutChangeEvent) => setWidth(Math.max(240, Math.round(e.nativeEvent.layout.width)))} style={{ gap: 8 }}>
      <View
        accessible
        accessibilityLabel={ariaLabel}
        accessibilityRole="adjustable"
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === "increment" ? 1 : -1)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={(e) => setActive(nearestIndex(centers, e.nativeEvent.locationX))}
        onResponderMove={(e) => setActive(nearestIndex(centers, e.nativeEvent.locationX))}
        onResponderRelease={() => setActive(null)}
      >
        <Svg width={width} height={H}>
          {ticks.map((t) => {
            const y = M.t + plotH - (t / top) * plotH;
            return (
              <G key={t}>
                <Line x1={M.l} x2={M.l + plotW} y1={y} y2={y} stroke={colors.border} strokeWidth={1} />
                <SvgText x={M.l - 8} y={y + 4} textAnchor="end" fontSize={11} fill={colors.muted}>{formatCompact(t)}</SvgText>
              </G>
            );
          })}
          {bars.map((b, i) => {
            const h = (b.value / top) * plotH;
            return <Path key={b.key} d={barPath(centers[i] - bw / 2, M.t + plotH - h, bw, h)} fill={colors.accent} opacity={active == null || active === i ? 1 : 0.45} />;
          })}
          {bars.map((b, i) =>
            i % every === 0 ? (
              <SvgText key={`l${b.key}`} x={centers[i]} y={H - 8} textAnchor="middle" fontSize={11} fill={colors.muted}>{b.axisLabel}</SvgText>
            ) : null,
          )}
        </Svg>
      </View>
      {a ? (
        <Text accessibilityLiveRegion="polite" size={14}>{`${a.title} · ${formatCompact(Math.round(a.value))} ${unit}${a.detail ? ` · ${a.detail}` : ""}`}</Text>
      ) : (
        <Text tone="muted" size={12}>Touch the chart to read a value.</Text>
      )}
    </View>
  );
}
