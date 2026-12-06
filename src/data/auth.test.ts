import { confirmLink, requestReset, signIn, signUp, updatePassword } from "./auth";

const mockAuth = {
  signInWithPassword: jest.fn(),
  signUp: jest.fn(),
  resetPasswordForEmail: jest.fn(),
  verifyOtp: jest.fn(),
  updateUser: jest.fn(),
  signOut: jest.fn(),
};
jest.mock("@/data/client", () => ({ getSupabase: () => ({ auth: mockAuth }) }));
jest.mock("expo-linking", () => ({ createURL: (p: string) => `reforvia://${p}` }));

beforeEach(() => {
  Object.values(mockAuth).forEach((f) => f.mockReset());
  mockAuth.signOut.mockResolvedValue({ error: null });
});

test("confirmLink verifies the token hash and returns the fixed place for a recovery link", async () => {
  mockAuth.verifyOtp.mockResolvedValue({ error: null });
  expect(await confirmLink("abc", "recovery")).toBe("/reset-password");
  expect(mockAuth.verifyOtp).toHaveBeenCalledWith({ token_hash: "abc", type: "recovery" });
});

test("confirmLink sends a failed or unknown link to the sign-in screen with a reason", async () => {
  mockAuth.verifyOtp.mockResolvedValue({ error: new Error("expired") });
  expect(await confirmLink("abc", "recovery")).toBe("/login?error=reset");
  expect(await confirmLink("abc", "bogus")).toBe("/login?error=confirmation");
  expect(await confirmLink(null, "email")).toBe("/login?error=confirmation");
});

test("sign-up says the same thing for a new and an already registered address", async () => {
  mockAuth.signUp.mockResolvedValue({ data: { session: null }, error: null });
  const first = await signUp("new@x.com", "longenough1");
  const second = await signUp("old@x.com", "longenough1");
  expect(first.signedIn).toBe(false);
  expect(first.message).toContain("new@x.com");
  expect(second.message).toBe(first.message.replace("new@x.com", "old@x.com"));
});

test("sign-up refuses a short password before any request", async () => {
  await expect(signUp("a@x.com", "short")).rejects.toThrow(/at least 8/);
  expect(mockAuth.signUp).not.toHaveBeenCalled();
});

test("an unconfirmed email is reported as such, not as a generic failure", async () => {
  mockAuth.signInWithPassword.mockResolvedValue({ error: { code: "email_not_confirmed", message: "x" } });
  expect(await signIn("a@x.com", "longenough1")).toEqual({ ok: false, unconfirmed: true, message: expect.stringMatching(/confirm your email/i) });
});

test("a wrong password returns the server message", async () => {
  mockAuth.signInWithPassword.mockResolvedValue({ error: { code: "invalid_credentials", message: "Invalid login credentials" } });
  expect(await signIn("a@x.com", "nope")).toEqual({ ok: false, unconfirmed: false, message: "Invalid login credentials" });
});

test("requestReset gives the same answer whether or not the address has an account", async () => {
  mockAuth.resetPasswordForEmail.mockResolvedValue({ error: null });
  expect(await requestReset("a@x.com")).toContain("If an account exists");
});

test("short or mismatched new passwords are rejected before any request", async () => {
  await expect(updatePassword("short", "short")).rejects.toThrow(/at least 8/);
  await expect(updatePassword("longenough1", "different11")).rejects.toThrow(/don’t match/);
  expect(mockAuth.updateUser).not.toHaveBeenCalled();
});

test("a new password signs the other devices out", async () => {
  mockAuth.updateUser.mockResolvedValue({ error: null });
  await updatePassword("longenough1", "longenough1");
  expect(mockAuth.updateUser).toHaveBeenCalledWith({ password: "longenough1" });
  expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: "others" });
});
