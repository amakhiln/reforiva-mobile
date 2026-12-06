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
  mockParams = {};
});

async function fill(email = "a@x.com", password = "longenough1") {
  await fireEvent.changeText(screen.getByLabelText("Email"), email);
  await fireEvent.changeText(screen.getByLabelText("Password"), password);
}

test("an unconfirmed address shows the confirm message and a resend button", async () => {
  mockSignIn.mockResolvedValue({ ok: false, unconfirmed: true, message: "Confirm your email first: open the link." });
  await render(<LoginScreen />);
  await fill();
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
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
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
  expect(mockSignIn).toHaveBeenCalledTimes(1);
  done({ ok: true });
});

test("forgot password asks for the email only and shows the neutral answer", async () => {
  mockReset.mockResolvedValue("If an account exists for a@x.com, we’ve sent a link to set a new password. Check spam too.");
  await render(<LoginScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Forgot password?" }));
  expect(screen.queryByLabelText("Password")).toBeNull();
  await fireEvent.changeText(screen.getByLabelText("Email"), "a@x.com");
  await fireEvent.press(screen.getByRole("button", { name: "Send reset link" }));
  expect(await screen.findByText(/If an account exists for a@x.com/)).toBeTruthy();
});

test("a failed link from an email shows why", async () => {
  mockParams = { error: "reset" };
  await render(<LoginScreen />);
  expect(screen.getByText(/reset link didn’t work/)).toBeTruthy();
});
