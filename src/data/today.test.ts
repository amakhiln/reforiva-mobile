import { fakeSupabase } from "@/testing/fakeSupabase";
import { loadToday } from "./today";

let mockFake = fakeSupabase();
jest.mock("@/data/client", () => ({ getSupabase: () => mockFake.client }));

test("reads the sessions of the plan ensure_my_program returns, and this week's workouts", async () => {
  mockFake = fakeSupabase(
    {
      program_sessions: { data: [{ id: "s1", name: "Upper", day_of_week: 1, is_optional: false, kind: "strength", sort_order: 0, planned_exercises: [{ count: 5 }] }] },
      workouts: { data: [{ id: "w1", session_id: "s1", finished_at: null }] },
      session_skips: { data: [] },
    },
    { ensure_my_program: { data: "prog-active" } },
  );
  const today = await loadToday();
  const eq = mockFake.calls.find((c) => c.table === "program_sessions" && c.op === "eq");
  expect(eq?.args).toEqual(["program_id", "prog-active"]);
  expect(today.sessions).toHaveLength(1);
  expect(today.workouts).toHaveLength(1);
  expect(today.skips).toEqual([]);
});

test("a missing skip table leaves skips null; the rest still loads", async () => {
  mockFake = fakeSupabase(
    { program_sessions: { data: [] }, workouts: { data: [] }, session_skips: { error: { message: "no table" } } },
    { ensure_my_program: { data: "p" } },
  );
  expect((await loadToday()).skips).toBeNull();
});

test("no plan or a failed read throws", async () => {
  mockFake = fakeSupabase({}, { ensure_my_program: { data: null } });
  await expect(loadToday()).rejects.toThrow(/No plan/);
  mockFake = fakeSupabase({ program_sessions: { error: { message: "boom" } }, workouts: { data: [] } }, { ensure_my_program: { data: "p" } });
  await expect(loadToday()).rejects.toThrow("boom");
});
