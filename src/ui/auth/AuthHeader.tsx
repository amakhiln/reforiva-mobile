import { useEffect, useState } from "react";
import { Keyboard, View } from "react-native";
import Animated, { Easing, LinearTransition, useAnimatedStyle, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { useReducedMotion } from "@/ui/setup/Rise";
import { COLORS } from "@/ui/splash/brand";
import { FinishedMark } from "@/ui/splash/FinishedMark";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

const BREATHE = Easing.inOut(Easing.quad);

const GLOW = 380;
const BIG = 120;
const SMALL = 64;

/** The brand header: the finished mark on the same warm glow the splash ends with, then the tagline. It shrinks while the keyboard is up. */
export function AuthHeader({ subline }: { subline: string }) {
  const { scheme } = useTheme();
  const reduced = useReducedMotion();
  const c = COLORS[scheme];
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const a = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const b = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => (a.remove(), b.remove());
  }, []);
  const speed = reduced ? 0 : 1; // plain numbers only: animation code runs on the UI thread
  const breathe = useAnimatedStyle(
    () => ({ opacity: reduced ? 0.5 : withRepeat(withSequence(withTiming(0.62, { duration: 2400, easing: BREATHE }), withTiming(0.4, { duration: 2400, easing: BREATHE })), -1) }),
    [reduced],
  );
  const shrink = useAnimatedStyle(() => ({ transform: [{ scale: withTiming(typing ? SMALL / BIG : 1, { duration: 220 * speed }) }] }), [typing, reduced]);
  return (
    <View style={{ alignItems: "center", paddingTop: typing ? 4 : 28, gap: 18 }}>
      <Animated.View layout={reduced ? undefined : LinearTransition.duration(220)} style={{ width: typing ? SMALL : BIG, height: typing ? SMALL : BIG, alignItems: "center", justifyContent: "center" }}>
        <Animated.View pointerEvents="none" style={[{ position: "absolute", width: GLOW, height: GLOW }, breathe]}>
          <Svg width={GLOW} height={GLOW}>
            <Defs>
              <RadialGradient id="auth-glow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.glow} stopOpacity={0.55} />
                <Stop offset="0.6" stopColor={c.glow} stopOpacity={0.14} />
                <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={GLOW / 2} cy={GLOW / 2} r={GLOW / 2} fill="url(#auth-glow)" />
          </Svg>
        </Animated.View>
        <Animated.View style={shrink}>
          <FinishedMark size={BIG} id="auth-mark" />
        </Animated.View>
      </Animated.View>
      <View style={{ alignItems: "center", gap: 4 }}>
        <Text size={30} weight="700" accessibilityRole="header" style={{ textAlign: "center" }}>Transform yourself.</Text>
        {!typing && <Text tone="muted" style={{ textAlign: "center" }}>{subline}</Text>}
      </View>
    </View>
  );
}
