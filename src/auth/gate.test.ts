import { routeGate } from "./gate";

const base = { signedIn: true, sessionLoading: false, intake: { status: "completed" as const }, intakeFailed: false, first: "(tabs)" };

test("while the session or setup is still loading, wait", () => {
  expect(routeGate({ ...base, sessionLoading: true })).toEqual({ kind: "wait" });
  expect(routeGate({ ...base, intake: undefined })).toEqual({ kind: "wait" });
});

test("signed out goes to sign-in, except on the auth screens", () => {
  expect(routeGate({ ...base, signedIn: false, first: "(tabs)" })).toEqual({ kind: "go", to: "/login" });
  expect(routeGate({ ...base, signedIn: false, first: "(auth)" })).toEqual({ kind: "stay" });
  expect(routeGate({ ...base, signedIn: false, first: "auth" })).toEqual({ kind: "stay" });
});

test("a signed-in user on the sign-in screen is sent on", () => {
  expect(routeGate({ ...base, first: "(auth)" })).toEqual({ kind: "go", to: "/" });
  expect(routeGate({ ...base, first: "(auth)", intake: null })).toEqual({ kind: "go", to: "/welcome" });
});

test("the link screens work while signed in, before setup", () => {
  expect(routeGate({ ...base, intake: null, first: "reset-password" })).toEqual({ kind: "stay" });
  expect(routeGate({ ...base, intake: null, first: "auth" })).toEqual({ kind: "stay" });
});

test("no setup row, or setup in progress, goes to welcome", () => {
  expect(routeGate({ ...base, intake: null })).toEqual({ kind: "go", to: "/welcome" });
  expect(routeGate({ ...base, intake: { status: "in_progress" } })).toEqual({ kind: "go", to: "/welcome" });
  expect(routeGate({ ...base, intake: null, first: "welcome" })).toEqual({ kind: "stay" });
});

test("skipped and completed setup go to the tabs; a failed read never redirects", () => {
  expect(routeGate({ ...base, intake: { status: "skipped" } })).toEqual({ kind: "stay" });
  expect(routeGate({ ...base, intake: null, intakeFailed: true })).toEqual({ kind: "stay" });
});
