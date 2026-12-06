import { fakeSupabase } from "@/testing/fakeSupabase";
import { deleteSet, fetchBundle, saveNotes, saveSet, setExerciseDone, setRirOnSet, setWorkoutFinished } from "./sets";

let mockFake = fakeSupabase();
jest.mock("@/data/client", () => ({ getSupabase: () => mockFake.client }));

const values = { load: 60, reps: 8, duration: null };

test("saveSet upserts on workout exercise and set number for this user, and returns the saved row", async () => {
  mockFake = fakeSupabase({ set_logs: { data: { id: "l1", set_number: 2, load_kg: 60, reps: 8 } } });
  const saved = await saveSet("u1", "we1", 2, values);
  expect(saved.id).toBe("l1");
  const up = mockFake.calls.find((c) => c.op === "upsert");
  expect(up?.args[0]).toEqual({ workout_exercise_id: "we1", user_id: "u1", set_number: 2, load_kg: 60, reps: 8, duration_sec: null });
  expect(up?.args[1]).toEqual({ onConflict: "workout_exercise_id,set_number" });
});

test("saveSet throws the server's message, so the screen can keep the typed values and offer a retry", async () => {
  mockFake = fakeSupabase({ set_logs: { error: { message: "Network request failed" } } });
  await expect(saveSet("u1", "we1", 1, values)).rejects.toThrow("Network request failed");
});

test("saveSet refuses to run signed out", async () => {
  mockFake = fakeSupabase();
  await expect(saveSet(null, "we1", 1, values)).rejects.toThrow(/signed out/i);
  expect(mockFake.calls).toHaveLength(0);
});

test("deleteSet, setRirOnSet and setExerciseDone address the right rows and throw on error", async () => {
  mockFake = fakeSupabase({ set_logs: {}, workout_exercises: {} });
  await deleteSet("we1", 3);
  await setRirOnSet("we1", 3, 2);
  await setExerciseDone("we1", true);
  const eqs = mockFake.calls.filter((c) => c.op === "eq").map((c) => c.args);
  expect(eqs).toEqual([["workout_exercise_id", "we1"], ["set_number", 3], ["workout_exercise_id", "we1"], ["set_number", 3], ["id", "we1"]]);
  expect(mockFake.calls.find((c) => c.op === "update" && c.table === "set_logs")?.args[0]).toEqual({ rir: 2 });
  mockFake = fakeSupabase({ set_logs: { error: { message: "x" } } });
  await expect(deleteSet("we1", 1)).rejects.toThrow("x");
});

test("saveNotes stores an empty note as null; setWorkoutFinished stamps or clears finished_at", async () => {
  mockFake = fakeSupabase({ workout_exercises: {}, workouts: {} });
  await saveNotes("we1", "");
  expect(mockFake.calls.find((c) => c.table === "workout_exercises" && c.op === "update")?.args[0]).toEqual({ notes: null });
  await setWorkoutFinished("w1", true);
  await setWorkoutFinished("w1", false);
  const updates = mockFake.calls.filter((c) => c.table === "workouts" && c.op === "update").map((c) => c.args[0] as { finished_at: string | null });
  expect(typeof updates[0].finished_at).toBe("string");
  expect(updates[1]).toEqual({ finished_at: null });
});

test("fetchBundle calls workout_bundle and throws when the workout is missing", async () => {
  mockFake = fakeSupabase({}, { workout_bundle: { data: { workout: { id: "w1" }, items: [], previous: [] } } });
  expect((await fetchBundle("w1")).workout.id).toBe("w1");
  expect(mockFake.calls.find((c) => c.rpc === "workout_bundle")?.args[0]).toEqual({ p_workout_id: "w1" });
  mockFake = fakeSupabase({}, { workout_bundle: { data: null } });
  await expect(fetchBundle("w1")).rejects.toThrow("Workout not found");
});
