import * as Linking from "expo-linking";
import { getSupabase } from "@/data/client";
import { emailLink, passwordProblem } from "@/lib/auth";

export type SignInResult = { ok: true } | { ok: false; unconfirmed: boolean; message: string };

export async function signIn(email: string, password: string): Promise<SignInResult> {
  const { error } = await getSupabase().auth.signInWithPassword({ email, password });
  if (!error) return { ok: true };
  if (error.code === "email_not_confirmed") {
    return { ok: false, unconfirmed: true, message: "Confirm your email first: open the link we sent you, or ask for a new one." };
  }
  return { ok: false, unconfirmed: false, message: error.message };
}

/** The same message for a new address and one that already has an account: Supabase hides which it is, and so do we. */
export async function signUp(email: string, password: string): Promise<{ signedIn: boolean; message: string }> {
  const problem = passwordProblem(password, password);
  if (problem) throw new Error(problem);
  const { data, error } = await getSupabase().auth.signUp({ email, password, options: { emailRedirectTo: Linking.createURL("auth/confirm") } });
  if (error) throw error;
  if (data.session) return { signedIn: true, message: "" };
  return {
    signedIn: false,
    message: `If ${email} is new here, we’ve sent a confirmation link: open it to finish creating your account, and check spam too. Already have an account? Sign in, or use “Forgot password?”.`,
  };
}

export async function resendConfirmation(email: string): Promise<string> {
  const { error } = await getSupabase().auth.resend({ type: "signup", email, options: { emailRedirectTo: Linking.createURL("auth/confirm") } });
  if (error) throw error;
  return "If that address still needs confirming, a new link is on its way.";
}

export async function requestReset(email: string): Promise<string> {
  const { error } = await getSupabase().auth.resetPasswordForEmail(email);
  if (error) throw error;
  return `If an account exists for ${email}, we’ve sent a link to set a new password. Check spam too.`;
}

/** Verifies the token hash from an email link and returns the place to go next (a path in this app). */
export async function confirmLink(tokenHash: string | null, type: string | null): Promise<string> {
  const link = emailLink(type);
  if (tokenHash && link) {
    const { error } = await getSupabase().auth.verifyOtp({ type: link.type, token_hash: tokenHash });
    if (!error) return link.ok;
  }
  return link?.failed ?? "/login?error=confirmation";
}

export async function updatePassword(password: string, again: string): Promise<void> {
  const problem = passwordProblem(password, again);
  if (problem) throw new Error(problem);
  const auth = getSupabase().auth;
  const { error } = await auth.updateUser({ password });
  if (error) throw error;
  await auth.signOut({ scope: "others" });
}
