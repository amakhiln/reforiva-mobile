import { deleteMyAccount } from "./account";

const mockRpc = jest.fn();
const mockSignOut = jest.fn();
jest.mock("@/data/client", () => ({ getSupabase: () => ({ rpc: mockRpc, auth: { signOut: mockSignOut } }) }));

beforeEach(() => {
  mockRpc.mockReset();
  mockSignOut.mockReset().mockResolvedValue({ error: null });
});

test("deleting calls the RPC, then signs out", async () => {
  mockRpc.mockResolvedValue({ error: null });
  await deleteMyAccount();
  expect(mockRpc).toHaveBeenCalledWith("delete_my_account");
  expect(mockSignOut).toHaveBeenCalledWith({ scope: "local" });
});

test("on an RPC error the user stays signed in and sees the error", async () => {
  mockRpc.mockResolvedValue({ error: { message: "boom" } });
  await expect(deleteMyAccount()).rejects.toThrow("boom");
  expect(mockSignOut).not.toHaveBeenCalled();
});
