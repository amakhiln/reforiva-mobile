import { fakeSupabase } from "@/testing/fakeSupabase";
import { startWorkout } from "./workouts";

let mockFake = fakeSupabase();
jest.mock("@/data/client", () => ({ getSupabase: () => mockFake.client }));

test("startWorkout sends the session and today's date, and returns the bundle", async () => {
  const bundle = { workout: { id: "w1" }, items: [], previous: [] };
  mockFake = fakeSupabase({}, { start_workout: { data: bundle } });
  expect(await startWorkout("s1")).toBe(bundle);
  const call = mockFake.calls.find((c) => c.rpc === "start_workout");
  expect(call?.args[0]).toEqual({ p_session_id: "s1", p_performed_on: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
});

test("startWorkout throws on an error or an empty answer", async () => {
  mockFake = fakeSupabase({}, { start_workout: { error: { message: "nope" } } });
  await expect(startWorkout("s1")).rejects.toThrow("nope");
  mockFake = fakeSupabase({}, { start_workout: { data: null } });
  await expect(startWorkout("s1")).rejects.toThrow("Could not start workout");
});
