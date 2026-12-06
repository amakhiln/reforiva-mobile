import { act, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { SessionProvider, useSession } from "./SessionProvider";

type Listener = (event: string, session: unknown) => void;
let mockListener: Listener | null = null;
const mockGetSession = jest.fn();
const mockSignOut = jest.fn(async () => ({ error: null }));

jest.mock("@/data/client", () => ({
  getSupabase: () => ({
    auth: {
      getSession: mockGetSession,
      signOut: mockSignOut,
      onAuthStateChange: (cb: Listener) => {
        mockListener = cb;
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      },
    },
  }),
}));

function Probe() {
  const { session, loading } = useSession();
  return <Text>{loading ? "loading" : session ? "in" : "out"}</Text>;
}

test("reports loading, then the stored session", async () => {
  let resolve!: (v: unknown) => void;
  mockGetSession.mockReturnValue(new Promise((r) => (resolve = r)));
  await render(<SessionProvider><Probe /></SessionProvider>);
  expect(screen.getByText("loading")).toBeTruthy();
  await act(async () => resolve({ data: { session: { user: { id: "u1" } } } }));
  expect(await screen.findByText("in")).toBeTruthy();
});

test("a SIGNED_OUT event clears the session", async () => {
  mockGetSession.mockResolvedValue({ data: { session: { user: { id: "u1" } } } });
  await render(<SessionProvider><Probe /></SessionProvider>);
  await screen.findByText("in");
  await act(async () => mockListener?.("SIGNED_OUT", null));
  expect(await screen.findByText("out")).toBeTruthy();
});

test("a failed getSession ends loading as signed out, never stuck", async () => {
  mockGetSession.mockRejectedValue(new Error("network"));
  await render(<SessionProvider><Probe /></SessionProvider>);
  expect(await screen.findByText("out")).toBeTruthy();
});
