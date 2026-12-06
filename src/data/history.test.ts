import { fakeSupabase } from "@/testing/fakeSupabase";
import { HISTORY_PAGE, loadExercise, loadHistory } from "./history";

let mockFake = fakeSupabase();
jest.mock("@/data/client", () => ({ getSupabase: () => mockFake.client }));

test("loadHistory asks for the requested page, newest first, and says whether more may follow", async () => {
  const rows = Array.from({ length: HISTORY_PAGE }, (_, i) => ({ id: `w${i}` }));
  mockFake = fakeSupabase({ workouts: { data: rows } });
  const page = await loadHistory(2);
  const range = mockFake.calls.find((c) => c.op === "range");
  expect(range?.args).toEqual([2 * HISTORY_PAGE, 3 * HISTORY_PAGE - 1]);
  expect(mockFake.calls.filter((c) => c.op === "order").map((c) => c.args[0])).toEqual(["performed_on", "started_at"]);
  expect(page.rows).toHaveLength(HISTORY_PAGE);
  expect(page.more).toBe(true);
});

test("a short page ends the list, and an error throws", async () => {
  mockFake = fakeSupabase({ workouts: { data: [{ id: "w1" }] } });
  expect((await loadHistory(0)).more).toBe(false);
  mockFake = fakeSupabase({ workouts: { error: { message: "boom" } } });
  await expect(loadHistory(0)).rejects.toThrow("boom");
});

test("loadExercise returns the exercise with its media and a numeric history", async () => {
  mockFake = fakeSupabase(
    { exercises: { data: { id: "e1", name: "Bench Press", exercise_media: [] } } },
    { exercise_history: { data: [{ workout_id: "w1", performed_on: "2026-12-01", sets: 3, top_load: "60", top_reps: 8, best_e1rm: "75.5", volume: "1440" }] } },
  );
  const { exercise, history } = await loadExercise("e1");
  expect(exercise.name).toBe("Bench Press");
  expect(history[0]).toMatchObject({ top_load: 60, best_e1rm: 75.5, volume: 1440 });
  expect(mockFake.calls.find((c) => c.rpc === "exercise_history")?.args[0]).toEqual({ p_exercise_id: "e1" });
});
