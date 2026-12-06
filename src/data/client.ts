import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Task 3 adds secure session storage and app-state refresh. */
export function getSupabase(): SupabaseClient {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured. Copy .env.example to .env and fill it in.");
  client ??= createClient(url, key);
  return client;
}
