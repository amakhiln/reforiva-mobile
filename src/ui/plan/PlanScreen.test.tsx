import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { PlanScreen } from "./PlanScreen";

const mockLoad = jest.fn();
const mockActivate = jest.fn();
const mockSave = jest.fn();
const mockRemove = jest.fn();
const mockMove = jest.fn();
const mockReset = jest.fn();

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  return { useFocusEffect: (cb: () => void) => useEffect(cb, [cb]), Link: ({ children }: { children: unknown }) => children };
});
jest.mock("@/data/plans", () => ({
  loadPlan: () => mockLoad(),
  activatePlan: (...a: unknown[]) => mockActivate(...a),
  savePlanned: (...a: unknown[]) => mockSave(...a),
  removePlanned: (...a: unknown[]) => mockRemove(...a),
  movePlanned: (...a: unknown[]) => mockMove(...a),
  resetToDefault: () => mockReset(),
}));

const item = (id: string, name: string, sort: number) => ({ id, exercise_id: `e-${id}`, sort_order: sort, planned_sets: 3, rep_target: "8–12", is_timed: false, exercises: { name, main_muscles: null, equipment: null } });
const plan = (over = {}) => ({
  sessions: [{ id: "s1", name: "Upper A", day_of_week: 1, is_optional: false, planned_exercises: [item("a", "Bench Press", 1), item("b", "Row", 2)] }],
  others: [{ id: "p2", name: "Older plan", from: "Default program", days: "3 days · Mon, Wed, Fri", created_at: "2026-01-01T00:00:00Z" }],
  ...over,
});

beforeEach(() => {
  [mockLoad, mockActivate, mockSave, mockRemove, mockMove, mockReset].forEach((f) => f.mockReset());
  mockLoad.mockResolvedValue(plan());
});

async function openSession() {
  await fireEvent.press(await screen.findByRole("button", { name: /Upper A/ }));
}

test("switching to another plan asks first, then sends one request even on a double tap", async () => {
  let done!: () => void;
  mockActivate.mockReturnValue(new Promise<void>((r) => (done = r)));
  await render(<PlanScreen />);
  await fireEvent.press(await screen.findByRole("button", { name: "Use this plan" }));
  expect(mockActivate).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("button", { name: "Switch" }));
  await fireEvent.press(screen.getByRole("button", { name: "Switch" }));
  expect(mockActivate).toHaveBeenCalledTimes(1);
  expect(mockActivate).toHaveBeenCalledWith("p2");
  done();
  await waitFor(() => expect(mockLoad).toHaveBeenCalledTimes(2));
});

test("an invalid sets or reps edit is put back and explained; a valid one is saved", async () => {
  await render(<PlanScreen />);
  await openSession();
  const sets = await screen.findByLabelText("Bench Press sets");
  await fireEvent.changeText(sets, "99");
  await fireEvent(sets, "blur");
  expect(await screen.findByText(/Sets must be 1–10/)).toBeTruthy();
  expect(mockSave).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Bench Press sets").props.value).toBe("3");
  await fireEvent.changeText(screen.getByLabelText("Bench Press sets"), "4");
  await fireEvent(screen.getByLabelText("Bench Press sets"), "blur");
  await waitFor(() => expect(mockSave).toHaveBeenCalledWith("a", expect.objectContaining({ planned_sets: 4, rep_target: "8–12" })));
});

test("moving swaps with the neighbour; the first row cannot move up", async () => {
  await render(<PlanScreen />);
  await openSession();
  expect(screen.getByRole("button", { name: "Move Bench Press up" }).props.accessibilityState.disabled).toBe(true);
  await fireEvent.press(await screen.findByRole("button", { name: "Move Bench Press down" }));
  expect(mockMove).toHaveBeenCalledWith({ id: "a", sort_order: 1 }, { id: "b", sort_order: 2 });
});

test("removing needs a confirm", async () => {
  await render(<PlanScreen />);
  await openSession();
  await fireEvent.press(await screen.findByRole("button", { name: "Remove Row" }));
  expect(mockRemove).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("button", { name: "Confirm remove Row" }));
  expect(mockRemove).toHaveBeenCalledWith("b");
});
