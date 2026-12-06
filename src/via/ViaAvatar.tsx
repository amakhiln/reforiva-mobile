import { AnimatedBlobatar } from "@blobatar/react-native/animated";
import { happy, idle, sleepy, thinking, unsure, wink } from "blobatar/expression";
import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";
import type { Mood } from "@/lib/intake";

const FACES = { idle, happy, thinking, unsure, wink, sleepy };
// The app's orange and its ink (the dark theme's accent pair), which read well on both backgrounds.
const COLORS = { head: "#ee6124", eye: "#1a0d05" };

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => live && setReduced(v));
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduced;
}

/** Via, the guide: one fixed name, shape and colour, so everyone meets the same face. Decorative (whatever Via says is
 *  real text beside it), and it holds still when the system asks for reduced motion.
 *  The blobatar version is pinned in package.json: a new major would redraw Via. */
export function ViaAvatar({ mood = "idle", size = 96, animate = true }: { mood?: Mood | "wink" | "sleepy"; size?: number; animate?: boolean }) {
  const reduced = useReducedMotion();
  return (
    <AnimatedBlobatar
      name="Via"
      size={size}
      palette={COLORS}
      traits={{ shape: 0.05 }}
      expression={FACES[mood]}
      animate={animate && !reduced}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
