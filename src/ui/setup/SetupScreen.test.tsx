import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { SetupScreen } from "./SetupScreen";

const mockReplace = jest.fn();
const mockLoad = jest.fn();
const mockSave = jest.fn();
const mockMinor = jest.fn();
const mockSync = jest.fn();

jest.mock("expo-router", () => ({ useRouter: () => ({ replace: mockReplace, back: jest.fn() }) }));
jest.mock("@/auth/SessionProvider", () => ({ useSession: () => ({ session: { user: { id: "u1" } } }) }));
jest.mock("@/via/ViaAvatar", () => ({ ViaAvatar: () => null }));
jest.mock("@/data/intake", () => ({
  loadSetup: () => mockLoad(),
  saveSetup: (...a: unknown[]) => mockSave(...a),
  endForMinor: (...a: unknown[]) => mockMinor(...a),
  deleteAnswers: jest.fn(),
  syncProfile: (...a: unknown[]) => mockSync(...a),
  flagProfile: jest.fn(),
}));

const fresh = { status: null, step: "hello", answers: {}, hasProfile: false };
beforeEach(() => {
  [mockReplace, mockLoad, mockSave, mockMinor, mockSync].forEach((f) => f.mockReset());
  mockSave.mockResolvedValue(undefined);
  mockSync.mockResolvedValue(true);
  mockLoad.mockResolvedValue(fresh);
});

test("a new user sees Hi, then the introduction, then starts with the name question; the start is saved", async () => {
  await render(<SetupScreen />);
  expect(await screen.findByText("Hi, I’m Via")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Continue to the introduction" }));
  expect(await screen.findByText("Let’s get to know you")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Let’s start" }));
  expect(await screen.findByText("What should I call you?")).toBeTruthy();
  expect(mockSave).toHaveBeenCalledWith("u1", {}, { status: "in_progress", step: "name", answers: {} });
});

test("Not now saves setup as skipped and leaves for Today", async () => {
  await render(<SetupScreen />);
  await fireEvent.press(await screen.findByRole("button", { name: "Continue to the introduction" }));
  await fireEvent.press(await screen.findByRole("button", { name: "Not now" }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
  expect(mockSave).toHaveBeenCalledWith("u1", {}, expect.objectContaining({ status: "skipped" }));
});

test("a birth year under 18 keeps nothing and says why", async () => {
  mockLoad.mockResolvedValue({ status: "in_progress", step: "birth_year", answers: {}, hasProfile: false });
  await render(<SetupScreen />);
  await fireEvent.changeText(await screen.findByLabelText("Year of birth"), String(new Date().getFullYear() - 10));
  await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
  expect(await screen.findByText(/Setup is for adults/)).toBeTruthy();
  expect(mockMinor).toHaveBeenCalledTimes(1);
  expect(mockSave).not.toHaveBeenCalled();
});

test("the health check needs every line answered; a yes to the heart line says to see a doctor", async () => {
  mockLoad.mockResolvedValue({ status: "in_progress", step: "health", answers: { birth_year: 1990 }, hasProfile: false });
  await render(<SetupScreen />);
  await fireEvent.press(await screen.findByRole("button", { name: "Continue" }));
  expect(await screen.findByText("Answer each line to continue.")).toBeTruthy();
  expect(mockSave).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("button", { name: "None of these" }));
  await fireEvent.press(screen.getAllByRole("button", { name: "Yes" })[0]);
  for (const no of screen.getAllByRole("button", { name: "No" }).slice(1)) await fireEvent.press(no);
  expect(await screen.findByText(/check with a doctor/)).toBeTruthy();
});

test("only the result of the health check is saved, never which line was ticked", async () => {
  mockLoad.mockResolvedValue({ status: "in_progress", step: "health", answers: { birth_year: 1990 }, hasProfile: false });
  await render(<SetupScreen />);
  await fireEvent.press(await screen.findByRole("button", { name: "None of these" }));
  await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
  await waitFor(() => expect(mockSave).toHaveBeenCalled());
  const saved = mockSave.mock.calls[0][2];
  expect(saved.answers).toEqual({ birth_year: 1990, training_caution: false, see_professional: false });
  expect(JSON.stringify(saved)).not.toMatch(/"a"|heart/i);
});

test("a failed save shows why and stays on the question", async () => {
  mockLoad.mockResolvedValue({ status: "in_progress", step: "name", answers: {}, hasProfile: false });
  mockSave.mockRejectedValue(new Error("Network request failed"));
  await render(<SetupScreen />);
  await fireEvent.press(await screen.findByRole("button", { name: "Continue" }));
  expect(await screen.findByText(/Couldn’t save: Network request failed/)).toBeTruthy();
  expect(screen.getByText("What should I call you?")).toBeTruthy();
});

test("a load failure offers a retry and Today", async () => {
  mockLoad.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(fresh);
  await render(<SetupScreen />);
  expect(await screen.findByText(/offline/)).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Hi, I’m Via")).toBeTruthy();
});
