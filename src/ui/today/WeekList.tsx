import { Pressable, View } from "react-native";
import { DAY_NAMES } from "@/lib/dates";
import { skipFor, type Skip } from "@/lib/skips";
import type { ProgramSession, Workout } from "@/lib/types";
import { Tag } from "@/ui/Tag";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import { Badge } from "./SessionCard";

const plural = (n: number) => `${n} ${n === 1 ? "exercise" : "exercises"}`;

/** "This week", as on the web: one row per session with a day chip, its name, a status badge and a chevron; Sunday is rest. */
export function WeekList({ sessions, workoutFor, skips, today, locked, onOpen }: {
  sessions: ProgramSession[];
  workoutFor: Map<string, Workout>;
  skips: Skip[] | null;
  today: number;
  locked: boolean;
  onOpen: (s: ProgramSession) => void;
}) {
  const { colors } = useTheme();
  const chip = { width: 48, alignItems: "center" as const, borderRadius: 8, paddingVertical: 4, backgroundColor: colors.surface2 };
  return (
    <View style={{ borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" }}>
      {sessions.map((s, i) => {
        const w = workoutFor.get(s.id);
        const skip = skips && !w?.finished_at ? skipFor(skips, s) : undefined;
        const status = w?.finished_at ? "Done" : skip ? "Skipped" : w ? "In progress" : s.day_of_week === today ? "Today" : "";
        const day = DAY_NAMES[s.day_of_week - 1].slice(0, 3);
        return (
          <Pressable
            key={s.id}
            accessibilityRole="button"
            accessibilityLabel={`${s.name}, ${DAY_NAMES[s.day_of_week - 1]}${status ? `, ${status}` : ""}`}
            accessibilityState={{ disabled: locked }}
            onPress={() => !locked && onOpen(s)}
            style={({ pressed }) => ({ flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border, backgroundColor: pressed ? colors.surface2 : "transparent" })}
          >
            <View style={chip}><Tag>{day}</Tag></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text weight="500" numberOfLines={1}>{s.name}</Text>
              <Text tone="muted" size={12}>{`${plural(s.planned_exercises[0]?.count ?? 0)}${s.is_optional ? " · optional" : ""}`}</Text>
            </View>
            {status ? <Badge text={status} on={status === "Done"} /> : null}
            <Text tone="muted" size={18}>›</Text>
          </Pressable>
        );
      })}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16, paddingHorizontal: 16, paddingVertical: 14, borderTopWidth: sessions.length ? 1 : 0, borderTopColor: colors.border }}>
        <View style={chip}><Tag>Sun</Tag></View>
        <Text tone="muted" weight="500">Rest</Text>
      </View>
    </View>
  );
}
