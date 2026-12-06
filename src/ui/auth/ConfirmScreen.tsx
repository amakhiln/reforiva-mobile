import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator } from "react-native";
import { confirmLink } from "@/data/auth";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

/** Opened from the link in a confirmation or reset email: verifies it, then goes where the link type says. */
export function ConfirmScreen() {
  const router = useRouter();
  const { token_hash, type } = useLocalSearchParams<{ token_hash?: string; type?: string }>();
  const started = useRef(false); // a token hash works once, so never verify twice
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    confirmLink(token_hash ?? null, type ?? null).then(
      (path) => router.replace(path as never),
      () => router.replace("/login?error=confirmation" as never),
    );
  }, [token_hash, type, router]);
  return (
    <Screen>
      <ActivityIndicator style={{ marginTop: 80 }} />
      <Text tone="muted" style={{ textAlign: "center" }}>Checking your link…</Text>
    </Screen>
  );
}
