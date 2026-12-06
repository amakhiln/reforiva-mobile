/* eslint-env jest */
// Reanimated needs native modules; in tests the few parts the app uses are plain stand-ins.
jest.mock("react-native-reanimated", () => {
  const { View } = require("react-native");
  const chain = () => {
    const o = { delay: () => o, duration: () => o };
    return o;
  };
  return {
    __esModule: true,
    default: { View },
    FadeInDown: chain(),
    LinearTransition: chain(),
    useAnimatedStyle: () => ({}),
    withTiming: (v) => v,
    Easing: { inOut: () => 0, cubic: 0 },
  };
});
