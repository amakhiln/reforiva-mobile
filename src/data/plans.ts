import { getSupabase } from "@/data/client";
import { earlierPlans, type EarlierPlan, type PlanListRow } from "@/lib/plans";
import type { parseSetsReps } from "@/lib/repTarget";

export type PlanItem = {
  id: string;
  exercise_id: string;
  sort_order: number;
  planned_sets: number;
  rep_target: string;
  is_timed: boolean;
  exercises: { name: string; main_muscles: string | null; equipment: string | null };
};
export type PlanSession = { id: string; name: string; day_of_week: number; is_optional: boolean; planned_exercises: PlanItem[] };
export type PlanData = { sessions: PlanSession[]; others: EarlierPlan[] };
export type SetsRepsPatch = NonNullable<ReturnType<typeof parseSetsReps>>;

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

export async function loadPlan(): Promise<PlanData> {
  const sb = getSupabase();
  const { data: programId, error: pErr } = await sb.rpc("ensure_my_program"); // the active plan
  fail(pErr);
  if (!programId) return { sessions: [], others: [] };
  const { data, error } = await sb
    .from("program_sessions")
    .select("id,name,day_of_week,is_optional,sort_order,planned_exercises(id,exercise_id,sort_order,planned_sets,rep_target,is_timed,exercises(name,main_muscles,equipment))")
    .eq("program_id", programId)
    .order("day_of_week")
    .order("sort_order");
  fail(error);
  // a separate read: if it fails the plan still shows, just without the other plans
  const all = await sb.from("programs").select("id,name,source,is_active,created_at,program_sessions(day_of_week)").not("user_id", "is", null);
  return {
    sessions: ((data ?? []) as unknown as PlanSession[]).map((s) => ({ ...s, planned_exercises: [...s.planned_exercises].sort((a, b) => a.sort_order - b.sort_order) })),
    others: all.error ? [] : earlierPlans((all.data ?? []) as unknown as PlanListRow[]),
  };
}

/** One database step, so there is never a moment with no plan in use. */
export async function activatePlan(id: string): Promise<void> {
  const { error } = await getSupabase().rpc("activate_program", { p_id: id });
  fail(error);
}

export async function resetToDefault(): Promise<void> {
  const { error } = await getSupabase().rpc("reset_my_program");
  fail(error);
}

export async function savePlanned(id: string, patch: SetsRepsPatch): Promise<void> {
  const { error } = await getSupabase().from("planned_exercises").update(patch).eq("id", id);
  fail(error);
}

export async function removePlanned(id: string): Promise<void> {
  const { error } = await getSupabase().from("planned_exercises").delete().eq("id", id);
  fail(error);
}

export async function movePlanned(a: { id: string; sort_order: number }, b: { id: string; sort_order: number }): Promise<void> {
  const sb = getSupabase();
  const [r1, r2] = await Promise.all([
    sb.from("planned_exercises").update({ sort_order: b.sort_order }).eq("id", a.id),
    sb.from("planned_exercises").update({ sort_order: a.sort_order }).eq("id", b.id),
  ]);
  fail(r1.error ?? r2.error);
}
