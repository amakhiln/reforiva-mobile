import { fireEvent, render, screen } from "@testing-library/react-native";
import { SetRow } from "./SetRow";

const base = {
  setNumber: 1,
  timed: false,
  timedUnit: "sec" as const,
  placeholder: { load: null, reps: null },
  onLog: jest.fn(),
  onEditLogged: jest.fn(),
  onUnlog: jest.fn(),
  onRir: jest.fn(),
};
const log = (over = {}) => ({ id: "l1", workout_exercise_id: "we1", set_number: 1, load_kg: 60, reps: 8, duration_sec: null, rir: null, ...over });

beforeEach(() => Object.values(base).forEach((f) => typeof f === "function" && "mockReset" in f && (f as jest.Mock).mockReset()));

async function typeSet() {
  await fireEvent.changeText(screen.getByLabelText("Set 1 load in kilograms"), "60");
  await fireEvent.changeText(screen.getByLabelText("Set 1 reps"), "8");
}

test("a failed save keeps the typed numbers, says so, and a second tap retries with the same numbers", async () => {
  base.onLog.mockRejectedValueOnce(new Error("Network request failed")).mockResolvedValueOnce(undefined);
  await render(<SetRow {...base} />);
  await typeSet();
  await fireEvent.press(screen.getByRole("button", { name: "Log set 1" }));
  expect(await screen.findByText(/Couldn’t save/)).toBeTruthy();
  expect(screen.getByLabelText("Set 1 load in kilograms").props.value).toBe("60");
  expect(screen.getByLabelText("Set 1 reps").props.value).toBe("8");
  await fireEvent.press(screen.getByRole("button", { name: "Log set 1" }));
  expect(base.onLog).toHaveBeenCalledTimes(2);
  expect(base.onLog).toHaveBeenLastCalledWith({ load: 60, reps: 8, duration: null });
});

test("a double tap while saving sends one request", async () => {
  let done!: () => void;
  base.onLog.mockReturnValue(new Promise<void>((r) => (done = r)));
  await render(<SetRow {...base} />);
  await typeSet();
  await fireEvent.press(screen.getByRole("button", { name: "Log set 1" }));
  await fireEvent.press(screen.getByRole("button", { name: "Log set 1" }));
  expect(base.onLog).toHaveBeenCalledTimes(1);
  done();
});

test("reps are required: an empty set is not sent", async () => {
  await render(<SetRow {...base} />);
  await fireEvent.press(screen.getByRole("button", { name: "Log set 1" }));
  expect(base.onLog).not.toHaveBeenCalled();
});

test("the RIR row appears once the set is logged, one tap sets it, and the same tap again clears it", async () => {
  const { rerender } = await render(<SetRow {...base} log={log()} />);
  await fireEvent.press(screen.getByRole("button", { name: "2 reps in reserve" }));
  expect(base.onRir).toHaveBeenLastCalledWith(2);
  await rerender(<SetRow {...base} log={log({ rir: 2 })} />);
  await fireEvent.press(screen.getByRole("button", { name: "2 reps in reserve" }));
  expect(base.onRir).toHaveBeenLastCalledWith(null);
});

test("no RIR row before the set is logged or for timed work", async () => {
  const { rerender } = await render(<SetRow {...base} />);
  expect(screen.queryByLabelText("Set 1 reps in reserve")).toBeNull();
  await rerender(<SetRow {...base} timed log={log({ reps: null, duration_sec: 30 })} />);
  expect(screen.queryByLabelText("Set 1 reps in reserve")).toBeNull();
});

test("RIR labels stop scaling past 1.3x so the row never clips at large text sizes", async () => {
  await render(<SetRow {...base} log={log()} />);
  expect(screen.getByText("4+").props.maxFontSizeMultiplier).toBe(1.3);
});
