import { useCallback, useEffect, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import Animated, { LinearTransition, useAnimatedStyle, withTiming, Easing } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { ViaAvatar } from "@/via/ViaAvatar";
import { Button } from "@/ui/Button";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import { Rise, useReducedMotion } from "./Rise";

const HOLD_MS = 3200; // long enough for Via to land, wink and wave
const BIG = 160;
const SMALL = 96;

/**
 * The opening of setup: a Hi screen with only Via, then an introduction that fits one screen. Via is the same element in
 * both, so it glides from the middle of the first to the top of the second.
 */
export function Welcome({ busy, onStart, onLater }: { busy: boolean; onStart: () => void; onLater: () => void }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [scene, setScene] = useState<"hi" | "about">("hi");
  const [details, setDetails] = useState(false);
  const hi = scene === "hi";
  const next = useCallback(() => setScene("about"), []);

  useEffect(() => {
    // with motion turned off nothing moves on by itself: the screen waits for a tap
    if (!hi || reduced) return;
    const timer = setTimeout(next, HOLD_MS);
    return () => clearTimeout(timer);
  }, [hi, reduced, next]);

  // Via shrinks into the introduction's header while the layout glides
  const shrink = useAnimatedStyle(
    () => ({ transform: [{ scale: withTiming(hi ? 1 : SMALL / BIG, { duration: reduced ? 0 : 700, easing: Easing.inOut(Easing.cubic) }) }] }),
    [hi, reduced],
  );

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: hi ? "center" : "flex-start", paddingTop: hi ? 0 : 24 }}>
      <Animated.View layout={reduced ? undefined : LinearTransition.duration(700)} style={{ height: hi ? BIG : SMALL, width: hi ? BIG : SMALL, alignItems: "center", justifyContent: "center" }}>
        <Animated.View style={[{ width: BIG, height: BIG }, shrink]}>
          <ViaAvatar size={BIG} mood="happy" />
        </Animated.View>
      </Animated.View>

      {hi ? (
        <>
          <Rise delay={900}>
            <Text size={36} weight="600" accessibilityRole="header" style={{ marginTop: 32, textAlign: "center" }}>Hi, I’m Via</Text>
          </Rise>
          <Rise delay={1150}>
            <Text tone="muted" style={{ marginTop: 8, textAlign: "center" }}>Your setup guide</Text>
          </Rise>
          <Rise delay={1900} style={{ position: "absolute", bottom: 32, left: 0, right: 0 }}>
            <Text tone="muted" size={14} style={{ textAlign: "center" }} accessibilityElementsHidden>Tap to continue</Text>
          </Rise>
          <Pressable accessibilityRole="button" accessibilityLabel="Continue to the introduction" onPress={next} style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }} />
        </>
      ) : (
        <View style={{ flex: 1, width: "100%", alignItems: "center" }}>
          <Rise delay={150}>
            <Text size={24} weight="600" accessibilityRole="header" style={{ marginTop: 12, textAlign: "center" }}>Let’s get to know you</Text>
          </Rise>
          <Rise delay={260}>
            <Text style={{ marginTop: 8, maxWidth: 300, textAlign: "center", lineHeight: 24 }}>
              I’m your AI assistant. So your plan fits your life, I’ll ask about your goal, training and food. Ask me anything.
            </Text>
          </Rise>
          <View style={{ flex: 1 }} />
          <Rise delay={480} style={{ width: "100%" }}>
            <Text tone="muted" size={12} style={{ textAlign: "center", lineHeight: 18 }}>
              Your answers are saved to your account. Some go to an AI provider when you chat. You can delete them any time.{" "}
              <Text tone="accent" size={12} weight="600" style={{ textDecorationLine: "underline" }} accessibilityRole="button" onPress={() => setDetails(true)}>Details</Text>
            </Text>
          </Rise>
          <Rise delay={590} style={{ width: "100%", gap: 4, paddingTop: 8 }}>
            <Button label="Let’s start" onPress={onStart} busy={busy} />
            <Button kind="quiet" label="Not now" onPress={onLater} disabled={busy} />
          </Rise>
          <Modal visible={details} transparent animationType="fade" onRequestClose={() => setDetails(false)}>
            <SafeAreaView style={{ flex: 1, justifyContent: "center", padding: 20, backgroundColor: "rgba(0,0,0,0.6)" }}>
              <View accessibilityViewIsModal style={{ borderRadius: 16, backgroundColor: colors.surface, padding: 20, gap: 12 }}>
                <Text weight="600" accessibilityRole="header">Your answers</Text>
                <Text size={14} style={{ lineHeight: 21 }}>
                  They are saved to your account. When you chat with the Coach or Nutrition guide, or build a plan with them, your goal, sore areas, training and food answers go to the AI provider (your daily targets too when you build a plan, and your age, sex, height and weight if you ask about targets). So does anything you type to me. You can delete your answers at any time.
                </Text>
                <Button kind="quiet" label="Close" onPress={() => setDetails(false)} />
              </View>
            </SafeAreaView>
          </Modal>
        </View>
      )}
    </View>
  );
}
