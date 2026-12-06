import { Text as RNText, type TextProps } from "react-native";
import { useTheme } from "./theme";

type Props = TextProps & { tone?: "text" | "muted" | "danger" | "accent"; size?: number; weight?: "400" | "500" | "600" | "700" };

export function Text({ tone = "text", size = 16, weight = "400", style, ...rest }: Props) {
  const { colors } = useTheme();
  return <RNText {...rest} style={[{ color: colors[tone], fontSize: size, fontWeight: weight, fontVariant: ["tabular-nums"] }, style]} />;
}
