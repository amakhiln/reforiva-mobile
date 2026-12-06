import { getSupabase } from "@/data/client";
import type { IntakeStatus } from "@/lib/intake";

export type IntakeRow = { status: IntakeStatus };

/** The user's setup row. A failed read is reported, not thrown, so it never locks anyone out (as on web). */
export async function loadIntake(): Promise<{ row: IntakeRow | null; failed: boolean }> {
  const { data, error } = await getSupabase().from("intake_profile").select("status").maybeSingle();
  return { row: (data as IntakeRow | null) ?? null, failed: Boolean(error) };
}
