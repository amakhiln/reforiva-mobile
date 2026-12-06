import { act, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo } from "react-native";
import { ViaAvatar } from "./ViaAvatar";

const mockProps: Record<string, unknown>[] = [];
jest.mock("@blobatar/react-native/animated", () => ({
  AnimatedBlobatar: (props: Record<string, unknown>) => {
    mockProps.push(props);
    return null;
  },
}));

beforeEach(() => {
  mockProps.length = 0;
  jest.restoreAllMocks();
});

test("draws Via: fixed name, size, and the app's colours", async () => {
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, "addEventListener").mockReturnValue({ remove: () => {} } as never);
  await render(<ViaAvatar size={96} />);
  const last = mockProps[mockProps.length - 1];
  expect(last).toMatchObject({ name: "Via", size: 96, palette: { head: "#ee6124", eye: "#1a0d05" } });
  expect(screen.toJSON()).toBeNull();
});

test("with reduced motion on, Via holds still", async () => {
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(true);
  jest.spyOn(AccessibilityInfo, "addEventListener").mockReturnValue({ remove: () => {} } as never);
  await render(<ViaAvatar size={64} />);
  await act(async () => {});
  expect(mockProps[mockProps.length - 1]).toMatchObject({ animate: false });
});

test("it is decorative: hidden from screen readers", async () => {
  jest.spyOn(AccessibilityInfo, "isReduceMotionEnabled").mockResolvedValue(false);
  jest.spyOn(AccessibilityInfo, "addEventListener").mockReturnValue({ remove: () => {} } as never);
  await render(<ViaAvatar size={64} />);
  expect(mockProps[mockProps.length - 1]).toMatchObject({ accessibilityElementsHidden: true, importantForAccessibility: "no-hide-descendants" });
});
