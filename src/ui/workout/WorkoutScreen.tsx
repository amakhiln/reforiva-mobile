import { useKeepAwake } from "expo-keep-awake";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { useSession } from "@/auth/SessionProvider";
import { takeBundle } from "@/data/bundleCache";
import { deleteSet, fetchBundle, saveNotes, saveSet, setExerciseDone, setRirOnSet, setWorkoutFinished, type SetValues } from "@/data/sets";
import type { WorkoutBundle } from "@/data/workouts";
import { formatLongDate } from "@/lib/dates";
import { defaultRestSeconds } from "@/lib/progression";
import type { PreviousSet, Workout, WorkoutExercise } from "@/lib/types";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import { ExerciseCard } from "./ExerciseCard";
import { RestTimer } from "./RestTimer";

const msg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong");

export function WorkoutScreen() {
  useKeepAwake(); // the screen stays on while training
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { session } = useSession();
  const userId = session?.user.id ?? null;
  const [workout, setWorkout] = useState<Workout | null>(null);
  const [items, setItems] = useState<WorkoutExercise[] | null>(null);
  const [previous, setPrevious] = useState<Record<string, PreviousSet[]>>({});
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [finishing, setFinishing] = useState(false);
  const finishingRef = useRef(false);
  const [rest, setRest] = useState<{ endsAt: number; total: number } | null>(null);

  const apply = useCallback((bundle: WorkoutBundle) => {
    const rows = bundle.items.map((r) => ({ ...r, set_logs: [...(r.set_logs ?? [])].sort((a, b) => a.set_number - b.set_number) }));
    const grouped: Record<string, PreviousSet[]> = {};
    for (const p of bundle.previous) (grouped[p.exercise_id] ??= []).push(p);
    setWorkout(bundle.workout);
    setItems(rows);
    setPrevious(grouped);
    setOpenId((cur) => cur ?? rows.find((r) => !r.completed)?.id ?? null);
  }, []);

  const load = useCallback(() => {
    setError(null);
    const cached = takeBundle(id);
    if (cached) return apply(cached);
    fetchBundle(id).then(apply, (e: unknown) => setError(msg(e)));
  }, [id, apply]);

  useEffect(() => {
    let live = true;
    void Promise.resolve().then(() => live && load()); // not in the effect body itself, so no state is set during the commit
    return () => {
      live = false;
    };
  }, [load]);

  const patchItem = useCallback((itemId: string, fn: (it: WorkoutExercise) => WorkoutExercise) => {
    setItems((cur) => cur?.map((it) => (it.id === itemId ? fn(it) : it)) ?? cur);
  }, []);

  /** Marks the exercise done when every planned set is logged. The set is already saved, so a failure here is not the user's problem. */
  async function syncCompleted(item: WorkoutExercise, logs: { length: number }) {
    const shouldBeDone = logs.length >= (item.planned_exercises?.planned_sets ?? 3);
    if (shouldBeDone === item.completed) return shouldBeDone;
    try {
      await setExerciseDone(item.id, shouldBeDone);
      patchItem(item.id, (it) => ({ ...it, completed: shouldBeDone }));
      return shouldBeDone;
    } catch {
      return item.completed;
    }
  }

  function advanceFrom(itemId: string) {
    const list = items ?? [];
    const idx = list.findIndex((i) => i.id === itemId);
    setOpenId(list.slice(idx + 1).find((i) => !i.completed)?.id ?? null);
  }

  const saveRow = (item: WorkoutExercise) => async (setNumber: number, v: SetValues) => {
    const saved = await saveSet(userId, item.id, setNumber, v); // rejects on failure, so the row keeps the typed numbers
    const logs = [...item.set_logs.filter((s) => s.set_number !== setNumber), saved].sort((a, b) => a.set_number - b.set_number);
    patchItem(item.id, (it) => ({ ...it, set_logs: logs }));
    return logs;
  };

  const logSet = (item: WorkoutExercise) => async (setNumber: number, v: SetValues) => {
    const logs = await saveRow(item)(setNumber, v);
    const p = item.planned_exercises;
    const secs = defaultRestSeconds(p?.rep_min ?? null, p?.rep_max ?? null, p?.is_timed ?? false);
    setRest({ endsAt: Date.now() + secs * 1000, total: secs });
    if (await syncCompleted(item, logs)) advanceFrom(item.id);
  };

  const editSet = (item: WorkoutExercise) => async (setNumber: number, v: SetValues) => {
    await saveRow(item)(setNumber, v);
  };

  const unlogSet = (item: WorkoutExercise) => async (setNumber: number) => {
    await deleteSet(item.id, setNumber);
    const logs = item.set_logs.filter((s) => s.set_number !== setNumber);
    patchItem(item.id, (it) => ({ ...it, set_logs: logs }));
    await syncCompleted(item, logs);
  };

  const setRir = (item: WorkoutExercise) => async (setNumber: number, rir: number | null) => {
    const withValue = (value: number | null) => (it: WorkoutExercise) => ({ ...it, set_logs: it.set_logs.map((s) => (s.set_number === setNumber ? { ...s, rir: value } : s)) });
    const before = item.set_logs.find((s) => s.set_number === setNumber)?.rir ?? null;
    patchItem(item.id, withValue(rir));
    try {
      await setRirOnSet(item.id, setNumber, rir);
    } catch (e) {
      patchItem(item.id, withValue(before));
      setNotice(`Couldn’t save RIR: ${msg(e)}`);
    }
  };

  const toggleDone = (item: WorkoutExercise) => async () => {
    const next = !item.completed;
    patchItem(item.id, (it) => ({ ...it, completed: next }));
    try {
      await setExerciseDone(item.id, next);
      if (next) advanceFrom(item.id);
    } catch (e) {
      patchItem(item.id, (it) => ({ ...it, completed: item.completed }));
      setNotice(`Couldn’t update: ${msg(e)}`);
    }
  };

  const notes = (item: WorkoutExercise) => async (text: string) => {
    try {
      await saveNotes(item.id, text);
      patchItem(item.id, (it) => ({ ...it, notes: text || null }));
    } catch (e) {
      setNotice(`Couldn’t save note: ${msg(e)}`);
    }
  };

  async function setFinished(finished: boolean) {
    if (finishingRef.current || !workout) return;
    finishingRef.current = true;
    setFinishing(true);
    setNotice(null);
    try {
      await setWorkoutFinished(workout.id, finished);
      if (finished) router.replace("/");
      else setWorkout({ ...workout, finished_at: null });
    } catch (e) {
      setNotice(`Couldn’t update workout: ${msg(e)}`);
    } finally {
      finishingRef.current = false;
      setFinishing(false);
    }
  }

  const summary = useMemo(() => {
    const all = items ?? [];
    return { done: all.filter((i) => i.completed).length, total: all.length, sets: all.reduce((n, i) => n + i.set_logs.length, 0) };
  }, [items]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flex: 1 }}>
        <Screen>
          <Button kind="quiet" label="Back" onPress={() => router.back()} />
          <Text size={26} weight="600" accessibilityRole="header">{workout?.session_name ?? "Workout"}</Text>
          {workout && <Text tone="muted">{formatLongDate(workout.performed_on)}</Text>}
          {error && (
            <Card>
              <Text tone="danger" accessibilityRole="alert">{error}</Text>
              <Button kind="quiet" label="Try again" onPress={load} />
            </Card>
          )}
          {!error && !items && <Text tone="muted">Loading…</Text>}
          {notice && <Text tone="danger" size={14} accessibilityRole="alert">{notice}</Text>}

          {items && workout && (
            <>
              <Card>
                <Text weight="600">{`${summary.done}/${summary.total} exercises · ${summary.sets} sets`}</Text>
                <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface2, overflow: "hidden" }}>
                  <View style={{ height: 8, width: `${summary.total ? (summary.done / summary.total) * 100 : 0}%`, backgroundColor: colors.accent }} />
                </View>
              </Card>
              {items.map((item) => (
                <ExerciseCard
                  key={`${item.id}:${item.exercise_id}`}
                  item={item}
                  previous={previous[item.exercise_id] ?? []}
                  open={openId === item.id}
                  onToggleOpen={() => setOpenId(openId === item.id ? null : item.id)}
                  onLogSet={logSet(item)}
                  onEditSet={editSet(item)}
                  onUnlogSet={unlogSet(item)}
                  onRir={setRir(item)}
                  onToggleDone={toggleDone(item)}
                  onNotes={notes(item)}
                />
              ))}
              <Button
                label={workout.finished_at ? "Reopen workout" : "Finish workout"}
                kind={workout.finished_at ? "quiet" : "primary"}
                busy={finishing}
                onPress={() => void setFinished(!workout.finished_at)}
              />
            </>
          )}
        </Screen>
      </View>
      {rest && (
        <RestTimer
          endsAt={rest.endsAt}
          total={rest.total}
          onAdjust={(d) => setRest((r) => (r ? { endsAt: r.endsAt + d * 1000, total: Math.max(15, r.total + d) } : r))}
          onDismiss={() => setRest(null)}
        />
      )}
    </View>
  );
}
