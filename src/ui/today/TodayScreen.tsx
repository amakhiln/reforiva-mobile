import { Link, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { primeBundle } from "@/data/bundleCache";
import { loadFirstName, loadIntake } from "@/data/profile";
import { loadToday, type TodayData } from "@/data/today";
import { startWorkout } from "@/data/workouts";
import { formatLongDate, isoWeekday, localISO } from "@/lib/dates";
import { skipFor } from "@/lib/skips";
import type { ProgramSession, Workout } from "@/lib/types";
import { weekProgress } from "@/lib/weekProgress";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Screen } from "@/ui/Screen";
import { Tag } from "@/ui/Tag";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";
import { greeting } from "./greeting";
import { Dial } from "./Dial";
import { SessionCard } from "./SessionCard";
import { TodaySkeleton } from "./TodaySkeleton";
import { WeekList } from "./WeekList";
import { WeekStrip } from "./WeekStrip";
import { weekStrip } from "./weekDays";

export function TodayScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [data, setData] = useState<TodayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const [setupSkipped, setSetupSkipped] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const today = isoWeekday();

  const load = useCallback(() => {
    setError(null);
    loadToday().then(setData, (e: unknown) => setError(e instanceof Error ? e.message : "Failed to load"));
    loadIntake().then((r) => setSetupSkipped(r.row?.status === "skipped"), () => {});
    loadFirstName().then(setName, () => {});
  }, []);
  useFocusEffect(load); // again whenever Today comes back into view, so a finished workout shows

  const refresh = useCallback(() => {
    setRefreshing(true);
    setError(null);
    loadToday().then(
      (d) => (setData(d), setRefreshing(false)),
      (e: unknown) => (setError(e instanceof Error ? e.message : "Failed to load"), setRefreshing(false)),
    );
  }, []);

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

  const sessions = useMemo(() => data?.sessions ?? [], [data]);
  const progress = weekProgress(sessions, data?.workouts ?? []);
  const todays = sessions.filter((s) => s.day_of_week === today);
  const strip = useMemo(() => weekStrip(sessions, data?.workouts ?? [], data?.skips ?? null, today), [sessions, data, today]);

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <View style={{ gap: 2, paddingTop: 8 }}>
        <Text size={28} weight="700" accessibilityRole="header">{greeting(new Date().getHours(), name)}</Text>
        <Text tone="muted">{formatLongDate(localISO())}</Text>
      </View>

      {error && (
        <Card>
          <Text tone="danger" accessibilityRole="alert">{error}</Text>
          <Button kind="quiet" label="Try again" onPress={load} />
        </Card>
      )}
      {!data && !error && <TodaySkeleton />}

      {data && (
        <>
          {setupSkipped && (
            <Link href={"/welcome" as never}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.accent, backgroundColor: colors.accentSoft, padding: 16, flex: 1 }}>
                <View style={{ flex: 1 }}>
                  <Text weight="700">Finish setting up with Via</Text>
                  <Text tone="muted" size={13}>A few questions so your plan fits you.</Text>
                </View>
                <Text tone="accent" weight="700">→</Text>
              </View>
            </Link>
          )}

          <View style={{ borderRadius: 24, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingVertical: 14 }}>
            <Dial done={progress.done} total={progress.total} label="sessions this week" />
          </View>

          <WeekStrip days={strip} />

          {todays.length === 0 ? (
            <View style={{ borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, padding: 24, gap: 4 }}>
              <Text size={18} weight="600">Rest day</Text>
              <Text tone="muted">Nothing planned. Recovery is part of the program.</Text>
            </View>
          ) : (
            todays.map((s) => {
              const w = workoutFor.get(s.id);
              const done = Boolean(w?.finished_at);
              const skipped = !done && Boolean(data.skips && skipFor(data.skips, s));
              const state = done ? "done" : w ? "resume" : skipped ? "skipped" : "ready";
              const label = done ? "View workout" : w ? "Resume workout" : skipped ? "Train anyway" : s.kind === "cardio" ? "Start cardio" : "Start workout";
              return <SessionCard key={s.id} title={s.name} count={s.planned_exercises[0]?.count ?? 0} optional={s.is_optional} state={state} label={label} busy={starting === s.id} locked={starting !== null} onPress={() => void open(s)} />;
            })
          )}

          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 8 }}>
            <Tag accessibilityRole="header">This week</Tag>
            <Tag tone="accent" accessibilityRole="button" onPress={() => router.push("/plan" as never)}>Edit plan</Tag>
          </View>
          <WeekList sessions={sessions} workoutFor={workoutFor} skips={data.skips} today={today} locked={starting !== null} onOpen={(session) => void open(session)} />
        </>
      )}
    </Screen>
  );
}
