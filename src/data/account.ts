import { getSupabase } from "@/data/client";

/** Deletes the signed-in user and all their data (SQL delete_my_account), then clears the local session. */
export async function deleteMyAccount(): Promise<void> {
  const sb = getSupabase();
  const { error } = await sb.rpc("delete_my_account");
  if (error) throw new Error(error.message);
  await sb.auth.signOut({ scope: "local" }); // the server session is already gone with the user
}
