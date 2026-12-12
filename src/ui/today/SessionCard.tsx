import { ActivityIndicator, Pressable, View } from "react-native";
import { Tag } from "@/ui/Tag";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

type Props = {
  title: string;
  count: number;
  optional?: boolean;
  /** done and skipped step back: nothing is left to push for */
  state: "ready" | "resume" | "done" | "skipped";
  label: string;
  busy: boolean;
  locked: boolean;
  onPress: () => void;
};

const plural = (n: number) => `${n} ${n === 1 ? "exercise" : "exercises"}`;

/** Today's session, as on the web: a solid accent card while there is something to do, a quiet bordered card once done or skipped. */
export function SessionCard({ title, count, optional, state, label, busy, locked, onPress }: Props) {
  const { colors } = useTheme();
  const quiet = state === "done" || state === "skipped";
  const ink = quiet ? colors.text : colors.accentInk;
  const sub = quiet ? colors.muted : colors.accentInk;
  const off = locked || busy;
  return (
    <View style={{ borderRadius: 24, padding: 20, backgroundColor: quiet ? colors.surface : colors.accent, borderWidth: quiet ? 1 : 0, borderColor: colors.border }}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Tag style={{ color: sub, opacity: quiet ? 1 : 0.75 }}>{optional ? "Optional session" : "Scheduled session"}</Tag>
          <Text size={30} weight="600" accessibilityRole="header" style={{ marginTop: 12, color: ink, textTransform: "uppercase", letterSpacing: -0.6, lineHeight: 32 }}>{title}</Text>
          <Tag style={{ marginTop: 12, color: sub, opacity: quiet ? 1 : 0.75 }}>{plural(count)}</Tag>
        </View>
        {state === "done" && <Badge text="Done" on />}
        {state === "skipped" && <Badge text="Skipped" />}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: off, busy }}
        onPress={() => !off && onPress()}
        style={({ pressed }) => ({ marginTop: 24, height: 48, borderRadius: 12, borderWidth: 2, borderColor: quiet ? colors.border : colors.accentInk, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8, opacity: off && !busy ? 0.6 : pressed ? 0.85 : 1 })}
      >
        {busy ? (
          <>
            <ActivityIndicator color={ink} />
            <Tag size={12} style={{ color: ink }}>{state === "resume" ? "Opening…" : "Starting…"}</Tag>
          </>
        ) : (
          <Tag size={12} style={{ color: ink }}>{label}</Tag>
        )}
      </Pressable>
    </View>
  );
}

/** The small status badge: accent-soft when on (Done), grey otherwise. */
export function Badge({ text, on = false }: { text: string; on?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: on ? colors.accentSoft : colors.surface2 }}>
      <Tag tone={on ? "accent" : "muted"}>{text}</Tag>
    </View>
  );
}
