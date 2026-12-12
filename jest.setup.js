/* global jest */
// Reanimated needs native modules; in tests the few parts the app uses are plain stand-ins.
jest.mock("react-native-reanimated", () => {
  const { View } = require("react-native");
  const chain = () => {
    const o = { delay: () => o, duration: () => o };
    return o;
  };
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (C) => C },
    createAnimatedComponent: (C) => C,
    useAnimatedProps: () => ({}),
    FadeInDown: chain(),
    LinearTransition: chain(),
    useAnimatedStyle: () => ({}),
    withTiming: (v) => v,
    withSequence: (...v) => v[v.length - 1],
    withRepeat: (v) => v,
    FadeIn: chain(),
    FadeInRight: chain(),
    FadeInLeft: chain(),
    ZoomIn: chain(),
    withDelay: (_d, v) => v,
    Easing: { inOut: () => 0, out: () => 0, cubic: 0 },
  };
});

jest.mock("expo-splash-screen", () => ({
  preventAutoHideAsync: jest.fn(async () => true),
  hideAsync: jest.fn(async () => {}),
  setOptions: jest.fn(),
}));

jest.mock("expo-haptics", () => ({
  impactAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
  ImpactFeedbackStyle: { Light: "light" },
  NotificationFeedbackType: { Error: "error", Success: "success" },
}));
