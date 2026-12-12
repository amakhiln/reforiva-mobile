import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useRef, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, withDelay, withSequence, withTiming } from "react-native-reanimated";
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { useReducedMotion } from "@/ui/setup/Rise";
import { palettes, useTheme } from "@/ui/theme";
import { COLORS } from "./brand";
import { DOT, LEG, LEG_LENGTH, STEM, STEM_LENGTH } from "./ReforviaMark";

export const MARK = 200; // points: the native splash image is drawn at this width, so the hand-over does not jump
export const BUILD_MS = 1700; // the transformation, from the first frame to the finished mark
export const REDUCED_MS = 600; // with Reduce Motion the finished mark just shows this long
export const FADE_MS = 350;
export const MAX_WAIT_MS = 8000; // never held longer than this, whatever is still loading
const K = MARK / 64;

try {
  SplashScreen.setOptions({ duration: 200, fade: true });
} catch {
  /* not available in this runtime */
}

const AnimatedPath = Animated.createAnimatedComponent(Path);
const out = Easing.out(Easing.cubic);
const inOut = Easing.inOut(Easing.cubic);


/**
 * The launch screen, built as a small transformation. The first frame is the native splash: a faint, flat R on the page colour.
 * Then a warm glow rises behind it, a tile blooms in orange, the R is traced over in bold, and its waypoint dot lights and
 * sends out a ring. Plain-feeling at the start, finished at the end. It waits until the app knows who is signed in, then
 * fades away. Reduce Motion: the finished mark appears at once, then a plain fade.
 */
export function LaunchSplash({ ready, onDone }: { ready: boolean; onDone: () => void }) {
  const { scheme } = useTheme();
  const reduced = useReducedMotion();
  const c = COLORS[scheme];
  const bg = palettes[scheme].bg;
  const [go, setGo] = useState(false); // the transformation has started
  const [built, setBuilt] = useState(false); // and finished
  const [forced, setForced] = useState(false);
  const handed = useRef(false);
  const done = useRef(onDone); // a changing callback must not restart the timers
  useEffect(() => {
    done.current = onDone;
  });

  const start = useCallback(() => {
    if (handed.current) return;
    handed.current = true;
    setGo(true);
    void SplashScreen.hideAsync().catch(() => {}); // the same picture is on screen under it, so this is invisible
  }, []);
  const onLayout = useCallback((_e: LayoutChangeEvent) => start(), [start]);

  useEffect(() => {
    const safety = setTimeout(start, 400); // if no layout is ever reported, still begin
    const longest = setTimeout(() => setForced(true), MAX_WAIT_MS);
    return () => (clearTimeout(safety), clearTimeout(longest));
  }, [start]);

  useEffect(() => {
    if (!go) return;
    const t = setTimeout(() => setBuilt(true), reduced ? REDUCED_MS : BUILD_MS);
    return () => clearTimeout(t);
  }, [go, reduced]);

  const leaving = built && (ready || forced);

  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => done.current(), FADE_MS);
    return () => clearTimeout(t);
  }, [leaving]);

  // every motion is a plain function of `go`; with Reduce Motion the end state is there from the start
  const on = go || reduced;
  const speed = reduced ? 0 : 1; // a plain number: worklets run on the UI thread and cannot call a function made here
  const glow = useAnimatedStyle(
    () => ({ opacity: withDelay(80 * speed, withTiming(on ? 0.5 : 0, { duration: 1100 * speed, easing: out })), transform: [{ scale: withDelay(80 * speed, withTiming(on ? 1 : 0.35, { duration: 1100 * speed, easing: out })) }] }),
    [on, reduced],
  );
  const tile = useAnimatedStyle(
    () => ({ opacity: withDelay(160 * speed, withTiming(on ? 1 : 0, { duration: 500 * speed, easing: out })), transform: [{ scale: withDelay(160 * speed, withTiming(on ? 1 : 0.86, { duration: 650 * speed, easing: out })) }] }),
    [on, reduced],
  );
  const stem = useAnimatedProps(() => ({ strokeDashoffset: withDelay(560 * speed, withTiming(on ? 0 : STEM_LENGTH, { duration: 560 * speed, easing: inOut })) }), [on, reduced]);
  const leg = useAnimatedProps(() => ({ strokeDashoffset: withDelay(1100 * speed, withTiming(on ? 0 : LEG_LENGTH, { duration: 200 * speed, easing: inOut })) }), [on, reduced]);
  const dot = useAnimatedStyle(
    () => ({ transform: [{ scale: withDelay(1250 * speed, withSequence(withTiming(on ? 1.5 : 0, { duration: 150 * speed, easing: out }), withTiming(on ? 1 : 0, { duration: 170 * speed }))) }] }),
    [on, reduced],
  );
  const ring = useAnimatedStyle(
    () => ({ opacity: withDelay(1250 * speed, withSequence(withTiming(on ? 0.55 : 0, { duration: 0 }), withTiming(0, { duration: 650 * speed }))), transform: [{ scale: withDelay(1250 * speed, withTiming(on ? 4.4 : 1, { duration: 650 * speed, easing: out })) }] }),
    [on, reduced],
  );
  const leave = useAnimatedStyle(
    () => ({ opacity: withTiming(leaving ? 0 : 1, { duration: FADE_MS, easing: out }), transform: [{ scale: withTiming(leaving && !reduced ? 1.06 : 1, { duration: FADE_MS }) }] }),
    [leaving, reduced],
  );

  const r = DOT.r * K;
  const dotBox = { position: "absolute" as const, left: DOT.x * K - r, top: DOT.y * K - r, width: r * 2, height: r * 2, borderRadius: r };
  const fill = { position: "absolute" as const, width: MARK, height: MARK };

  return (
    <Animated.View
      testID="launch-splash"
      onLayout={onLayout}
      pointerEvents={leaving ? "none" : "auto"}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0, alignItems: "center", justifyContent: "center", backgroundColor: bg }, leave]}
    >
      <View style={{ width: MARK, height: MARK }}>
        {/* the glow: a soft warm bloom behind the mark that rises with the transformation */}
        <Animated.View style={[{ position: "absolute", left: -80, top: -80, width: MARK + 160, height: MARK + 160 }, glow]}>
          <Svg width={MARK + 160} height={MARK + 160}>
            <Defs>
              <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor={c.glow} stopOpacity={0.9} />
                <Stop offset="0.55" stopColor={c.glow} stopOpacity={0.25} />
                <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={(MARK + 160) / 2} cy={(MARK + 160) / 2} r={(MARK + 160) / 2} fill="url(#glow)" />
          </Svg>
        </Animated.View>

        {/* before: exactly the native splash image, the R faint and flat */}
        <Svg style={fill} width={MARK} height={MARK} viewBox="0 0 64 64">
          <G stroke={c.before} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <Path d={STEM} />
            <Path d={LEG} />
          </G>
          <Circle cx={DOT.x} cy={DOT.y} r={DOT.r} fill={c.before} />
        </Svg>

        {/* after: the tile blooms with a gradient, then the R is traced onto it in bold */}
        <Animated.View style={[fill, tile]}>
          <Svg width={MARK} height={MARK} viewBox="0 0 64 64">
            <Defs>
              <LinearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={c.from} />
                <Stop offset="1" stopColor={c.to} />
              </LinearGradient>
            </Defs>
            <Rect width={64} height={64} rx={16} fill="url(#tile)" />
          </Svg>
        </Animated.View>
        <Svg style={fill} width={MARK} height={MARK} viewBox="0 0 64 64">
          <G stroke={c.ink} strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
            <AnimatedPath d={STEM} strokeDasharray={[STEM_LENGTH, STEM_LENGTH]} animatedProps={stem} />
            <AnimatedPath d={LEG} strokeDasharray={[LEG_LENGTH, LEG_LENGTH]} animatedProps={leg} />
          </G>
        </Svg>

        {/* the waypoint dot lights last and sends out a ring: the "via" */}
        <Animated.View style={[dotBox, { backgroundColor: c.ink }, dot]} />
        <Animated.View style={[dotBox, { borderWidth: 2, borderColor: c.ink }, ring]} />
      </View>
    </Animated.View>
  );
}
