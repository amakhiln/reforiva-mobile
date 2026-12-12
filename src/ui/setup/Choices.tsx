import { Pressable, View } from "react-native";
import type { Option } from "@/lib/intake";
import { tap } from "@/ui/auth/feel";
import { COLORS } from "@/ui/splash/brand";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

type Props<T extends string | number> = { label: string; options: Option<T>[]; selected: T[]; onPick: (id: T) => void; columns?: number };

/** Big choice cards: the chosen one gets an accent border, a soft fill and a tick, and every tap gives a light haptic. */
export function Choices<T extends string | number>({ label, options, selected, onPick, columns = 2 }: Props<T>) {
  const { scheme, colors } = useTheme();
  const c = COLORS[scheme];
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
      {options.map((o) => {
        const on = selected.includes(o.id);
        return (
          <Pressable
            key={String(o.id)}
            onPress={() => (tap(), onPick(o.id))}
            accessibilityRole="button"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            style={({ pressed }) => ({
              flexBasis: `${100 / columns - 3}%`,
              flexGrow: 1,
              minHeight: 56,
              borderRadius: 16,
              borderWidth: 2,
              borderColor: on ? c.from : "transparent",
              backgroundColor: on ? colors.accentSoft : colors.surface,
              paddingHorizontal: 12,
              paddingVertical: 10,
              alignItems: "center",
              justifyContent: "center",
              transform: [{ scale: pressed ? 0.97 : 1 }],
            })}
          >
            <Text weight="600" size={15} maxFontSizeMultiplier={1.4} style={{ textAlign: "center" }}>{o.label}</Text>
            {on && (
              <View style={{ position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: c.from }}>
                <Text weight="700" size={12} style={{ color: c.ink }}>✓</Text>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
