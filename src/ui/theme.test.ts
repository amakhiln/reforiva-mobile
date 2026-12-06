import { palettes } from "./theme";

test("dark and light palettes define the same keys", () => {
  expect(Object.keys(palettes.dark).sort()).toEqual(Object.keys(palettes.light).sort());
});

test("tokens match the web app's accent colours", () => {
  expect(palettes.light.accent).toBe("#c2410c");
  expect(palettes.dark.accent).toBe("#ee6124");
});
