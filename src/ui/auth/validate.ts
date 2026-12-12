import { PASSWORD_MIN } from "@/lib/auth";

/** A light check that the text looks like an email. The server is the real judge; this just saves a round trip. */
export function emailProblem(email: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ? null : "Enter a valid email address.";
}

export const passwordLongEnough = (password: string) => password.length >= PASSWORD_MIN;
