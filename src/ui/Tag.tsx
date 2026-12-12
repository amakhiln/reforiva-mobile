import { Platform, Text as RNText, type TextProps } from "react-native";
import { useTheme } from "./theme";

const MONO = Platform.select({ ios: "Menlo", default: "monospace" });

/** The web app's `.tag`: small monospaced uppercase with wide letter spacing, used for labels, counts and badges. */
export function Tag({ tone = "muted", size = 11, style, ...rest }: TextProps & { tone?: "text" | "muted" | "danger" | "accent"; size?: number }) {
  const { colors } = useTheme();
  return <RNText {...rest} style={[{ color: colors[tone], fontFamily: MONO, fontSize: size, fontWeight: "600", letterSpacing: size * 0.12, textTransform: "uppercase" }, style]} />;
}

export const MONO_FONT = MONO;
