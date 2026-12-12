import * as SplashScreen from "expo-splash-screen";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { LaunchSplash, MAX_WAIT_MS } from "./LaunchSplash";

beforeEach(() => {
  jest.useFakeTimers();
  jest.mocked(SplashScreen.hideAsync).mockClear();
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, "addEventListener").mockReturnValue({ remove: () => {} } as never);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

// advance in small steps so React can run the effect that schedules the next phase between timers
async function tick(ms: number) {
  for (let t = 0; t < ms; t += 100) await act(async () => void jest.advanceTimersByTime(100));
}

const layout = () => fireEvent(screen.getByTestId("launch-splash", { includeHiddenElements: true }), "layout", { nativeEvent: { layout: { width: 390, height: 844 } } });

test("the native splash is handed over once, when the mark is on screen", async () => {
  await render(<LaunchSplash ready={false} onDone={jest.fn()} />);
  expect(SplashScreen.hideAsync).not.toHaveBeenCalled();
  await layout();
  await layout();
  expect(SplashScreen.hideAsync).toHaveBeenCalledTimes(1);
});

test("it waits for the app to be ready, then finishes once", async () => {
  const onDone = jest.fn();
  const { rerender } = await render(<LaunchSplash ready={false} onDone={onDone} />);
  await layout();
  await tick(5000);
  expect(onDone).not.toHaveBeenCalled();
  await rerender(<LaunchSplash ready onDone={onDone} />);
  await tick(3000);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test("a fast load still shows the mark for a moment before it goes", async () => {
  const onDone = jest.fn();
  await render(<LaunchSplash ready onDone={onDone} />);
  await layout();
  await tick(300);
  expect(onDone).not.toHaveBeenCalled();
  await tick(3000);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test("it never gets stuck: after the longest wait it lets go even if the app is not ready", async () => {
  const onDone = jest.fn();
  await render(<LaunchSplash ready={false} onDone={onDone} />);
  await layout();
  await tick(MAX_WAIT_MS + 3000);
  expect(onDone).toHaveBeenCalledTimes(1);
});

test("with reduced motion on it still finishes, and the mark is hidden from screen readers", async () => {
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
  const onDone = jest.fn();
  await render(<LaunchSplash ready onDone={onDone} />);
  await layout();
  await tick(3000);
  expect(onDone).toHaveBeenCalledTimes(1);
  expect(screen.getByTestId("launch-splash", { includeHiddenElements: true }).props.accessibilityElementsHidden).toBe(true);
});
