import { fireEvent, render, screen } from "@testing-library/react-native";
import { DeleteAccountScreen } from "./DeleteAccountScreen";

const mockDelete = jest.fn();
jest.mock("@/data/account", () => ({ deleteMyAccount: (...a: unknown[]) => mockDelete(...a) }));

beforeEach(() => mockDelete.mockReset());

test("the button stays off until the word DELETE is typed", async () => {
  await render(<DeleteAccountScreen />);
  await fireEvent.press(screen.getByRole("button", { name: "Delete my account" }));
  expect(mockDelete).not.toHaveBeenCalled();
  await fireEvent.changeText(screen.getByLabelText("Type DELETE to confirm"), "DELETE");
  await fireEvent.press(screen.getByRole("button", { name: "Delete my account" }));
  expect(mockDelete).toHaveBeenCalledTimes(1);
});

test("a double tap sends one request, and a failure is shown", async () => {
  let fail!: (e: Error) => void;
  mockDelete.mockReturnValue(new Promise((_, r) => (fail = r)));
  await render(<DeleteAccountScreen />);
  await fireEvent.changeText(screen.getByLabelText("Type DELETE to confirm"), "DELETE");
  await fireEvent.press(screen.getByRole("button", { name: "Delete my account" }));
  await fireEvent.press(screen.getByRole("button", { name: "Delete my account" }));
  expect(mockDelete).toHaveBeenCalledTimes(1);
  fail(new Error("Could not delete"));
  expect(await screen.findByText("Could not delete")).toBeTruthy();
});
