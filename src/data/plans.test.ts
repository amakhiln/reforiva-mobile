import { fakeSupabase } from "@/testing/fakeSupabase";
import { activatePlan, loadPlan, movePlanned, removePlanned, resetToDefault, savePlanned } from "./plans";

let mockFake = fakeSupabase();
jest.mock("@/data/client", () => ({ getSupabase: () => mockFake.client }));

test("loadPlan reads the sessions of the active plan, sorted, and lists the other plans", async () => {
  mockFake = fakeSupabase(
    {
      program_sessions: { data: [{ id: "s1", name: "Upper", day_of_week: 1, is_optional: false, planned_exercises: [{ id: "b", sort_order: 2 }, { id: "a", sort_order: 1 }] }] },
      programs: { data: [
        { id: "p1", name: "Mine", source: "default", is_active: true, created_at: "2026-01-01T00:00:00Z", program_sessions: [] },
        { id: "p2", name: "Old", source: "huddle", is_active: false, created_at: "2026-02-01T00:00:00Z", program_sessions: [{ day_of_week: 1 }] },
      ] },
    },
    { ensure_my_program: { data: "p1" } },
  );
  const plan = await loadPlan();
  expect(mockFake.calls.find((c) => c.table === "program_sessions" && c.op === "eq")?.args).toEqual(["program_id", "p1"]);
  expect(plan.sessions[0].planned_exercises.map((e) => e.id)).toEqual(["a", "b"]);
  expect(plan.others.map((p) => p.id)).toEqual(["p2"]);
});

test("a failed list of plans still shows the plan itself", async () => {
  mockFake = fakeSupabase(
    { program_sessions: { data: [] }, programs: { error: { message: "no column source" } } },
    { ensure_my_program: { data: "p1" } },
  );
  expect((await loadPlan()).others).toEqual([]);
});

test("activatePlan calls activate_program with p_id and throws on error", async () => {
  mockFake = fakeSupabase({}, { activate_program: {} });
  await activatePlan("p2");
  expect(mockFake.calls.find((c) => c.rpc === "activate_program")?.args[0]).toEqual({ p_id: "p2" });
  mockFake = fakeSupabase({}, { activate_program: { error: { message: "not yours" } } });
  await expect(activatePlan("p2")).rejects.toThrow("not yours");
});

test("resetToDefault calls reset_my_program", async () => {
  mockFake = fakeSupabase({}, { reset_my_program: { data: "new" } });
  await resetToDefault();
  expect(mockFake.calls.some((c) => c.rpc === "reset_my_program")).toBe(true);
});

test("savePlanned, removePlanned and movePlanned address the right rows", async () => {
  mockFake = fakeSupabase({ planned_exercises: {} });
  await savePlanned("pe1", { planned_sets: 4, rep_target: "8–10", rep_min: 8, rep_max: 10, per_side: false, is_timed: false });
  await removePlanned("pe1");
  await movePlanned({ id: "a", sort_order: 1 }, { id: "b", sort_order: 2 });
  const updates = mockFake.calls.filter((c) => c.op === "update").map((c) => c.args[0]);
  expect(updates).toEqual([expect.objectContaining({ planned_sets: 4 }), { sort_order: 2 }, { sort_order: 1 }]);
  const eqs = mockFake.calls.filter((c) => c.op === "eq").map((c) => c.args);
  expect(eqs).toEqual([["id", "pe1"], ["id", "pe1"], ["id", "a"], ["id", "b"]]);
});

test("a failed move throws so the screen can reload", async () => {
  mockFake = fakeSupabase({ planned_exercises: { error: { message: "x" } } });
  await expect(movePlanned({ id: "a", sort_order: 1 }, { id: "b", sort_order: 2 })).rejects.toThrow("x");
});
