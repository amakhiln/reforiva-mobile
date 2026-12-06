import { getSupabase } from "@/data/client";
import { startOfWeekISO } from "@/lib/dates";
import type { Skip } from "@/lib/skips";
import type { ProgramSession, Workout } from "@/lib/types";

export type TodayData = { sessions: ProgramSession[]; workouts: Workout[]; skips: Skip[] | null };

/** The active plan's sessions, this week's workouts and skip marks. Skips are optional: without them the screen still works. */
export async function loadToday(): Promise<TodayData> {
  const sb = getSupabase();
  const { data: programId, error: pErr } = await sb.rpc("ensure_my_program"); // the active plan
  if (pErr) throw new Error(pErr.message);
  if (!programId) throw new Error("No plan found for this account.");

  const [s, w] = await Promise.all([
    sb
      .from("program_sessions")
      .select("id,name,day_of_week,kind,is_optional,sort_order,planned_exercises(count)")
      .eq("program_id", programId)
      .order("day_of_week")
      .order("sort_order"),
    sb.from("workouts").select("*").gte("performed_on", startOfWeekISO()).order("started_at", { ascending: false }),
  ]);
  if (s.error) throw new Error(s.error.message);
  if (w.error) throw new Error(w.error.message);

  const marks = await sb.from("session_skips").select("id,session_id,session_name,skipped_on,reason").gte("skipped_on", startOfWeekISO());
  return {
    sessions: (s.data ?? []) as ProgramSession[],
    workouts: (w.data ?? []) as Workout[],
    skips: marks.error ? null : ((marks.data ?? []) as Skip[]),
  };
}
