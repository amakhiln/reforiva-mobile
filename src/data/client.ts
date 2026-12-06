import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppState } from "react-native";
import { secureStorage } from "@/auth/storage";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
  if (!url || !key) throw new Error("Supabase is not configured. Copy .env.example to .env and fill it in.");
  if (!client) {
    client = createClient(url, key, {
      auth: { storage: secureStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    });
    // refresh tokens only while the app is in front, as the supabase-js React Native guide says
    const sync = (state: string) => (state === "active" ? client!.auth.startAutoRefresh() : client!.auth.stopAutoRefresh());
    sync(AppState.currentState ?? "active");
    AppState.addEventListener("change", sync);
  }
  return client;
}
