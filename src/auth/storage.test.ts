import { secureStorage } from "./storage";

const mockMem = new Map<string, string>();
jest.mock("expo-secure-store", () => ({
  getItemAsync: jest.fn(async (k: string) => mockMem.get(k) ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    if (v.length > 2048) throw new Error("value too large");
    mockMem.set(k, v);
  }),
  deleteItemAsync: jest.fn(async (k: string) => void mockMem.delete(k)),
}));

beforeEach(() => mockMem.clear());

test("a 5 KB value round-trips through the split-key adapter", async () => {
  const big = "x".repeat(5000) + "end";
  await secureStorage.setItem("session", big);
  expect(await secureStorage.getItem("session")).toBe(big);
});

test("a shorter value replaces a longer one without leftovers", async () => {
  await secureStorage.setItem("session", "y".repeat(5000));
  await secureStorage.setItem("session", "short");
  expect(await secureStorage.getItem("session")).toBe("short");
  expect([...mockMem.keys()].filter((k) => k.startsWith("session")).length).toBeLessThanOrEqual(2);
});

test("removing clears every piece and a missing key reads null", async () => {
  await secureStorage.setItem("session", "z".repeat(4000));
  await secureStorage.removeItem("session");
  expect(mockMem.size).toBe(0);
  expect(await secureStorage.getItem("session")).toBeNull();
});
