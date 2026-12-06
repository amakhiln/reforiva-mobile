import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { loadHistory, type HistoryRow } from "@/data/history";
import { formatLongDate } from "@/lib/dates";
import { formatKg } from "@/lib/progression";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";

export function HistoryScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [page, setPage] = useState(0);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const first = useCallback(() => {
    setError(null);
    loadHistory(0).then(
      (r) => (setRows(r.rows), setPage(0), setMore(r.more)),
      (e: unknown) => setError(e instanceof Error ? e.message : "Failed to load"),
    );
  }, []);
  useFocusEffect(first);

  async function next() {
    if (busy) return;
    setBusy(true);
    try {
      const r = await loadHistory(page + 1);
      setRows((cur) => [...(cur ?? []), ...r.rows]);
      setPage(page + 1);
      setMore(r.more);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text size={26} weight="600" accessibilityRole="header">History</Text>
      <Text tone="muted">Past sessions</Text>
      {error && (
        <Card>
          <Text tone="danger" accessibilityRole="alert">{error}</Text>
          <Button kind="quiet" label="Try again" onPress={first} />
        </Card>
      )}
      {!rows && !error && <Text tone="muted">Loading…</Text>}
      {rows && rows.length === 0 && (
        <Card>
          <Text size={18} weight="600">No workouts yet</Text>
          <Text tone="muted">Finish your first session and it will show up here.</Text>
        </Card>
      )}
      {rows?.map((w) => {
        const sets = w.workout_exercises.flatMap((e) => e.set_logs);
        const volume = sets.reduce((n, s) => n + (Number(s.load_kg) || 0) * (s.reps ?? 0), 0);
        const done = w.workout_exercises.filter((e) => e.completed).length;
        return (
          <Pressable
            key={w.id}
            accessibilityRole="button"
            accessibilityLabel={`${w.session_name}, ${formatLongDate(w.performed_on)}, ${w.finished_at ? "done" : "in progress"}`}
            onPress={() => router.push(`/workout/${w.id}` as never)}
            style={{ borderRadius: radius.lg, backgroundColor: colors.surface, padding: 16, gap: 4, minHeight: 56 }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text weight="600" numberOfLines={1} style={{ flex: 1, textTransform: "uppercase", letterSpacing: 0.5 }}>{w.session_name}</Text>
              <Text tone={w.finished_at ? "accent" : "muted"} size={12}>{w.finished_at ? "Done" : "In progress"}</Text>
            </View>
            <Text tone="muted" size={13}>{formatLongDate(w.performed_on)}</Text>
            <Text tone="muted" size={13}>{`${done}/${w.workout_exercises.length} exercises · ${sets.length} sets${volume > 0 ? ` · ${formatKg(Math.round(volume))} kg volume` : ""}`}</Text>
          </Pressable>
        );
      })}
      {more && <Button kind="quiet" label="Load more" onPress={() => void next()} busy={busy} />}
    </Screen>
  );
}
