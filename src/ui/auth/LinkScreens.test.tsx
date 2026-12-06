import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { ConfirmScreen } from "./ConfirmScreen";
import { ResetPasswordScreen } from "./ResetPasswordScreen";

const mockConfirm = jest.fn();
const mockUpdate = jest.fn();
const mockReplace = jest.fn();
let mockParams: Record<string, string> = {};

jest.mock("@/data/auth", () => ({
  confirmLink: (...a: unknown[]) => mockConfirm(...a),
  updatePassword: (...a: unknown[]) => mockUpdate(...a),
}));
jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: mockReplace }),
  useLocalSearchParams: () => mockParams,
}));

beforeEach(() => {
  [mockConfirm, mockUpdate, mockReplace].forEach((f) => f.mockReset());
  mockParams = {};
});

test("the confirm link is verified once and sends the user where the link says", async () => {
  mockParams = { token_hash: "abc", type: "recovery" };
  mockConfirm.mockResolvedValue("/reset-password");
  await render(<ConfirmScreen />);
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/reset-password"));
  expect(mockConfirm).toHaveBeenCalledTimes(1);
  expect(mockConfirm).toHaveBeenCalledWith("abc", "recovery");
});

test("a mismatch shows the problem and sends nothing; a match saves and goes home", async () => {
  mockUpdate.mockRejectedValueOnce(new Error("The two passwords don’t match.")).mockResolvedValueOnce(undefined);
  await render(<ResetPasswordScreen />);
  await fireEvent.changeText(screen.getByLabelText("New password"), "longenough1");
  await fireEvent.changeText(screen.getByLabelText("Repeat new password"), "different11");
  await fireEvent.press(screen.getByRole("button", { name: "Save password" }));
  expect(await screen.findByText(/don’t match/)).toBeTruthy();
  expect(mockReplace).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText("Repeat new password"), "longenough1");
  await fireEvent.press(screen.getByRole("button", { name: "Save password" }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
});
