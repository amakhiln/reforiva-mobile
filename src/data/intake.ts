import { getSupabase } from "@/data/client";
import { planAnswersChanged } from "@/lib/huddle";
import { mergeProfile, nutritionRow, type Answers, type IntakeRow, type IntakeStatus, type SavedProfile, type StepId } from "@/lib/intake";

export type SetupState = { status: IntakeStatus | null; step: StepId; answers: Answers; hasProfile: boolean };
export type Next = { status: IntakeStatus; step: StepId; answers: Answers };

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

export async function loadSetup(): Promise<SetupState> {
  const sb = getSupabase();
  const [intake, profile] = await Promise.all([
    sb.from("intake_profile").select("status,step,answers").maybeSingle(),
    sb.from("nutrition_profile").select("birth_year,sex,height_cm,weight_kg,goal,diet,see_professional").maybeSingle(),
  ]);
  fail(intake.error);
  fail(profile.error);
  const row = intake.data as IntakeRow | null;
  const answers = mergeProfile(row?.answers ?? {}, profile.data as SavedProfile | null, row?.status === "completed");
  return { status: row?.status ?? null, step: (row?.step as StepId | undefined) ?? "hello", answers, hasProfile: profile.data !== null };
}

/** Saves the setup row. A plan waiting for approval was built from the old answers, so it is retired first: if that fails, nothing is saved. */
export async function saveSetup(userId: string | null, before: Answers, next: Next): Promise<void> {
  if (!userId) throw new Error("You’re signed out. Please sign in again.");
  const sb = getSupabase();
  const at = new Date().toISOString();
  if (planAnswersChanged(before, next.answers)) {
    const retired = await sb.from("agent_proposals").update({ status: "rejected", decided_at: at }).eq("kind", "new_plan").eq("status", "pending");
    fail(retired.error);
  }
  const { error } = await sb
    .from("intake_profile")
    .upsert({ user_id: userId, ...next, updated_at: at, ...(next.status === "completed" ? { completed_at: at } : {}) }, { onConflict: "user_id" });
  fail(error);
}

/** The nutrition screen's safety switch is turned on as soon as the health check says so, whatever happens next. */
export async function flagProfile(userId: string): Promise<void> {
  const { error } = await getSupabase().from("nutrition_profile").update({ see_professional: true }).eq("user_id", userId);
  fail(error);
}

/** Passes the answers on to the nutrition profile; skipped body fields leave an existing profile alone. */
export async function syncProfile(userId: string, a: Answers): Promise<boolean> {
  const row = nutritionRow(a);
  if (!row) {
    if (a.see_professional) await flagProfile(userId);
    return false;
  }
  const { error } = await getSupabase().from("nutrition_profile").upsert({ user_id: userId, ...row, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  fail(error);
  return true;
}

/** What was typed to Via goes too. */
async function removeViaChat() {
  const chat = await getSupabase().from("coach_messages").delete().eq("agent", "via");
  fail(chat.error);
}

/** Under 18: no answer is kept, and neither is anything typed to Via. */
export async function endForMinor(userId: string | null, before: Answers): Promise<void> {
  await removeViaChat();
  await saveSetup(userId, before, { status: "skipped", step: "hello", answers: {} });
}

/** Even a completed setup starts over. */
export async function deleteAnswers(userId: string | null, before: Answers): Promise<void> {
  await removeViaChat();
  await saveSetup(userId, before, { status: "skipped", step: "hello", answers: {} });
}
