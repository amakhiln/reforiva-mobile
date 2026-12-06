import { ActivityIndicator, Pressable } from "react-native";
import { Text } from "./Text";
import { radius, useTheme } from "./theme";

type Props = { label: string; onPress(): void; busy?: boolean; disabled?: boolean; kind?: "primary" | "quiet" };

export function Button({ label, onPress, busy, disabled, kind = "primary" }: Props) {
  const { colors } = useTheme();
  const off = !!disabled || !!busy;
  const primary = kind === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: !!busy }}
      onPress={() => !off && onPress()}
      style={({ pressed }) => ({
        minHeight: 48,
        minWidth: 48,
        borderRadius: radius.md,
        paddingHorizontal: 20,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: primary ? colors.accent : colors.surface2,
        opacity: off ? 0.5 : pressed ? 0.85 : 1,
      })}
    >
      {busy ? (
        <ActivityIndicator color={primary ? colors.accentInk : colors.text} />
      ) : (
        <Text weight="600" style={{ color: primary ? colors.accentInk : colors.text }}>{label}</Text>
      )}
    </Pressable>
  );
}
