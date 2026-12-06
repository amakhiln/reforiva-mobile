import { useState } from "react";
import { deleteMyAccount } from "@/data/account";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

export function DeleteAccountScreen() {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await deleteMyAccount(); // the session ends, and the root layout sends the user to sign in
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text size={26} weight="600" accessibilityRole="header">Delete account</Text>
      <Text tone="muted">
        This permanently deletes your account and everything in it: your plans, workouts, sets, history, setup answers and
        messages. It cannot be undone.
      </Text>
      <Field label="Type DELETE to confirm" value={typed} onChangeText={setTyped} autoCapitalize="characters" autoCorrect={false} />
      {error && <Text tone="danger" size={14} accessibilityRole="alert">{error}</Text>}
      <Button label="Delete my account" onPress={() => void remove()} busy={busy} disabled={typed !== "DELETE"} />
    </Screen>
  );
}
