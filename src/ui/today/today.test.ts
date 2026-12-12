import { greeting } from "./greeting";
import { weekStrip } from "./weekDays";

test("the greeting follows the hour and uses a first name when there is one", () => {
  expect(greeting(6, "Akhil")).toBe("Good morning, Akhil");
  expect(greeting(13, "Akhil")).toBe("Good afternoon, Akhil");
  expect(greeting(19, null)).toBe("Good evening");
  expect(greeting(2, "")).toBe("Good evening");
});

const s = (id: string, day: number, over = {}) => ({ id, name: id, day_of_week: day, is_optional: false, kind: "strength" as const, sort_order: 0, planned_exercises: [], ...over });
const w = (session_id: string, finished: boolean) => ({ id: `w-${session_id}`, session_id, session_name: "", performed_on: "", started_at: "", finished_at: finished ? "x" : null, notes: null });

test("a week of seven days with each day's status", () => {
  const days = weekStrip([s("a", 1), s("b", 2), s("c", 3), s("d", 5)], [w("a", true)], [{ id: "k", session_id: "b", session_name: "b", skipped_on: "", reason: null }], 3);
  expect(days.map((d) => d.status)).toEqual(["done", "skipped", "today", "rest", "planned", "rest", "rest"]);
  expect(days.map((d) => d.label)).toEqual(["M", "T", "W", "T", "F", "S", "S"]);
});

test("a past planned day with no workout is missed, and a started but unfinished one is not done", () => {
  const days = weekStrip([s("a", 1), s("b", 2)], [w("b", false)], [], 4);
  expect(days[0].status).toBe("missed");
  expect(days[1].status).toBe("missed");
});

test("optional sessions never make a day count as planned", () => {
  const days = weekStrip([s("a", 3, { is_optional: true })], [], [], 1);
  expect(days[2].status).toBe("rest");
});

test("a day with two sessions is done only when both are", () => {
  const two = [s("a", 1), s("b", 1)];
  expect(weekStrip(two, [w("a", true)], [], 3)[0].status).toBe("missed");
  expect(weekStrip(two, [w("a", true), w("b", true)], [], 3)[0].status).toBe("done");
});

test("each day has a spoken label", () => {
  const days = weekStrip([s("a", 1), s("c", 3)], [w("a", true)], [], 3);
  expect(days[0].spoken).toBe("Monday, done");
  expect(days[2].spoken).toBe("Wednesday, today");
});
