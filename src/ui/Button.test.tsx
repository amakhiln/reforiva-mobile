import { fireEvent, render, screen } from "@testing-library/react-native";
import { Button } from "./Button";

test("a press calls onPress once", async () => {
  const onPress = jest.fn();
  await render(<Button label="Go" onPress={onPress} />);
  await fireEvent.press(screen.getByText("Go"));
  expect(onPress).toHaveBeenCalledTimes(1);
});

test("a busy button ignores presses", async () => {
  const onPress = jest.fn();
  await render(<Button label="Go" onPress={onPress} busy />);
  await fireEvent.press(screen.getByRole("button"));
  await fireEvent.press(screen.getByRole("button"));
  expect(onPress).not.toHaveBeenCalled();
});

test("a disabled button ignores presses and says so to a screen reader", async () => {
  const onPress = jest.fn();
  await render(<Button label="Go" onPress={onPress} disabled />);
  await fireEvent.press(screen.getByText("Go"));
  expect(onPress).not.toHaveBeenCalled();
  expect(screen.getByRole("button").props.accessibilityState).toMatchObject({ disabled: true });
});
