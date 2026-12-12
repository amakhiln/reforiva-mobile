import * as Haptics from "expo-haptics";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { LoginScreen } from "./LoginScreen";

const mockSignIn = jest.fn();
const mockSignUp = jest.fn();
const mockResend = jest.fn();
const mockReset = jest.fn();
const mockReplace = jest.fn();
let mockParams: Record<string, string> = {};

jest.mock("@/data/auth", () => ({
  signIn: (...a: unknown[]) => mockSignIn(...a),
  signUp: (...a: unknown[]) => mockSignUp(...a),
  resendConfirmation: (...a: unknown[]) => mockResend(...a),
  requestReset: (...a: unknown[]) => mockReset(...a),
}));
jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: mockReplace }),
  useLocalSearchParams: () => mockParams,
}));

beforeEach(() => {
  [mockSignIn, mockSignUp, mockResend, mockReset, mockReplace].forEach((f) => f.mockReset());
  jest.mocked(Haptics.impactAsync).mockClear();
  jest.mocked(Haptics.notificationAsync).mockClear();
  mockParams = {};
});

async function fill(email = "a@x.com", password = "longenough1") {
  await fireEvent.changeText(screen.getByLabelText("Email"), email);
  await fireEvent.changeText(screen.getByLabelText("Password"), password);
}
const submit = (name = "Sign in") => screen.getByRole("button", { name });

test("the two modes are tabs, and Sign in starts selected", async () => {
  await render(<LoginScreen />);
  expect(screen.getByRole("tab", { name: "Sign in" }).props.accessibilityState.selected).toBe(true);
  expect(screen.getByRole("tab", { name: "Create account" }).props.accessibilityState.selected).toBe(false);
  await fireEvent.press(screen.getByRole("tab", { name: "Create account" }));
  expect(screen.getByRole("tab", { name: "Create account" }).props.accessibilityState.selected).toBe(true);
  expect(screen.getByRole("button", { name: "Create account" })).toBeTruthy();
});

test("an unconfirmed address shows the confirm message and a resend button", async () => {
  mockSignIn.mockResolvedValue({ ok: false, unconfirmed: true, message: "Confirm your email first: open the link." });
  await render(<LoginScreen />);
  await fill();
  await fireEvent.press(submit());
  expect(await screen.findByText(/Confirm your email first/)).toBeTruthy();
  mockResend.mockResolvedValue("If that address still needs confirming, a new link is on its way.");
  await fireEvent.press(screen.getByRole("button", { name: "Resend confirmation email" }));
  expect(mockResend).toHaveBeenCalledWith("a@x.com");
});

test("a second tap while signing in does not send a second request", async () => {
  let done!: (v: unknown) => void;
  mockSignIn.mockReturnValue(new Promise((r) => (done = r)));
  await render(<LoginScreen />);
  await fill();
  await fireEvent.press(submit());
  await fireEvent.press(submit());
  expect(mockSignIn).toHaveBeenCalledTimes(1);
  done({ ok: true });
});

test("an email that is not an email is explained under its field and nothing is sent", async () => {
  await render(<LoginScreen />);
  await fill("not-an-email", "longenough1");
  await fireEvent.press(submit());
  expect(await screen.findByText("Enter a valid email address.")).toBeTruthy();
  expect(mockSignIn).not.toHaveBeenCalled();
});

test("a failed sign-in shows the reason and gives an error tap", async () => {
  mockSignIn.mockResolvedValue({ ok: false, unconfirmed: false, message: "Invalid login credentials" });
  await render(<LoginScreen />);
  await fill();
  await fireEvent.press(submit());
  expect(await screen.findByText("Invalid login credentials")).toBeTruthy();
  expect(Haptics.notificationAsync).toHaveBeenCalledWith("error");
});

test("creating an account shows a live password hint that is met at 8 characters", async () => {
  await render(<LoginScreen />);
  await fireEvent.press(screen.getByRole("tab", { name: "Create account" }));
  expect(screen.getByLabelText("Password needs at least 8 characters")).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText("Password"), "12345678");
  expect(screen.getByLabelText("Password has at least 8 characters")).toBeTruthy();
});

test("the password can be shown and hidden", async () => {
  await render(<LoginScreen />);
  expect(screen.getByLabelText("Password").props.secureTextEntry).toBe(true);
  await fireEvent.press(screen.getByRole("button", { name: "Show password" }));
  expect(screen.getByLabelText("Password").props.secureTextEntry).toBe(false);
  await fireEvent.press(screen.getByRole("button", { name: "Hide password" }));
  expect(screen.getByLabelText("Password").props.secureTextEntry).toBe(true);
});

test("forgot password is its own panel: email only, then a check-your-inbox state with a resend wait", async () => {
  mockReset.mockResolvedValue("If an account exists for a@x.com, we’ve sent a link to set a new password. Check spam too.");
  await render(<LoginScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Forgot password?" }));
  expect(screen.queryByLabelText("Password")).toBeNull();
  await fireEvent.changeText(screen.getByLabelText("Email"), "a@x.com");
  await fireEvent.press(screen.getByRole("button", { name: "Send reset link" }));
  expect(await screen.findByText("Check your inbox")).toBeTruthy();
  expect(screen.getByText(/If an account exists for a@x.com/)).toBeTruthy();
  expect(screen.getByRole("button", { name: /Resend link in/ }).props.accessibilityState.disabled).toBe(true);
  await fireEvent.press(screen.getByRole("button", { name: "Back to sign in" }));
  expect(screen.getByRole("tab", { name: "Sign in" })).toBeTruthy();
});

test("a failed link from an email shows why", async () => {
  mockParams = { error: "reset" };
  await render(<LoginScreen />);
  expect(screen.getByText(/reset link didn’t work/)).toBeTruthy();
});
