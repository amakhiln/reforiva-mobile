import { getSupabase } from "@/data/client";
import { localISO } from "@/lib/dates";
import type { PersonalRecord, WeekRow } from "@/lib/types";

export const PROGRESS_WEEKS = 12;

export async function loadProgress(): Promise<{ weeks: WeekRow[]; records: PersonalRecord[]; recentSince: string }> {
  const sb = getSupabase();
  const today = new Date();
  const since = new Date(today);
  since.setDate(today.getDate() - 14);
  const [w, r] = await Promise.all([sb.rpc("weekly_summary", { p_weeks: PROGRESS_WEEKS, p_today: localISO(today) }), sb.rpc("personal_records")]);
  if (w.error) throw new Error(w.error.message);
  if (r.error) throw new Error(r.error.message);
  return {
    weeks: (w.data ?? []) as WeekRow[],
    records: ((r.data ?? []) as PersonalRecord[]).sort((a, b) => b.performed_on.localeCompare(a.performed_on)),
    recentSince: localISO(since),
  };
}
