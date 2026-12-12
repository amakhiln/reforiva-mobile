import { getSupabase } from "@/data/client";
import type { IntakeStatus } from "@/lib/intake";

export type IntakeRow = { status: IntakeStatus };

/** The user's setup row. A failed read is reported, not thrown, so it never locks anyone out (as on web). */
export async function loadIntake(): Promise<{ row: IntakeRow | null; failed: boolean }> {
  const { data, error } = await getSupabase().from("intake_profile").select("status").maybeSingle();
  return { row: (data as IntakeRow | null) ?? null, failed: Boolean(error) };
}

/** The first word of the name given in setup, or null. A failed read is just no name. */
export async function loadFirstName(): Promise<string | null> {
  const { data, error } = await getSupabase().from("intake_profile").select("answers").maybeSingle();
  if (error) return null;
  const name = (data as { answers?: { name?: string } } | null)?.answers?.name;
  return name?.trim().split(/\s+/)[0] || null;
}
