import { ActivityIndicator, Pressable, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { COLORS } from "@/ui/splash/brand";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

type Props = { label: string; onPress(): void; busy?: boolean; disabled?: boolean };

/** The main action: the brand gradient, a clear pressed state and a spinner. A busy or disabled button ignores presses. */
export function GradientButton({ label, onPress, busy, disabled }: Props) {
  const { scheme } = useTheme();
  const c = COLORS[scheme];
  const off = !!disabled || !!busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: !!busy }}
      onPress={() => !off && onPress()}
      style={({ pressed }) => ({ height: 54, borderRadius: 16, overflow: "hidden", opacity: disabled && !busy ? 0.45 : 1, transform: [{ scale: pressed && !off ? 0.98 : 1 }] })}
    >
      <Svg width="100%" height="100%" style={{ position: "absolute" }} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="btn" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={c.from} />
            <Stop offset="1" stopColor={c.to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#btn)" />
      </Svg>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        {busy ? <ActivityIndicator color={c.ink} /> : <Text weight="600" size={17} style={{ color: c.ink }}>{label}</Text>}
      </View>
    </Pressable>
  );
}
