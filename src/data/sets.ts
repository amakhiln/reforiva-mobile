import { getSupabase } from "@/data/client";
import type { WorkoutBundle } from "@/data/workouts";
import type { SetLog } from "@/lib/types";

export type SetValues = { load: number | null; reps: number | null; duration: number | null };

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

export async function fetchBundle(workoutId: string): Promise<WorkoutBundle> {
  const { data, error } = await getSupabase().rpc("workout_bundle", { p_workout_id: workoutId });
  fail(error);
  if (!data) throw new Error("Workout not found");
  return data as WorkoutBundle;
}

/** Saves one set (new or edited). Throws on any failure, so the row can keep what was typed and offer a retry. */
export async function saveSet(userId: string | null, workoutExerciseId: string, setNumber: number, v: SetValues): Promise<SetLog> {
  if (!userId) throw new Error("You’re signed out. Please sign in again.");
  const { data, error } = await getSupabase()
    .from("set_logs")
    .upsert(
      { workout_exercise_id: workoutExerciseId, user_id: userId, set_number: setNumber, load_kg: v.load, reps: v.reps, duration_sec: v.duration },
      { onConflict: "workout_exercise_id,set_number" },
    )
    .select()
    .single();
  fail(error);
  return data as SetLog;
}

export async function deleteSet(workoutExerciseId: string, setNumber: number): Promise<void> {
  const { error } = await getSupabase().from("set_logs").delete().eq("workout_exercise_id", workoutExerciseId).eq("set_number", setNumber);
  fail(error);
}

export async function setRirOnSet(workoutExerciseId: string, setNumber: number, rir: number | null): Promise<void> {
  const { error } = await getSupabase().from("set_logs").update({ rir }).eq("workout_exercise_id", workoutExerciseId).eq("set_number", setNumber);
  fail(error);
}

export async function setExerciseDone(workoutExerciseId: string, completed: boolean): Promise<void> {
  const { error } = await getSupabase().from("workout_exercises").update({ completed }).eq("id", workoutExerciseId);
  fail(error);
}

export async function saveNotes(workoutExerciseId: string, notes: string): Promise<void> {
  const { error } = await getSupabase().from("workout_exercises").update({ notes: notes || null }).eq("id", workoutExerciseId);
  fail(error);
}

export async function setWorkoutFinished(workoutId: string, finished: boolean): Promise<void> {
  const { error } = await getSupabase().from("workouts").update({ finished_at: finished ? new Date().toISOString() : null }).eq("id", workoutId);
  fail(error);
}
