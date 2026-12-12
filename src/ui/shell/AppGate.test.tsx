import { act, render, screen, waitFor } from "@testing-library/react-native";
import { announceSetup } from "@/auth/setupStatus";
import { AppGate } from "./AppGate";

const mockReplace = jest.fn();
let mockSegments: string[] = ["(tabs)"];
let mockSession = { session: { user: { id: "u1" } } as unknown, loading: false };
const mockLoadIntake = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: mockReplace }),
  useSegments: () => mockSegments,
  Stack: () => null,
}));
jest.mock("@/auth/SessionProvider", () => ({ useSession: () => mockSession }));
jest.mock("@/data/profile", () => ({ loadIntake: () => mockLoadIntake() }));

beforeEach(() => {
  mockReplace.mockReset();
  mockLoadIntake.mockReset();
  mockSegments = ["(tabs)"];
  mockSession = { session: { user: { id: "u1" } }, loading: false };
});

test("while the session loads, a spinner shows, never a blank screen", async () => {
  mockSession = { session: null, loading: true };
  await render(<AppGate />);
  expect(screen.getByLabelText("Loading")).toBeTruthy();
  expect(mockReplace).not.toHaveBeenCalled();
});

test("signed out is sent to sign-in", async () => {
  mockSession = { session: null, loading: false };
  await render(<AppGate />);
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/login"));
});

test("signed in with no setup row is sent to welcome", async () => {
  mockLoadIntake.mockResolvedValue({ row: null, failed: false });
  await render(<AppGate />);
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/welcome"));
});

test("signed in with setup done stays where it is", async () => {
  mockLoadIntake.mockResolvedValue({ row: { status: "completed" }, failed: false });
  await render(<AppGate />);
  await waitFor(() => expect(mockLoadIntake).toHaveBeenCalled());
  expect(mockReplace).not.toHaveBeenCalled();
});

test("after setup finishes, leaving for Today is not sent back to welcome by a stale answer", async () => {
  mockSegments = ["welcome"];
  mockLoadIntake.mockResolvedValue({ row: null, failed: false });
  const { rerender } = await render(<AppGate />);
  await waitFor(() => expect(mockLoadIntake).toHaveBeenCalled());
  await act(async () => announceSetup({ status: "completed" }));
  mockSegments = ["(tabs)"];
  await rerender(<AppGate />);
  await act(async () => {});
  expect(mockReplace).not.toHaveBeenCalledWith("/welcome");
});

test("the launch splash covers the first load", async () => {
  mockSession = { session: null, loading: true };
  await render(<AppGate />);
  expect(screen.getByTestId("launch-splash", { includeHiddenElements: true })).toBeTruthy();
});
