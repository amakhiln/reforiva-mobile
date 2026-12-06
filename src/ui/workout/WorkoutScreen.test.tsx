import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { WorkoutScreen } from "./WorkoutScreen";

const mockReplace = jest.fn();
const mockTake = jest.fn();
const mockFetch = jest.fn();
const mockSave = jest.fn();
const mockFinish = jest.fn();
const mockDone = jest.fn();

jest.mock("expo-router", () => ({
  useRouter: () => ({ replace: mockReplace, back: jest.fn() }),
  useLocalSearchParams: () => ({ id: "w1" }),
  Link: ({ children }: { children: unknown }) => children,
}));
jest.mock("expo-keep-awake", () => ({ useKeepAwake: () => {} }));
jest.mock("@/auth/SessionProvider", () => ({ useSession: () => ({ session: { user: { id: "u1" } } }) }));
jest.mock("@/data/bundleCache", () => ({ takeBundle: (id: string) => mockTake(id) }));
jest.mock("@/data/sets", () => ({
  fetchBundle: (id: string) => mockFetch(id),
  saveSet: (...a: unknown[]) => mockSave(...a),
  deleteSet: jest.fn(),
  setRirOnSet: jest.fn(),
  setExerciseDone: (...a: unknown[]) => mockDone(...a),
  saveNotes: jest.fn(),
  setWorkoutFinished: (...a: unknown[]) => mockFinish(...a),
}));

const exercise = { id: "e1", name: "Bench Press", is_timed: false };
const bundle = (over = {}) => ({
  workout: { id: "w1", session_id: "s1", session_name: "Upper A", performed_on: "2026-12-07", started_at: "x", finished_at: null, notes: null, ...over },
  items: [
    {
      id: "we1", workout_id: "w1", exercise_id: "e1", sort_order: 0, rir_last_set: null, completed: false, notes: null, exercises: exercise,
      planned_exercises: { id: "p1", session_id: "s1", exercise_id: "e1", planned_sets: 3, rep_target: "8–12", rep_min: 8, rep_max: 12, per_side: false, is_timed: false },
      set_logs: [],
    },
  ],
  previous: [],
});

beforeEach(() => {
  [mockReplace, mockTake, mockFetch, mockSave, mockFinish, mockDone].forEach((f) => f.mockReset());
  mockTake.mockReturnValue(bundle());
});

test("opens from the bundle Today passed along, with no second fetch", async () => {
  await render(<WorkoutScreen />);
  expect(await screen.findByText("Bench Press")).toBeTruthy();
  expect(mockFetch).not.toHaveBeenCalled();
});

test("without a passed bundle it fetches, and a failure offers a retry", async () => {
  mockTake.mockReturnValue(null);
  mockFetch.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(bundle());
  await render(<WorkoutScreen />);
  expect(await screen.findByText("offline")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Bench Press")).toBeTruthy();
});

test("a logged set starts the rest timer; a failed save does not", async () => {
  mockSave.mockRejectedValueOnce(new Error("Network request failed")).mockResolvedValueOnce({ id: "l1", workout_exercise_id: "we1", set_number: 1, load_kg: 60, reps: 8, duration_sec: null, rir: null });
  await render(<WorkoutScreen />);
  await fireEvent.changeText(await screen.findByLabelText("Set 1 load in kilograms"), "60");
  await fireEvent.changeText(screen.getByLabelText("Set 1 reps"), "8");
  await fireEvent.press(screen.getByRole("button", { name: "Log set 1" }));
  expect(await screen.findByText(/Couldn’t save/)).toBeTruthy();
  expect(screen.queryByRole("timer")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Log set 1" }));
  expect(await screen.findByRole("timer")).toBeTruthy();
  expect(mockSave).toHaveBeenLastCalledWith("u1", "we1", 1, { load: 60, reps: 8, duration: null });
});

test("finishing is single-flight and returns to Today", async () => {
  let done!: () => void;
  mockFinish.mockReturnValue(new Promise<void>((r) => (done = r)));
  await render(<WorkoutScreen />);
  const finish = await screen.findByRole("button", { name: "Finish workout" });
  await fireEvent.press(finish);
  await fireEvent.press(screen.getByRole("button", { name: "Finish workout" }));
  expect(mockFinish).toHaveBeenCalledTimes(1);
  expect(mockFinish).toHaveBeenCalledWith("w1", true);
  done();
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
});

test("a failed finish stays on the workout and says why", async () => {
  mockFinish.mockRejectedValue(new Error("Network request failed"));
  await render(<WorkoutScreen />);
  await fireEvent.press(await screen.findByRole("button", { name: "Finish workout" }));
  expect(await screen.findByText(/Couldn’t update workout/)).toBeTruthy();
  expect(mockReplace).not.toHaveBeenCalled();
});
