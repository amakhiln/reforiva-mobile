import { fakeSupabase } from "@/testing/fakeSupabase";
import { loadProgress, PROGRESS_WEEKS } from "./progress";

let mockFake = fakeSupabase();
jest.mock("@/data/client", () => ({ getSupabase: () => mockFake.client }));

test("loadProgress asks for 12 weeks ending today and sorts records newest first", async () => {
  mockFake = fakeSupabase({}, {
    weekly_summary: { data: [{ week_start: "2026-11-30", sessions: 3, sets: 30, volume: 12000 }] },
    personal_records: { data: [{ exercise_id: "a", performed_on: "2026-11-01" }, { exercise_id: "b", performed_on: "2026-12-01" }] },
  });
  const p = await loadProgress();
  const call = mockFake.calls.find((c) => c.rpc === "weekly_summary");
  expect(call?.args[0]).toEqual({ p_weeks: PROGRESS_WEEKS, p_today: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
  expect(p.records.map((r) => r.exercise_id)).toEqual(["b", "a"]);
  expect(p.weeks).toHaveLength(1);
});

test("an error from either call throws", async () => {
  mockFake = fakeSupabase({}, { weekly_summary: { error: { message: "boom" } }, personal_records: { data: [] } });
  await expect(loadProgress()).rejects.toThrow("boom");
});
