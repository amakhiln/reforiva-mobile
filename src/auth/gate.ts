import { gate as setupGate, type IntakeStatus } from "@/lib/intake";

export type Gate = { kind: "wait" } | { kind: "stay" } | { kind: "go"; to: "/login" | "/" | "/welcome" };

type Input = {
  signedIn: boolean;
  sessionLoading: boolean;
  /** undefined while loading, null when the user has no setup row */
  intake: { status: IntakeStatus } | null | undefined;
  intakeFailed: boolean;
  /** first route segment, for example "(tabs)", "(auth)", "welcome" */
  first: string;
};

const LINK_SCREENS = new Set(["auth", "reset-password"]);

/** Where a user should be right now. Pure, so the redirect rules are testable. */
export function routeGate(i: Input): Gate {
  if (i.sessionLoading) return { kind: "wait" };
  if (!i.signedIn) return i.first === "(auth)" || LINK_SCREENS.has(i.first) ? { kind: "stay" } : { kind: "go", to: "/login" };
  if (LINK_SCREENS.has(i.first)) return { kind: "stay" };
  if (i.intake === undefined && !i.intakeFailed) return { kind: "wait" };
  const needsSetup = setupGate(i.intake ?? null, i.intakeFailed) === "welcome";
  if (needsSetup) return i.first === "welcome" ? { kind: "stay" } : { kind: "go", to: "/welcome" };
  return i.first === "(auth)" ? { kind: "go", to: "/" } : { kind: "stay" };
}
