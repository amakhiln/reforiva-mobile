import { useRouter } from "expo-router";
import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import Animated, { FadeInLeft, FadeInRight, ZoomIn } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { useSession } from "@/auth/SessionProvider";
import { AUTO_ADVANCE, STEPS } from "@/lib/intake";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";
import { TextLink } from "@/ui/auth/TextLink";
import { GradientButton } from "@/ui/GradientButton";
import { COLORS } from "@/ui/splash/brand";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import { ViaAvatar } from "@/via/ViaAvatar";
import { Question } from "./Question";
import { Review } from "./Review";
import { useReducedMotion } from "./Rise";
import { SetupProgress } from "./SetupProgress";
import { Welcome } from "./Welcome";
import { useSetup } from "./useSetup";

const OPTIONAL = new Set(["name", "sex", "body", "look"]);

/** The frame of a setup page: content that scrolls, and an action bar pinned to the bottom that rises above the keyboard. */
function Frame({ top, children, bottom }: { top?: ReactNode; children: ReactNode; bottom: ReactNode }) {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {top ? <View style={{ paddingHorizontal: 20, paddingTop: 4, gap: 12 }}>{top}</View> : null}
        <ScrollView testID="setup-scroll" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, gap: 16, flexGrow: 1 }}>
          {children}
        </ScrollView>
        <View style={{ paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12, gap: 2, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>{bottom}</View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Burst({ children }: { children: ReactNode }) {
  const { scheme } = useTheme();
  const reduced = useReducedMotion();
  const c = COLORS[scheme];
  return (
    <View style={{ alignItems: "center", justifyContent: "center", height: 220 }}>
      <Animated.View entering={reduced ? undefined : ZoomIn.duration(700)} pointerEvents="none" style={{ position: "absolute", width: 340, height: 340 }}>
        <Svg width={340} height={340}>
          <Defs>
            <RadialGradient id="burst" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={c.glow} stopOpacity={0.55} />
              <Stop offset="0.6" stopColor={c.glow} stopOpacity={0.14} />
              <Stop offset="1" stopColor={c.glow} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={170} cy={170} r={170} fill="url(#burst)" />
        </Svg>
      </Animated.View>
      {children}
    </View>
  );
}

export function SetupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const { session } = useSession();
  const year = new Date().getFullYear();
  const s = useSetup(session?.user.id ?? null, year, () => router.replace("/"));
  const [why, setWhy] = useState(false);
  const bg = { flex: 1, backgroundColor: colors.bg };

  if (s.phase === "loading") {
    return (
      <SafeAreaView style={bg}>
        <Text tone="muted" style={{ padding: 24 }} accessibilityLiveRegion="polite">Loading…</Text>
      </SafeAreaView>
    );
  }
  if (s.phase === "error") {
    return (
      <Screen>
        <Text tone="danger" accessibilityRole="alert">{`Setup isn’t available right now: ${s.error}`}</Text>
        <Button kind="quiet" label="Try again" onPress={s.retry} />
        <Button kind="quiet" label="Go to Today" onPress={() => router.replace("/")} />
      </Screen>
    );
  }
  if (s.step === "hello" && !s.minor) {
    return (
      <SafeAreaView style={[bg, { paddingHorizontal: 20 }]}>
        <Welcome busy={s.busy} onStart={() => void s.advance(s.answers)} onLater={() => void s.later()} />
        {s.notice && <Text tone="danger" size={14} accessibilityRole="alert" style={{ paddingBottom: 12, textAlign: "center" }}>{s.notice}</Text>}
      </SafeAreaView>
    );
  }
  if (s.minor) {
    return (
      <Frame bottom={<GradientButton label="Go to Today" onPress={() => router.replace("/")} />}>
        <Burst><ViaAvatar size={110} mood="idle" /></Burst>
        <Text size={18} style={{ textAlign: "center" }}>I’m sorry. Setup is for adults (18 and over), so I haven’t kept any of your answers. You can still log your workouts.</Text>
      </Frame>
    );
  }

  const info = STEPS[s.step];
  const enter = reduced ? undefined : s.dir === "back" ? FadeInLeft.duration(260) : FadeInRight.duration(260);

  if (s.step === "done") {
    return (
      <Frame bottom={<GradientButton label="Go to Today" onPress={() => router.replace("/")} />}>
        <Burst><ViaAvatar size={130} mood="happy" /></Burst>
        <Text size={30} weight="700" accessibilityRole="header" style={{ textAlign: "center" }}>{s.title}</Text>
        <Text style={{ textAlign: "center", lineHeight: 24 }}>
          {s.answers.training_caution
            ? "Your answers are saved. Please check with a doctor before training. You can still log workouts here."
            : "Your answers are saved. You’re ready to log your first workout."}
        </Text>
      </Frame>
    );
  }

  if (s.step === "review") {
    return (
      <Frame
        top={<View style={{ alignItems: "flex-end" }}><TextLink label={s.status === "completed" ? "Close" : "Finish later"} onPress={() => void s.later()} disabled={s.busy} /></View>}
        bottom={<GradientButton label={s.status === "completed" ? "Save changes" : "Finish setup"} onPress={() => void s.finish()} busy={s.busy} />}
      >
        <Animated.View entering={enter} style={{ gap: 16 }}>
          <Text size={28} weight="700" accessibilityRole="header">{s.title}</Text>
          {s.notice && <Text tone="danger" size={14} accessibilityRole="alert">{s.notice}</Text>}
          <Review answers={s.answers} busy={s.busy} onChange={s.change} onDelete={() => void s.remove()} onEdit={s.edit} />
        </Animated.View>
      </Frame>
    );
  }

  const showContinue = !AUTO_ADVANCE.includes(s.step) || Boolean(s.valueOf(s.step, s.answers));
  return (
    <Frame
      top={
        <>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <ViaAvatar size={44} mood={s.mood} />
            <TextLink label={s.status === "completed" ? "Close" : "Finish later"} onPress={() => void s.later()} disabled={s.busy} />
          </View>
          {s.isQuestion && <SetupProgress step={s.step} answers={s.answers} section={info.section} position={s.position} total={s.total} />}
        </>
      }
      bottom={
        <>
          {showContinue && <GradientButton label="Continue" onPress={() => void s.advance(s.answers)} busy={s.busy} />}
          {OPTIONAL.has(s.step) && <TextLink label="Skip" onPress={s.skip} disabled={s.busy} />}
        </>
      }
    >
      <Animated.View key={s.step} entering={enter} style={{ gap: 16 }}>
        <Text size={28} weight="700" accessibilityRole="header">{s.title}</Text>
        {info.why ? (
          <View style={{ alignItems: "flex-start", gap: 6 }}>
            <Text tone="accent" size={13} weight="600" style={{ textDecorationLine: "underline" }} accessibilityRole="button" onPress={() => setWhy((w) => !w)}>Why I ask</Text>
            {why && <Text tone="muted" size={14} style={{ lineHeight: 20 }}>{info.why}</Text>}
          </View>
        ) : null}
        <Question key={s.step} step={s.step} answers={s.answers} onChange={s.change} />
        {s.problem && <Text tone="danger" size={14} accessibilityRole="alert">{s.problem}</Text>}
        {s.notice && <Text tone="danger" size={14} accessibilityRole="alert">{s.notice}</Text>}
      </Animated.View>
    </Frame>
  );
}
