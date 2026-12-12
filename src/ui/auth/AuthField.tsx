import { forwardRef, useState, type ComponentRef } from "react";
import { Pressable, TextInput, View, type TextInputProps } from "react-native";
import Animated, { Easing, useAnimatedStyle, withTiming } from "react-native-reanimated";
import { useReducedMotion } from "@/ui/setup/Rise";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

const OUT = Easing.out(Easing.cubic);

type Props = TextInputProps & { label: string; error?: string | null; reveal?: boolean };

/** A roomy field whose label floats up when the field is focused or filled. `reveal` adds a show/hide eye for passwords. */
export const AuthField = forwardRef<ComponentRef<typeof TextInput>, Props>(function AuthField({ label, error, reveal, value, onFocus, onBlur, secureTextEntry, ...rest }, ref) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const lifted = focused || Boolean(value);
  const speed = reduced ? 0 : 1; // plain numbers only: animation code runs on the UI thread
  const floating = useAnimatedStyle(
    () => ({
      transform: [{ translateY: withTiming(lifted ? -12 : 0, { duration: 160 * speed, easing: OUT }) }, { scale: withTiming(lifted ? 0.78 : 1, { duration: 160 * speed }) }],
    }),
    [lifted, reduced],
  );
  const border = error ? colors.danger : focused ? colors.accent : colors.border;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ minHeight: 58, borderRadius: 16, borderWidth: focused || error ? 2 : 1, borderColor: border, backgroundColor: colors.surface, justifyContent: "center", paddingHorizontal: 16 }}>
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 16, transformOrigin: "left center" }, floating]}>
          <Text tone="muted" size={16}>{label}</Text>
        </Animated.View>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <TextInput
            ref={ref}
            accessibilityLabel={label}
            value={value}
            secureTextEntry={reveal ? !shown : secureTextEntry}
            onFocus={(e) => (setFocused(true), onFocus?.(e))}
            onBlur={(e) => (setFocused(false), onBlur?.(e))}
            placeholderTextColor={colors.muted}
            {...rest}
            style={{ flex: 1, minHeight: 58, paddingTop: lifted ? 18 : 0, color: colors.text, fontSize: 17 }}
          />
          {reveal && (
            <Pressable accessibilityRole="button" accessibilityLabel={shown ? "Hide password" : "Show password"} hitSlop={8} onPress={() => setShown((s) => !s)} style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
              <Text tone="muted" size={13} weight="600">{shown ? "HIDE" : "SHOW"}</Text>
            </Pressable>
          )}
        </View>
      </View>
      {error ? <Text tone="danger" size={13} accessibilityRole="alert" style={{ paddingHorizontal: 4 }}>{error}</Text> : null}
    </View>
  );
});
