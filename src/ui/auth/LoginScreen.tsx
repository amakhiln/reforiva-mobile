import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { requestReset, resendConfirmation, signIn, signUp } from "@/data/auth";
import { Button } from "@/ui/Button";
import { Field } from "@/ui/Field";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";

const LINK_ERRORS: Record<string, string> = {
  confirmation: "That confirmation link didn’t work. Try signing in, or request a new one.",
  reset: "That reset link didn’t work or has expired. Use “Forgot password?” to get a new one.",
};
type Mode = "signin" | "signup" | "forgot";
const INTRO: Record<Mode, string> = {
  signin: "Sign in to continue your training.",
  signup: "Create your account.",
  forgot: "We’ll email you a link to set a new password.",
};
const SUBMIT: Record<Mode, string> = { signin: "Sign in", signup: "Create account", forgot: "Send reset link" };

export function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ error?: string }>();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(LINK_ERRORS[params.error ?? ""] ?? null);
  const [info, setInfo] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);

  function show(next: Mode) {
    setMode(next);
    setError(null);
    setInfo(null);
    setUnconfirmed(null);
  }

  async function submit() {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === "forgot") {
        setInfo(await requestReset(email));
      } else if (mode === "signin") {
        const res = await signIn(email, password);
        if (res.ok) return void router.replace("/");
        if (res.unconfirmed) setUnconfirmed(email);
        setError(res.message);
      } else {
        const res = await signUp(email, password);
        if (res.signedIn) return void router.replace("/");
        setInfo(res.message);
        setUnconfirmed(email);
        setMode("signin");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!unconfirmed || busy) return;
    setBusy(true);
    try {
      setInfo(await resendConfirmation(unconfirmed));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <Text size={30} weight="600" accessibilityRole="header" style={{ textTransform: "uppercase", letterSpacing: 1, marginTop: 24 }}>Reforvia</Text>
      <Text tone="muted">{INTRO[mode]}</Text>
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      {mode !== "forgot" && (
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          textContentType={mode === "signin" ? "password" : "newPassword"}
        />
      )}
      {mode === "signin" && <Button kind="quiet" label="Forgot password?" onPress={() => show("forgot")} />}
      {error && <Text tone="danger" size={14} accessibilityRole="alert">{error}</Text>}
      {info && <Text tone="accent" size={14} accessibilityRole="text">{info}</Text>}
      {unconfirmed && <Button kind="quiet" label="Resend confirmation email" onPress={() => void resend()} busy={busy} />}
      <Button label={SUBMIT[mode]} onPress={() => void submit()} busy={busy} disabled={!email || (mode !== "forgot" && !password)} />
      {mode === "signin" && <Button kind="quiet" label="Create an account" onPress={() => show("signup")} />}
      {mode !== "signin" && <Button kind="quiet" label="Back to sign in" onPress={() => show("signin")} />}
    </Screen>
  );
}
