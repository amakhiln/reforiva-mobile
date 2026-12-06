import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

type Props = { title: string; subtitle?: string; columns: string[]; rows: string[][]; controls?: ReactNode; children: ReactNode };

/** A chart with a title and a table view of the same numbers (for screen readers and for anyone who wants to read them). */
export function ChartCard({ title, subtitle, columns, rows, controls, children }: Props) {
  const { colors } = useTheme();
  const [table, setTable] = useState(false);
  return (
    <Card>
      <Text weight="600" accessibilityRole="header">{title}</Text>
      {subtitle ? <Text tone="muted" size={13}>{subtitle}</Text> : null}
      {controls}
      {table ? (
        <View accessibilityRole="list" style={{ gap: 0 }}>
          <View style={{ flexDirection: "row", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
            {columns.map((c) => (
              <Text key={c} tone="muted" size={12} weight="600" style={{ flex: 1 }}>{c}</Text>
            ))}
          </View>
          {rows.map((r, i) => (
            <View key={i} style={{ flexDirection: "row", paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.border }}>
              {r.map((cell, j) => (
                <Text key={j} size={14} style={{ flex: 1 }}>{cell}</Text>
              ))}
            </View>
          ))}
        </View>
      ) : (
        children
      )}
      <Button kind="quiet" label={table ? "Show as chart" : "Show as table"} onPress={() => setTable((t) => !t)} />
    </Card>
  );
}
