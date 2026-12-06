import type { WorkoutBundle } from "@/data/workouts";

// Today keeps the bundle start_workout returned so the workout screen opens with no second fetch. It is used once.
const cache = new Map<string, WorkoutBundle>();

export function primeBundle(bundle: WorkoutBundle) {
  cache.set(bundle.workout.id, bundle);
}

export function takeBundle(id: string): WorkoutBundle | null {
  const hit = cache.get(id) ?? null;
  cache.delete(id);
  return hit;
}
