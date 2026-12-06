import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { loadExercise } from "@/data/history";
import { formatShortDate } from "@/lib/dates";
import { formatCompact } from "@/lib/chartMath";
import { formatKg } from "@/lib/progression";
import type { Exercise, ExerciseHistoryRow } from "@/lib/types";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import { ExerciseDetails } from "./ExerciseDetails";

export function ExerciseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const [data, setData] = useState<{ exercise: Exercise; history: ExerciseHistoryRow[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [guide, setGuide] = useState(false);

  const load = useCallback(() => {
    setError(null);
    loadExercise(id).then(setData, (e: unknown) => setError(e instanceof Error ? e.message : "Failed to load"));
  }, [id]);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const history = useMemo(() => data?.history ?? [], [data]);
  const stats = useMemo(() => {
    const e1rms = history.map((r) => r.best_e1rm).filter((v): v is number => v != null);
    const loads = history.map((r) => r.top_load).filter((v): v is number => v != null && v > 0);
    return {
      sessions: history.length,
      bestE1rm: e1rms.length ? Math.max(...e1rms) : null,
      heaviest: loads.length ? Math.max(...loads) : null,
      change: loads.length > 1 ? loads[loads.length - 1] - loads[0] : null,
    };
  }, [history]);
  const weighted = history.some((r) => (r.top_load ?? 0) > 0);

  return (
    <Screen>
      <Button kind="quiet" label="Back" onPress={() => router.back()} />
      <Text size={26} weight="600" accessibilityRole="header">{data?.exercise.name ?? "Exercise"}</Text>
      {error && (
        <Card>
          <Text tone="danger" accessibilityRole="alert">{error}</Text>
          <Button kind="quiet" label="Try again" onPress={load} />
        </Card>
      )}
      {!data && !error && <Text tone="muted">Loading…</Text>}
      {data && (
        <>
          <Button kind="quiet" label={guide ? "Hide form guide" : "Form guide"} onPress={() => setGuide((g) => !g)} />
          {guide && <Card><ExerciseDetails exercise={data.exercise} /></Card>}

          {history.length === 0 && (
            <Card>
              <Text weight="600">No sets logged yet</Text>
              <Text tone="muted">Log this exercise in a workout and its trend will show up here. Timed exercises such as planks and cardio aren’t charted yet.</Text>
            </Card>
          )}
          {history.length > 0 && !weighted && (
            <Card>
              <Text weight="600">Bodyweight exercise</Text>
              <Text tone="muted">{`Add a load to your sets to see strength trends. ${stats.sessions} sessions logged so far.`}</Text>
            </Card>
          )}
          {history.length > 0 && weighted && (
            <View style={{ borderRadius: 24, backgroundColor: colors.accent, padding: 20, gap: 12 }}>
              <Text size={12} weight="600" style={{ color: colors.accentInk, opacity: 0.75 }}>BEST ESTIMATED 1RM</Text>
              <Text size={48} weight="600" style={{ color: colors.accentInk }}>{`${stats.bestE1rm != null ? formatKg(stats.bestE1rm) : "–"} kg`}</Text>
              <View style={{ flexDirection: "row", gap: 16 }}>
                {[
                  ["Heaviest", stats.heaviest != null ? formatKg(stats.heaviest) : "–"],
                  ["Top-set change", stats.change == null ? "–" : `${stats.change >= 0 ? "+" : "−"}${formatKg(Math.abs(stats.change))}`],
                  ["Sessions", String(stats.sessions)],
                ].map(([label, value]) => (
                  <View key={label} style={{ flex: 1 }}>
                    <Text size={11} weight="600" style={{ color: colors.accentInk, opacity: 0.75 }}>{label.toUpperCase()}</Text>
                    <Text size={20} weight="600" style={{ color: colors.accentInk }}>{value}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          {history.length > 0 && (
            <>
              <Text tone="muted" size={13} weight="600" accessibilityRole="header">SESSIONS</Text>
              {[...history].reverse().map((r) => (
                <Card key={r.workout_id}>
                  <Text weight="600">{formatShortDate(r.performed_on)}</Text>
                  <Text tone="muted" size={13}>{`${r.sets} sets · ${formatCompact(Math.round(r.volume))} kg volume`}</Text>
                  <Text weight="600">{r.top_load != null && r.top_load > 0 ? `${formatKg(r.top_load)} kg × ${r.top_reps}` : `${r.top_reps} reps`}</Text>
                </Card>
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
