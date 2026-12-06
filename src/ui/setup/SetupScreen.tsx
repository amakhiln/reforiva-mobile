import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "@/auth/SessionProvider";
import { AUTO_ADVANCE, STEPS } from "@/lib/intake";
import { ViaAvatar } from "@/via/ViaAvatar";
import { Button } from "@/ui/Button";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import { Question } from "./Question";
import { Review } from "./Review";
import { Welcome } from "./Welcome";
import { useSetup } from "./useSetup";

const OPTIONAL = new Set(["name", "sex", "body", "look"]);

export function SetupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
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
      <Screen>
        <View style={{ alignItems: "center" }}><ViaAvatar size={72} mood="idle" /></View>
        <Text>I’m sorry. Setup is for adults (18 and over), so I haven’t kept any of your answers. You can still log your workouts.</Text>
        <Button label="Go to Today" onPress={() => router.replace("/")} />
      </Screen>
    );
  }

  const info = STEPS[s.step];
  const showContinue = !AUTO_ADVANCE.includes(s.step) || Boolean(s.valueOf(s.step, s.answers));
  return (
    <Screen>
      {s.step !== "done" && <Button kind="quiet" label={s.status === "completed" ? "Close" : "Finish later"} onPress={() => void s.later()} disabled={s.busy} />}
      <View style={{ alignItems: "center" }}><ViaAvatar size={s.step === "done" ? 104 : 64} mood={s.mood} /></View>
      {s.isQuestion && (
        <Text tone="muted" size={13} style={{ textAlign: "center" }} accessibilityLabel={`${info.section}, question ${s.position} of ${s.total}`}>
          {`${info.section} · ${s.position} of ${s.total}`}
        </Text>
      )}
      <Text size={24} weight="600" accessibilityRole="header">{s.title}</Text>
      {info.why && s.step !== "review" ? (
        <View>
          <Text tone="muted" size={13} style={{ textDecorationLine: "underline" }} accessibilityRole="button" onPress={() => setWhy((w) => !w)}>Why I ask</Text>
          {why && <Text tone="muted" size={13} style={{ marginTop: 4 }}>{info.why}</Text>}
        </View>
      ) : null}

      {s.step === "review" ? (
        <>
          <Review answers={s.answers} busy={s.busy} onChange={s.change} onDelete={() => void s.remove()} onEdit={s.edit} />
          <Button label={s.status === "completed" ? "Save changes" : "Finish setup"} onPress={() => void s.finish()} busy={s.busy} />
        </>
      ) : s.step === "done" ? (
        <>
          <Text>
            {s.answers.training_caution
              ? "Your answers are saved. Please check with a doctor before training. You can still log workouts here."
              : "Your answers are saved. You’re ready to log your first workout."}
          </Text>
          <Button label="Go to Today" onPress={() => router.replace("/")} />
        </>
      ) : (
        <>
          <Question key={s.step} step={s.step} answers={s.answers} onChange={s.change} />
          {s.problem && <Text tone="danger" size={14} accessibilityRole="alert">{s.problem}</Text>}
          {s.notice && <Text tone="danger" size={14} accessibilityRole="alert">{s.notice}</Text>}
          {showContinue && <Button label="Continue" onPress={() => void s.advance(s.answers)} busy={s.busy} />}
          {OPTIONAL.has(s.step) && <Button kind="quiet" label="Skip" onPress={s.skip} disabled={s.busy} />}
        </>
      )}
    </Screen>
  );
}
