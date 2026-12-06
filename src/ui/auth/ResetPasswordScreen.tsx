import { useRouter } from "expo-router";
import { useState } from "react";
import { updatePassword } from "@/data/auth";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

export function ResetPasswordScreen() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await updatePassword(password, again);
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text size={26} weight="600" accessibilityRole="header" style={{ marginTop: 24 }}>Set a new password</Text>
      <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
      <Field label="Repeat new password" value={again} onChangeText={setAgain} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
      {error && <Text tone="danger" size={14} accessibilityRole="alert">{error}</Text>}
      <Button label="Save password" onPress={() => void save()} busy={busy} disabled={!password || !again} />
    </Screen>
  );
}
