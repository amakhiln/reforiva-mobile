import { getSupabase } from "@/data/client";
import type { Exercise, ExerciseHistoryRow } from "@/lib/types";

export const HISTORY_PAGE = 30;

export type HistoryRow = {
  id: string;
  session_name: string;
  performed_on: string;
  finished_at: string | null;
  workout_exercises: { completed: boolean; set_logs: { load_kg: number | null; reps: number | null }[] }[];
};

/** One page of past workouts, newest first. `more` is true when a full page came back, so another may follow. */
export async function loadHistory(page: number): Promise<{ rows: HistoryRow[]; more: boolean }> {
  const { data, error } = await getSupabase()
    .from("workouts")
    .select("id,session_name,performed_on,finished_at,workout_exercises(completed,set_logs(load_kg,reps))")
    .order("performed_on", { ascending: false })
    .order("started_at", { ascending: false })
    .range(page * HISTORY_PAGE, (page + 1) * HISTORY_PAGE - 1);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as HistoryRow[];
  return { rows, more: rows.length === HISTORY_PAGE };
}

export async function loadExercise(id: string): Promise<{ exercise: Exercise; history: ExerciseHistoryRow[] }> {
  const sb = getSupabase();
  const [ex, h] = await Promise.all([sb.from("exercises").select("*, exercise_media(*)").eq("id", id).single(), sb.rpc("exercise_history", { p_exercise_id: id })]);
  if (ex.error) throw new Error(ex.error.message);
  if (h.error) throw new Error(h.error.message);
  return {
    exercise: ex.data as Exercise,
    history: ((h.data ?? []) as ExerciseHistoryRow[]).map((r) => ({
      ...r,
      top_load: r.top_load == null ? null : Number(r.top_load),
      best_e1rm: r.best_e1rm == null ? null : Number(r.best_e1rm),
      volume: Number(r.volume),
    })),
  };
}
