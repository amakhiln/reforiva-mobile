import { Stack, useRouter, useSegments } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { useSession } from "@/auth/SessionProvider";
import { routeGate } from "@/auth/gate";
import { onSetupAnnounced } from "@/auth/setupStatus";
import { loadIntake, type IntakeRow } from "@/data/profile";
import { LaunchSplash } from "@/ui/splash/LaunchSplash";
import { useTheme } from "@/ui/theme";

type Intake = { row: IntakeRow | null; failed: boolean };

/** Renders the current route, or a spinner while the session or setup status loads, and redirects by routeGate. */
export function AppGate() {
  const router = useRouter();
  const segments = useSegments();
  const { colors } = useTheme();
  const { session, loading } = useSession();
  const [loaded, setLoaded] = useState<{ id: string; value: Intake } | undefined>();
  const [splashDone, setSplashDone] = useState(false);
  const finishSplash = useCallback(() => setSplashDone(true), []);
  const userId = session?.user.id;
  const intake = loaded?.id === userId ? loaded?.value : undefined; // another user's answer never counts

  useEffect(() => {
    if (!userId) return;
    let live = true;
    loadIntake().then(
      (value) => live && setLoaded({ id: userId, value }),
      () => live && setLoaded({ id: userId, value: { row: null, failed: true } }),
    );
    return () => {
      live = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    return onSetupAnnounced((row) => setLoaded({ id: userId, value: { row, failed: false } }));
  }, [userId]);

  const first = String(segments[0] ?? "");
  const gate = routeGate({ signedIn: Boolean(userId), sessionLoading: loading, intake: intake?.row, intakeFailed: intake?.failed ?? false, first });
  // intake.row is null for "no row": tell that apart from "not loaded yet" (undefined)
  const waiting = gate.kind === "wait" || (Boolean(userId) && intake === undefined);

  useEffect(() => {
    if (!waiting && gate.kind === "go") router.replace(gate.to);
  }, [waiting, gate, router]);

  const body =
    waiting || gate.kind === "go" ? (
      <View accessibilityLabel="Loading" style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg }}>
        <ActivityIndicator color={colors.accent} />
      </View>
    ) : (
      <Stack screenOptions={{ headerShown: false }} />
    );
  // The launch splash covers the first load only; after it has gone, a later wait just shows the spinner.
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {body}
      {!splashDone && <LaunchSplash ready={!waiting} onDone={finishSplash} />}
    </View>
  );
}
