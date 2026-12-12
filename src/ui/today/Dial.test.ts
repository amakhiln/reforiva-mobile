import { litTicks } from "./Dial";

test("ticks light in proportion, as on the web", () => {
  expect(litTicks(0, 4)).toBe(0);
  expect(litTicks(1, 4)).toBe(15);
  expect(litTicks(2, 4)).toBe(30);
  expect(litTicks(4, 4)).toBe(60);
});

test("no plan lights nothing, and extra sessions never light past the dial", () => {
  expect(litTicks(0, 0)).toBe(0);
  expect(litTicks(5, 4)).toBe(60);
});
