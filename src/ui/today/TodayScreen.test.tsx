import { fireEvent, render, screen } from "@testing-library/react-native";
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
jest.mock("@/data/profile", () => ({ loadIntake: async () => ({ row: { status: "completed" }, failed: false }) }));
jest.mock("@/lib/dates", () => ({ ...jest.requireActual("@/lib/dates"), isoWeekday: () => 1, localISO: () => "2026-12-07" }));

const session = (over = {}) => ({ id: "s1", name: "Upper A", day_of_week: 1, kind: "strength", is_optional: false, sort_order: 0, planned_exercises: [{ count: 6 }], ...over });

beforeEach(() => {
  [mockPush, mockLoad, mockStart].forEach((f) => f.mockReset());
});

test("today's session can be started, and a second tap sends one request", async () => {
  mockLoad.mockResolvedValue({ sessions: [session()], workouts: [], skips: [] });
  let done!: (v: unknown) => void;
  mockStart.mockReturnValue(new Promise((r) => (done = r)));
  await render(<TodayScreen />);
  const start = await screen.findByRole("button", { name: "Start workout" });
  await fireEvent.press(start);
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

test("a day with nothing planned says rest day, and progress counts finished planned sessions", async () => {
  mockLoad.mockResolvedValue({
    sessions: [session({ id: "s2", day_of_week: 3 }), session({ id: "s3", day_of_week: 5 })],
    workouts: [{ id: "w1", session_id: "s2", finished_at: "2026-12-07T10:00:00Z" }],
    skips: [],
  });
  await render(<TodayScreen />);
  expect(await screen.findByText("Rest day")).toBeTruthy();
  expect(screen.getByText("1 of 2 sessions this week")).toBeTruthy();
});

test("a failed load shows the error with a retry that loads again", async () => {
  mockLoad.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({ sessions: [], workouts: [], skips: [] });
  await render(<TodayScreen />);
  expect(await screen.findByText("offline")).toBeTruthy();
  await fireEvent.press(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("Rest day")).toBeTruthy();
});
