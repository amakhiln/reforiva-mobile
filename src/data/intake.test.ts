import { fakeSupabase } from "@/testing/fakeSupabase";
import { deleteAnswers, endForMinor, loadSetup, saveSetup, syncProfile } from "./intake";

let mockFake = fakeSupabase();
jest.mock("@/data/client", () => ({ getSupabase: () => mockFake.client }));

const ops = (table: string, op: string) => mockFake.calls.filter((c) => c.table === table && c.op === op);

test("loadSetup returns the saved row merged with the nutrition profile", async () => {
  mockFake = fakeSupabase({
    intake_profile: { data: { status: "in_progress", step: "goal", answers: { name: "A" } } },
    nutrition_profile: { data: { birth_year: 1990, sex: "male", height_cm: "180", weight_kg: "80", goal: "gain", diet: "any", see_professional: false } },
  });
  const s = await loadSetup();
  expect(s.status).toBe("in_progress");
  expect(s.answers).toMatchObject({ name: "A", birth_year: 1990, height_cm: 180, weight_kg: 80 });
  expect(s.hasProfile).toBe(true);
});

test("loadSetup with no rows starts at hello with nothing", async () => {
  mockFake = fakeSupabase({ intake_profile: { data: null }, nutrition_profile: { data: null } });
  const s = await loadSetup();
  expect(s).toMatchObject({ status: null, step: "hello", answers: {}, hasProfile: false });
});

test("saveSetup upserts the row for this user, and stamps completed_at only when completed", async () => {
  mockFake = fakeSupabase({ intake_profile: {}, agent_proposals: {} });
  await saveSetup("u1", {}, { status: "in_progress", step: "goal", answers: { name: "A" } });
  await saveSetup("u1", { name: "A" }, { status: "completed", step: "done", answers: { name: "A" } });
  const rows = ops("intake_profile", "upsert").map((c) => c.args[0] as Record<string, unknown>);
  expect(rows[0]).toMatchObject({ user_id: "u1", status: "in_progress", step: "goal" });
  expect(rows[0]).not.toHaveProperty("completed_at");
  expect(rows[1]).toHaveProperty("completed_at");
  expect(ops("intake_profile", "upsert")[0].args[1]).toEqual({ onConflict: "user_id" });
});

test("a change to a plan-shaping answer retires a waiting new-plan card first; no change leaves it", async () => {
  mockFake = fakeSupabase({ intake_profile: {}, agent_proposals: {} });
  await saveSetup("u1", { goal: "muscle" }, { status: "in_progress", step: "goal", answers: { goal: "fat_loss" } });
  expect(ops("agent_proposals", "update")[0].args[0]).toMatchObject({ status: "rejected" });
  mockFake = fakeSupabase({ intake_profile: {}, agent_proposals: {} });
  await saveSetup("u1", { goal: "muscle" }, { status: "in_progress", step: "goal", answers: { goal: "muscle" } });
  expect(ops("agent_proposals", "update")).toHaveLength(0);
});

test("if retiring the card fails, nothing is saved", async () => {
  mockFake = fakeSupabase({ intake_profile: {}, agent_proposals: { error: { message: "no" } } });
  await expect(saveSetup("u1", { goal: "muscle" }, { status: "in_progress", step: "goal", answers: { goal: "fat_loss" } })).rejects.toThrow("no");
  expect(ops("intake_profile", "upsert")).toHaveLength(0);
});

test("saveSetup refuses when signed out", async () => {
  mockFake = fakeSupabase();
  await expect(saveSetup(null, {}, { status: "in_progress", step: "hello", answers: {} })).rejects.toThrow(/signed out/i);
});

test("syncProfile writes the nutrition row, or only flags it when body details were skipped", async () => {
  mockFake = fakeSupabase({ nutrition_profile: {} });
  await syncProfile("u1", { birth_year: 1990, sex: "male", height_cm: 180, weight_kg: 80, goal: "muscle" });
  expect(ops("nutrition_profile", "upsert")[0].args[0]).toMatchObject({ user_id: "u1", birth_year: 1990, goal: "gain" });
  mockFake = fakeSupabase({ nutrition_profile: {} });
  await syncProfile("u1", { see_professional: true });
  expect(ops("nutrition_profile", "update")[0].args[0]).toEqual({ see_professional: true });
  expect(ops("nutrition_profile", "upsert")).toHaveLength(0);
});

test("a minor keeps nothing: Via's messages go and the setup is reset to skipped", async () => {
  mockFake = fakeSupabase({ coach_messages: {}, intake_profile: {}, agent_proposals: {} });
  await endForMinor("u1", { birth_year: 2015 });
  expect(ops("coach_messages", "delete")).toHaveLength(1);
  expect(ops("intake_profile", "upsert")[0].args[0]).toMatchObject({ status: "skipped", step: "hello", answers: {} });
});

test("deleteAnswers removes Via's messages and resets the setup", async () => {
  mockFake = fakeSupabase({ coach_messages: {}, intake_profile: {}, agent_proposals: {} });
  await deleteAnswers("u1", { goal: "muscle" });
  expect(ops("coach_messages", "delete")).toHaveLength(1);
  expect(ops("intake_profile", "upsert")[0].args[0]).toMatchObject({ status: "skipped", answers: {} });
});
