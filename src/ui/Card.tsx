import type { ReactNode } from "react";
import { View } from "react-native";
import { radius, space, useTheme } from "./theme";

export function Card({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: space.lg, gap: space.sm }}>
      {children}
    </View>
  );
}
