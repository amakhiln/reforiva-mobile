import { Pressable, View } from "react-native";
import type { Option } from "@/lib/intake";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

type Props<T extends string | number> = { label: string; options: Option<T>[]; selected: T[]; onPick: (id: T) => void; columns?: number };

export function Choices<T extends string | number>({ label, options, selected, onPick, columns = 2 }: Props<T>) {
  const { colors } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((o) => {
        const on = selected.includes(o.id);
        return (
          <Pressable
            key={String(o.id)}
            onPress={() => onPick(o.id)}
            accessibilityRole="button"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: on }}
            style={{
              flexBasis: `${100 / columns - 2}%`,
              flexGrow: 1,
              minHeight: 48,
              borderRadius: 12,
              borderWidth: 2,
              borderColor: on ? colors.accent : "transparent",
              backgroundColor: on ? colors.accentSoft : colors.surface,
              paddingHorizontal: 12,
              paddingVertical: 8,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text weight="600" size={14} maxFontSizeMultiplier={1.4} style={{ textAlign: "center" }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
