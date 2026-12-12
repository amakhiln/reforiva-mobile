import { Pressable } from "react-native";
import { Text } from "@/ui/Text";

type Props = { label: string; onPress(): void; disabled?: boolean; busy?: boolean; tone?: "muted" | "accent"; align?: "left" | "center" | "right" };

/** A quiet text-only action: small, never competing with the main button. The touch area is still 44 pt. */
export function TextLink({ label, onPress, disabled, busy, tone = "muted", align = "center" }: Props) {
  const off = !!disabled || !!busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy: !!busy }}
      onPress={() => !off && onPress()}
      hitSlop={{ top: 8, bottom: 8, left: 12, right: 12 }}
      style={{ minHeight: 44, justifyContent: "center", alignSelf: align === "right" ? "flex-end" : align === "left" ? "flex-start" : "center", opacity: off ? 0.5 : 1 }}
    >
      <Text tone={tone} size={14} weight="500">{label}</Text>
    </Pressable>
  );
}
