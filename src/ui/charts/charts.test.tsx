import { fireEvent, render, screen } from "@testing-library/react-native";
import { ChartCard } from "./ChartCard";
import { LineChart } from "./LineChart";

const points = [
  { x: 1, y: 60, label: "1 Dec" },
  { x: 2, y: 62.5, label: "8 Dec" },
  { x: 3, y: 65, label: "15 Dec" },
];

test("the table view lists every point with its label and value", async () => {
  await render(
    <ChartCard title="Top set" subtitle="Heaviest load" columns={["Date", "kg"]} rows={points.map((p) => [p.label, String(p.y)])}>
      <LineChart points={points} unit="kg" ariaLabel="Top set across 3 sessions" />
    </ChartCard>,
  );
  expect(screen.queryByText("15 Dec")).toBeNull();
  await fireEvent.press(screen.getByRole("button", { name: "Show as table" }));
  for (const p of points) {
    expect(screen.getByText(p.label)).toBeTruthy();
    expect(screen.getByText(String(p.y))).toBeTruthy();
  }
  await fireEvent.press(screen.getByRole("button", { name: "Show as chart" }));
  expect(screen.getByLabelText("Top set across 3 sessions")).toBeTruthy();
});

test("a chart with no points says so instead of crashing", async () => {
  await render(<LineChart points={[]} unit="kg" ariaLabel="Nothing" />);
  expect(screen.getByText("No data for this metric yet.")).toBeTruthy();
});

test("a screen reader can step through the points and hear each value", async () => {
  await render(<LineChart points={points} unit="kg" ariaLabel="Top set across 3 sessions" />);
  const chart = screen.getByLabelText("Top set across 3 sessions");
  await fireEvent(chart, "accessibilityAction", { nativeEvent: { actionName: "increment" } });
  expect(screen.getByText(/15 Dec/)).toBeTruthy();
  await fireEvent(chart, "accessibilityAction", { nativeEvent: { actionName: "decrement" } });
  expect(screen.getByText(/8 Dec/)).toBeTruthy();
});
