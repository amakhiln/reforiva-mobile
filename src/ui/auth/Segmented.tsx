import { useState } from "react";
import { Pressable, View, type LayoutChangeEvent } from "react-native";
import Animated, { Easing, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "@/ui/setup/Rise";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

const OUT = Easing.out(Easing.cubic);

type Props<T extends string> = { options: { id: T; label: string }[]; value: T; onChange: (id: T) => void };

/** Two or three tabs with a pill that slides under the chosen one. */
export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.id === value));
  const each = width / options.length;
  const speed = reduced ? 0 : 1;
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: withTiming(index * each, { duration: 220 * speed, easing: OUT }) }] }), [index, each, reduced]);
  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width - 8)}
      style={{ flexDirection: "row", padding: 4, borderRadius: 16, backgroundColor: colors.surface2 }}
    >
      <Animated.View style={[{ position: "absolute", top: 4, left: 4, width: each, bottom: 4, borderRadius: 12, backgroundColor: colors.surface }, pill]} />
      {options.map((o) => (
        <Pressable key={o.id} accessibilityRole="tab" accessibilityLabel={o.label} accessibilityState={{ selected: o.id === value }} onPress={() => onChange(o.id)} style={{ flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
          <Text weight="600" size={15} tone={o.id === value ? "text" : "muted"}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}
