import { useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from "react-native-svg";
import { RATIO_TIP, lookOrder, tipsFor, type Answers, type Look } from "@/lib/intake";
import { Button } from "@/ui/Button";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";

// One simple figure drawn with different proportions: shoulder, chest, waist and hip widths, thigh and arm thickness.
type Muscle = "shoulders" | "chest" | "back" | "core" | "glutes" | "thighs";
type Shape = { sh: number; ch: number; wa: number; hi: number; th: number; arm: number; lit: Muscle[] };
const SHAPES: Record<Exclude<Look, "none">, Shape> = {
  vtaper: { sh: 62, ch: 45, wa: 22, hi: 28, th: 14, arm: 9, lit: ["shoulders", "back", "chest"] },
  hourglass: { sh: 43, ch: 33, wa: 19, hi: 50, th: 19, arm: 7, lit: ["shoulders", "back", "glutes"] },
  athletic: { sh: 48, ch: 36, wa: 26, hi: 34, th: 16, arm: 8, lit: ["shoulders", "core", "thighs"] },
  strong: { sh: 58, ch: 47, wa: 37, hi: 41, th: 21, arm: 12, lit: ["chest", "thighs", "glutes", "shoulders"] },
};

function Figure({ shape, id }: { shape: Shape; id: string }) {
  const { colors } = useTheme();
  const { sh, ch, wa, hi, th, arm, lit } = shape;
  const L = (w: number) => 50 - w / 2;
  const R = (w: number) => 50 + w / 2;
  const torso = `M${L(sh) + 5} 34Q50 29 ${R(sh) - 5} 34Q${R(sh)} 37 ${R(sh) - 2} 43L${R(ch)} 54C${R(ch) - 2} 66 ${R(wa)} 70 ${R(wa)} 79C${R(wa)} 87 ${R(hi)} 88 ${R(hi)} 99Q${R(hi) - 2} 108 50 108Q${L(hi) + 2} 108 ${L(hi)} 99C${L(hi)} 88 ${L(wa)} 87 ${L(wa)} 79C${L(wa)} 70 ${L(ch) + 2} 66 ${L(ch)} 54L${L(sh) + 2} 43Q${L(sh)} 37 ${L(sh) + 5} 34Z`;
  const leg = (s: number) => {
    const x = 50 + (s * hi) / 4;
    const foot = 50 + s * 12;
    return `M${x - th / 2} 98C${x - th / 2 - 1} 122 ${foot - 4} 138 ${foot - 3.5} 172L${foot + 3.5} 172C${foot + 4} 138 ${x + th / 2 + 1} 122 ${x + th / 2} 98Z`;
  };
  const sides = [-1, 1];
  const muscles: Record<Muscle, React.ReactNode> = {
    shoulders: sides.map((s) => <Path key={s} d={`M${50 + (s * sh) / 2 - 8} 39a8 10 0 1 0 16 0a8 10 0 1 0 -16 0`} />),
    chest: <Path d={`M${L(sh)} 40Q50 36 ${R(sh)} 40L${R(ch)} 52Q58 58 50 52Q42 58 ${L(ch)} 52Z`} />,
    back: sides.map((s) => <Path key={s} d={`M${50 + (s * sh) / 2} 42L${50 + s * (ch / 2 + 3)} 56L${50 + s * (wa / 2 + 2)} 76L${50 + s * (wa / 2 - 3)} 74L${50 + s * (ch / 2 - 6)} 52Z`} />),
    core: <Rect x={50 - wa / 4} y={58} width={wa / 2} height={34} rx={5} />,
    glutes: sides.map((s) => <Path key={s} d={`M${50 + (s * hi) / 2.6 - hi / 4.2} 98a${hi / 4.2} 12 0 1 0 ${hi / 2.1} 0a${hi / 4.2} 12 0 1 0 -${hi / 2.1} 0`} />),
    thighs: sides.map((s) => <Rect key={s} x={50 + (s * hi) / 4 - th / 2 - 2} y={106} width={th + 4} height={30} rx={8} />),
  };
  return (
    <Svg width={72} height={128} viewBox="0 0 100 176" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Defs>
        <ClipPath id={id}>
          <Path d={torso} />
          <Path d={leg(-1)} />
          <Path d={leg(1)} />
        </ClipPath>
      </Defs>
      <G fill={colors.border}>
        {sides.map((s) => (
          <Path key={s} d={`M${50 + s * (sh / 2 - 2)} 41Q${50 + s * (sh / 2 + 7)} 66 ${50 + s * (Math.max(sh, hi) / 2 + 7)} 100`} fill="none" strokeWidth={arm} strokeLinecap="round" stroke={colors.border} />
        ))}
        <Path d={leg(-1)} />
        <Path d={leg(1)} />
        <Rect x={45} y={24} width={10} height={12} rx={3} />
        <Circle cx={50} cy={16} r={11} />
        <Path d={torso} />
      </G>
      <G clipPath={`url(#${id})`} fill={colors.accent}>
        {lit.map((m) => (
          <G key={m}>{muscles[m]}</G>
        ))}
      </G>
    </Svg>
  );
}

/** The looks as pictures, with the fixed tips for the one chosen. Sex only changes which comes first. */
export function LookPicker({ answers, onPick }: { answers: Answers; onPick: (look: Look) => void }) {
  const { colors } = useTheme();
  const [ratio, setRatio] = useState(false);
  const tips = tipsFor(answers);
  const tip = (text: string, basis: string) => (
    <View key={text} style={{ backgroundColor: colors.accentSoft, borderRadius: radius.md, padding: 12, gap: 4 }}>
      <Text size={14}>{text}</Text>
      <Text tone="muted" size={12}>{basis}</Text>
    </View>
  );
  return (
    <View style={{ gap: 12 }}>
      <View accessibilityRole="radiogroup" accessibilityLabel="Look" style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {lookOrder(answers.sex).map((look) => {
          const on = answers.look === look.id;
          return (
            <Pressable
              key={look.id}
              accessibilityRole="button"
              accessibilityLabel={look.label}
              accessibilityState={{ selected: on }}
              onPress={() => {
                setRatio(false);
                onPick(look.id);
              }}
              style={{ flexBasis: look.id === "none" ? "100%" : "48%", flexGrow: 1, alignItems: "center", gap: 2, borderRadius: 16, borderWidth: 2, borderColor: on ? colors.accent : "transparent", backgroundColor: on ? colors.accentSoft : colors.surface, padding: 10 }}
            >
              {look.id !== "none" && <Figure shape={SHAPES[look.id]} id={`clip-${look.id}`} />}
              <Text weight="600" size={14}>{look.label}</Text>
              {look.attention ? <Text tone="muted" size={12} style={{ textAlign: "center" }}>{look.attention}</Text> : null}
            </Pressable>
          );
        })}
      </View>
      {tips.map((t) => tip(t.text, t.basis))}
      {tips.length > 0 && answers.look === "vtaper" && (ratio ? tip(RATIO_TIP.text, RATIO_TIP.basis) : <Button kind="quiet" label="Is there a target ratio?" onPress={() => setRatio(true)} />)}
    </View>
  );
}
