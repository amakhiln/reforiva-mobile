import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { TextInput, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { requestReset, resendConfirmation, signIn, signUp } from "@/data/auth";
import { PASSWORD_MIN } from "@/lib/auth";
import { GradientButton } from "@/ui/GradientButton";
import { Screen } from "@/ui/Screen";
import { useReducedMotion } from "@/ui/setup/Rise";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";
import { AuthField } from "./AuthField";
import { AuthHeader } from "./AuthHeader";
import { Segmented } from "./Segmented";
import { TextLink } from "./TextLink";
import { oops, tap, yes } from "./feel";
import { emailProblem, passwordLongEnough } from "./validate";

const LINK_ERRORS: Record<string, string> = {
  confirmation: "That confirmation link didn’t work. Try signing in, or request a new one.",
  reset: "That reset link didn’t work or has expired. Use “Forgot password?” to get a new one.",
};
type Mode = "signin" | "signup" | "forgot";
const SUBLINE: Record<Mode, string> = {
  signin: "Sign in to pick up where you left off.",
  signup: "Create your account to begin.",
  forgot: "We’ll email you a link to set a new password.",
};
const RESEND_WAIT_S = 30;

export function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const params = useLocalSearchParams<{ error?: string }>();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(LINK_ERRORS[params.error ?? ""] ?? null);
  const [info, setInfo] = useState<string | null>(null);
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const [sent, setSent] = useState(false); // the reset email has been asked for
  const [wait, setWait] = useState(0);
  const busyRef = useRef(false);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  function show(next: Mode) {
    setMode(next);
    setEmailError(null);
    setError(null);
    setInfo(null);
    setUnconfirmed(null);
    setSent(false);
  }

  /** One request at a time: a second tap before the first answers does nothing. */
  async function guarded(run: () => Promise<void>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await run();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      oops();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function submit() {
    const problem = emailProblem(email);
    setEmailError(problem);
    setError(null);
    setInfo(null);
    if (problem) return oops();
    tap();
    void guarded(async () => {
      if (mode === "forgot") {
        setInfo(await requestReset(email.trim()));
        setSent(true);
        setWait(RESEND_WAIT_S);
        yes();
      } else if (mode === "signin") {
        const res = await signIn(email.trim(), password);
        if (res.ok) return void router.replace("/");
        if (res.unconfirmed) setUnconfirmed(email.trim());
        setError(res.message);
        oops();
      } else {
        const res = await signUp(email.trim(), password);
        if (res.signedIn) return void router.replace("/");
        setInfo(res.message);
        setUnconfirmed(email.trim());
        setMode("signin");
        yes();
      }
    });
  }

  function resend() {
    if (!unconfirmed) return;
    void guarded(async () => {
      setInfo(await resendConfirmation(unconfirmed));
      setError(null);
    });
  }

  function resendReset() {
    if (wait > 0) return;
    void guarded(async () => {
      setInfo(await requestReset(email.trim()));
      setWait(RESEND_WAIT_S);
    });
  }

  const note = (text: string, tone: "danger" | "accent") => (
    <View style={{ borderRadius: radius.md, padding: 12, backgroundColor: tone === "danger" ? colors.surface : colors.accentSoft, borderWidth: tone === "danger" ? 1 : 0, borderColor: colors.danger }}>
      <Text tone={tone} size={14} accessibilityRole={tone === "danger" ? "alert" : "text"}>{text}</Text>
    </View>
  );
  const enter = reduced ? undefined : FadeInDown.duration(220);
  const needs = mode === "signup";
  const met = passwordLongEnough(password);

  const submitLabel = mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link";
  const sentPanel = mode === "forgot" && sent;

  return (
    <Screen>
      {/* the brand on top, then the form and its button as one group; spare height goes above and below that group (more below), so the button never sits at the very bottom */}
      <View style={{ flex: 1, paddingBottom: 8 }}>
        <AuthHeader subline={SUBLINE[mode]} />
        <View style={{ flex: 1, minHeight: 20 }} />

        <Animated.View key={mode + String(sent)} entering={enter} style={{ gap: 14, marginBottom: 20 }}>
          {mode !== "forgot" && (
            <Segmented value={mode} onChange={show} options={[{ id: "signin", label: "Sign in" }, { id: "signup", label: "Create account" }]} />
          )}
          {sentPanel ? (
            <>
              <Text size={22} weight="600" accessibilityRole="header">Check your inbox</Text>
              {info ? note(info, "accent") : null}
              {error ? note(error, "danger") : null}
            </>
          ) : (
            <>
              <AuthField
                label="Email"
                value={email}
                onChangeText={(t) => (setEmail(t), emailError && setEmailError(null))}
                error={emailError}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType={mode === "forgot" ? "go" : "next"}
                onSubmitEditing={() => (mode === "forgot" ? submit() : passwordRef.current?.focus())}
              />
              {mode !== "forgot" && (
                <AuthField
                  ref={passwordRef}
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  reveal
                  autoCapitalize="none"
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  textContentType={mode === "signin" ? "password" : "newPassword"}
                  returnKeyType="go"
                  onSubmitEditing={submit}
                />
              )}
              {needs && (
                <Text
                  tone={met ? "accent" : "muted"}
                  size={13}
                  accessibilityLabel={met ? `Password has at least ${PASSWORD_MIN} characters` : `Password needs at least ${PASSWORD_MIN} characters`}
                  style={{ paddingHorizontal: 4 }}
                >
                  {met ? "✓ " : "○ "}At least {PASSWORD_MIN} characters
                </Text>
              )}
              {mode === "signin" && <TextLink label="Forgot password?" align="right" onPress={() => show("forgot")} />}
            </>
          )}
        </Animated.View>

        <View style={{ gap: 6 }}>
          {!sentPanel && error ? note(error, "danger") : null}
          {!sentPanel && info ? note(info, "accent") : null}
          {!sentPanel && unconfirmed && <TextLink label="Resend confirmation email" tone="accent" onPress={resend} busy={busy} />}
          {sentPanel ? (
            <>
              <TextLink label={wait > 0 ? `Resend link in ${wait}s` : "Resend link"} tone="accent" disabled={wait > 0} onPress={resendReset} busy={busy} />
              <GradientButton label="Back to sign in" onPress={() => show("signin")} />
            </>
          ) : (
            <>
              <GradientButton label={submitLabel} onPress={submit} busy={busy} disabled={!email || (mode !== "forgot" && !password)} />
              {mode === "forgot" && <TextLink label="Back to sign in" onPress={() => show("signin")} />}
            </>
          )}
        </View>
        <View style={{ flex: 1.6, minHeight: 8 }} />
      </View>
    </Screen>
  );
}
