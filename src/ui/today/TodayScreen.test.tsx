import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { TodayScreen } from "./TodayScreen";

const mockPush = jest.fn();
const mockLoad = jest.fn();
const mockStart = jest.fn();

jest.mock("expo-router", () => {
  const { useEffect } = jest.requireActual("react");
  return {
    useRouter: () => ({ push: mockPush }),
    useFocusEffect: (cb: () => void) => useEffect(cb, [cb]),
    Link: ({ children }: { children: unknown }) => children,
  };
});
jest.mock("@/data/today", () => ({ loadToday: () => mockLoad() }));
jest.mock("@/data/workouts", () => ({ startWorkout: (id: string) => mockStart(id) }));
jest.mock("@/data/profile", () => ({
  loadIntake: async () => ({ row: { status: "completed" }, failed: false }),
  loadFirstName: async () => "Akhil",
}));
jest.mock("@/lib/dates", () => ({ ...jest.requireActual("@/lib/dates"), isoWeekday: () => 1, localISO: () => "2026-12-07" }));

const session = (over = {}) => ({ id: "s1", name: "Upper A", day_of_week: 1, kind: "strength", is_optional: false, sort_order: 0, planned_exercises: [{ count: 6 }], ...over });

beforeEach(() => {
  [mockPush, mockLoad, mockStart].forEach((f) => f.mockReset());
});

test("it greets by name and shows a skeleton while loading", async () => {
  mockLoad.mockReturnValue(new Promise(() => {}));
  await render(<TodayScreen />);
  expect(screen.getByLabelText("Loading your week")).toBeTruthy();
  expect(await screen.findByText(/^Good (morning|afternoon|evening), Akhil$/)).toBeTruthy();
});

test("today's session can be started, and a second tap sends one request", async () => {
  mockLoad.mockResolvedValue({ sessions: [session()], workouts: [], skips: [] });
  let done!: (v: unknown) => void;
  mockStart.mockReturnValue(new Promise((r) => (done = r)));
  await render(<TodayScreen />);
  await fireEvent.press(await screen.findByRole("button", { name: "Start workout" }));
  await fireEvent.press(screen.getByRole("button", { name: "Start workout" }));
  expect(mockStart).toHaveBeenCalledTimes(1);
  expect(mockStart).toHaveBeenCalledWith("s1");
  done({ workout: { id: "w9" }, items: [], previous: [] });
  await screen.findByRole("button", { name: "Start workout" });
  expect(mockPush).toHaveBeenCalledWith("/workout/w9");
});

test("an unfinished workout for the session is resumed, not started again", async () => {
  mockLoad.mockResolvedValue({ sessions: [session()], workouts: [{ id: "w1", session_id: "s1", finished_at: null }], skips: [] });
  await render(<TodayScreen />);
  await fireEvent.press(await screen.findByRole("button", { name: "Resume workout" }));
  expect(mockStart).not.toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith("/workout/w1");
});

test("a finished session shows Done and a way to view it", async () => {
  mockLoad.mockResolvedValue({ sessions: [session()], workouts: [{ id: "w1", session_id: "s1", finished_at: "2026-12-07T10:00:00Z" }], skips: [] });
  await render(<TodayScreen />);
  expect(await screen.findByRole("button", { name: "View workout" })).toBeTruthy();
  expect(screen.getAllByText("Done").length).toBeGreaterThanOrEqual(1);
});

test("a day with nothing planned says rest day, progress counts finished planned sessions, and the strip names each day", async () => {
  mockLoad.mockResolvedValue({
    sessions: [session({ id: "s2", day_of_week: 3 }), session({ id: "s3", day_of_week: 5 })],
    workouts: [{ id: "w1", session_id: "s2", finished_at: "2026-12-07T10:00:00Z" }],
    skips: [],
  });
  await render(<TodayScreen />);
  expect(await screen.findByText("Rest day")).toBeTruthy();
  expect(screen.getByLabelText("1 of 2 sessions this week")).toBeTruthy();
  expect(screen.getByLabelText("Wednesday, done")).toBeTruthy();
  expect(screen.getByLabelText("Monday, rest day")).toBeTruthy();
});

test("a failed load shows the error with a retry that loads again", async () => {
  mockLoad.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ sessions: [], workouts: [], skips: [] });
  await render(<TodayScreen />);
  expect(await screen.findByText("offline")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Rest day")).toBeTruthy();
});

test("pulling down reloads the week", async () => {
  mockLoad.mockResolvedValue({ sessions: [], workouts: [], skips: [] });
  await render(<TodayScreen />);
  await screen.findByText("Rest day");
  await act(async () => void screen.getByTestId("screen-scroll").props.refreshControl.props.onRefresh());
  expect(mockLoad).toHaveBeenCalledTimes(2);
});

test("a row in This week opens that session, and Edit plan goes to the plan", async () => {
  mockLoad.mockResolvedValue({ sessions: [session({ id: "s2", name: "Lower A", day_of_week: 3 })], workouts: [{ id: "w5", session_id: "s2", finished_at: null }], skips: [] });
  await render(<TodayScreen />);
  await fireEvent.press(await screen.findByRole("button", { name: "Lower A, Wednesday, In progress" }));
  expect(mockPush).toHaveBeenCalledWith("/workout/w5");
  await fireEvent.press(screen.getByRole("button", { name: "Edit plan" }));
  expect(mockPush).toHaveBeenCalledWith("/plan");
});

test("a skipped session shows a Skipped badge and offers Train anyway", async () => {
  mockLoad.mockResolvedValue({ sessions: [session()], workouts: [], skips: [{ id: "k", session_id: "s1", session_name: "Upper A", skipped_on: "2026-12-07", reason: null }] });
  await render(<TodayScreen />);
  expect(await screen.findByRole("button", { name: "Train anyway" })).toBeTruthy();
  expect(screen.getAllByText("Skipped").length).toBeGreaterThanOrEqual(1);
});
