import { DAY_NAMES } from "@/lib/dates";
import { skipFor, type Skip } from "@/lib/skips";
import type { ProgramSession, Workout } from "@/lib/types";

export type DayStatus = "done" | "today" | "planned" | "skipped" | "missed" | "rest";
export type StripDay = { day: number; label: string; status: DayStatus; spoken: string };

const SPOKEN: Record<DayStatus, string> = { done: "done", today: "today", planned: "planned", skipped: "skipped", missed: "missed", rest: "rest day" };

/** Monday to Sunday, each with one status. Optional sessions are extras and never make a day count as planned. */
export function weekStrip(sessions: ProgramSession[], workouts: Workout[], skips: Skip[] | null, today: number): StripDay[] {
  const finished = new Set(workouts.filter((w) => w.finished_at && w.session_id).map((w) => w.session_id));
  return DAY_NAMES.map((name, i) => {
    const day = i + 1;
    const planned = sessions.filter((s) => s.day_of_week === day && !s.is_optional);
    let status: DayStatus;
    if (planned.length === 0) status = "rest";
    else if (planned.every((s) => finished.has(s.id))) status = "done";
    else if (skips && planned.some((s) => !finished.has(s.id) && skipFor(skips, s))) status = "skipped";
    else status = day < today ? "missed" : day === today ? "today" : "planned";
    return { day, label: name[0], status, spoken: `${name}, ${SPOKEN[status]}` };
  });
}
