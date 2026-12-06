import { Link, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { primeBundle } from "@/data/bundleCache";
import { loadIntake } from "@/data/profile";
import { loadToday, type TodayData } from "@/data/today";
import { startWorkout } from "@/data/workouts";
import { DAY_NAMES, formatLongDate, isoWeekday, localISO } from "@/lib/dates";
import { skipFor } from "@/lib/skips";
import type { ProgramSession, Workout } from "@/lib/types";
import { weekProgress } from "@/lib/weekProgress";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";

const plural = (n: number) => `${n} ${n === 1 ? "exercise" : "exercises"}`;

export function TodayScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [data, setData] = useState<TodayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState<string | null>(null);
  const [setupSkipped, setSetupSkipped] = useState(false);
  const today = isoWeekday();

  const load = useCallback(() => {
    setError(null);
    loadToday().then(setData, (e: unknown) => setError(e instanceof Error ? e.message : "Failed to load"));
    loadIntake().then((r) => setSetupSkipped(r.row?.status === "skipped"), () => {});
  }, []);
  useFocusEffect(load); // again whenever Today comes back into view, so a finished workout shows

  const workoutFor = useMemo(() => {
    const map = new Map<string, Workout>();
    for (const w of data?.workouts ?? []) if (w.session_id && !map.has(w.session_id)) map.set(w.session_id, w);
    return map;
  }, [data]);

  async function open(session: ProgramSession) {
    if (starting) return;
    setStarting(session.id);
    try {
      const existing = workoutFor.get(session.id);
      let id: string;
      if (existing) id = existing.id;
      else {
        const bundle = await startWorkout(session.id);
        primeBundle(bundle);
        id = bundle.workout.id;
      }
      router.push(`/workout/${id}` as never);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start workout");
    } finally {
      setStarting(null);
    }
  }

  const sessions = data?.sessions ?? [];
  const progress = weekProgress(sessions, data?.workouts ?? []);
  const todays = sessions.filter((s) => s.day_of_week === today);

  return (
    <Screen>
      <Text size={26} weight="600" accessibilityRole="header">Today</Text>
      <Text tone="muted">{formatLongDate(localISO())}</Text>
      {error && (
        <Card>
          <Text tone="danger" accessibilityRole="alert">{error}</Text>
          <Button kind="quiet" label="Try again" onPress={load} />
        </Card>
      )}
      {!data && !error && <Text tone="muted">Loading…</Text>}
      {data && (
        <>
          {setupSkipped && (
            <Link href={"/welcome" as never}>
              <Text weight="600" tone="accent">Finish setting up with Via</Text>
            </Link>
          )}
          <Card>
            <Text weight="600">{`${progress.done} of ${progress.total} sessions this week`}</Text>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface2, overflow: "hidden" }}>
              <View style={{ height: 8, width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%`, backgroundColor: colors.accent }} />
            </View>
          </Card>

          {todays.length === 0 ? (
            <Card>
              <Text size={18} weight="600">Rest day</Text>
              <Text tone="muted">Nothing planned. Recovery is part of the program.</Text>
            </Card>
          ) : (
            todays.map((s) => {
              const w = workoutFor.get(s.id);
              const done = Boolean(w?.finished_at);
              const skipped = !done && Boolean(data.skips && skipFor(data.skips, s));
              const label = done ? "View workout" : w ? "Resume workout" : skipped ? "Train anyway" : s.kind === "cardio" ? "Start cardio" : "Start workout";
              return (
                <Card key={s.id}>
                  <Text tone="muted" size={13}>{done ? "Done" : skipped ? "Skipped" : "Today"}</Text>
                  <Text size={20} weight="600">{s.name}</Text>
                  <Text tone="muted">{plural(s.planned_exercises[0]?.count ?? 0)}</Text>
                  <Button label={label} onPress={() => void open(s)} busy={starting === s.id} disabled={starting !== null} kind={done || skipped ? "quiet" : "primary"} />
                </Card>
              );
            })
          )}

          <Text tone="muted" size={13} weight="600" style={{ marginTop: 8 }}>THIS WEEK</Text>
          <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, overflow: "hidden" }}>
            {sessions.map((s, i) => {
              const w = workoutFor.get(s.id);
              const skip = data.skips && !w?.finished_at ? skipFor(data.skips, s) : undefined;
              const status = w?.finished_at ? "Done" : skip ? "Skipped" : w ? "In progress" : s.day_of_week === today ? "Today" : "";
              return (
                <View key={s.id} style={{ flexDirection: "row", gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border, alignItems: "center" }}>
                  <Text tone="muted" size={13} style={{ width: 36 }}>{DAY_NAMES[s.day_of_week - 1].slice(0, 3)}</Text>
                  <View style={{ flex: 1 }}>
                    <Text weight="500" numberOfLines={1}>{s.name}</Text>
                    <Text tone="muted" size={12}>{plural(s.planned_exercises[0]?.count ?? 0)}{s.is_optional ? " · optional" : ""}</Text>
                  </View>
                  {status ? <Text tone={status === "Done" ? "accent" : "muted"} size={12}>{status}</Text> : null}
                </View>
              );
            })}
            <View style={{ flexDirection: "row", gap: 12, padding: 14, borderTopWidth: sessions.length ? 1 : 0, borderTopColor: colors.border }}>
              <Text tone="muted" size={13} style={{ width: 36 }}>Sun</Text>
              <Text tone="muted" weight="500">Rest</Text>
            </View>
          </View>
        </>
      )}
    </Screen>
  );
}
