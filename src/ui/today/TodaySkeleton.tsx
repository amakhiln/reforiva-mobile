import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "@/ui/setup/Rise";
import { radius, useTheme } from "@/ui/theme";

const PULSE = Easing.inOut(Easing.quad);

/** Grey shapes where the week will be, gently pulsing, so the screen has its shape before the data arrives. */
export function TodaySkeleton() {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const pulse = useAnimatedStyle(
    () => ({ opacity: reduced ? 0.7 : withRepeat(withSequence(withTiming(1, { duration: 800, easing: PULSE }), withTiming(0.55, { duration: 800, easing: PULSE })), -1) }),
    [reduced],
  );
  const block = (h: number, r = radius.lg) => ({ height: h, borderRadius: r, backgroundColor: colors.surface2 });
  return (
    <Animated.View accessible accessibilityLabel="Loading your week" style={[{ gap: 16 }, pulse]}>
      <View style={block(120, 24)} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        {Array.from({ length: 7 }, (_, i) => (
          <View key={i} style={[block(48, 24), { flex: 1 }]} />
        ))}
      </View>
      <View style={block(170, 28)} />
    </Animated.View>
  );
}
