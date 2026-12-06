import { TextInput, View, type TextInputProps } from "react-native";
import { Text } from "./Text";
import { radius, space, useTheme } from "./theme";

type Props = TextInputProps & { label: string; error?: string | null };

export function Field({ label, error, style, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: space.xs }}>
      <Text tone="muted" size={13} weight="500">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        {...rest}
        style={[{ minHeight: 48, borderRadius: radius.md, borderWidth: 1, borderColor: error ? colors.danger : colors.border, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: space.md, fontSize: 16 }, style]}
      />
      {error ? <Text tone="danger" size={13}>{error}</Text> : null}
    </View>
  );
}
