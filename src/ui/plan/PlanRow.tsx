import { useRef, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import type { PlanItem, SetsRepsPatch } from "@/data/plans";
import { parseSetsReps, SETS_REPS_HELP } from "@/lib/repTarget";
import { Button } from "@/ui/Button";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";

type Props = {
  item: PlanItem;
  first: boolean;
  last: boolean;
  onMove: (dir: -1 | 1) => Promise<void>;
  onSave: (patch: SetsRepsPatch) => Promise<void>;
  onRemove: () => Promise<void>;
};

export function PlanRow({ item, first, last, onMove, onSave, onRemove }: Props) {
  const { colors } = useTheme();
  const [sets, setSets] = useState(String(item.planned_sets));
  const [reps, setReps] = useState(item.rep_target);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const busyRef = useRef(false);
  const name = item.exercises.name;

  async function guarded(fn: () => Promise<unknown>) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setProblem(null);
    try {
      await fn();
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function commit() {
    const patch = parseSetsReps(sets, reps);
    if (!patch) {
      setProblem(SETS_REPS_HELP);
      setSets(String(item.planned_sets));
      setReps(item.rep_target);
      return;
    }
    if (patch.planned_sets === item.planned_sets && patch.rep_target === item.rep_target) return;
    await onSave(patch);
  }

  const field = { height: 44, borderRadius: 10, backgroundColor: colors.surface2, color: colors.text, textAlign: "center" as const, fontSize: 16, paddingHorizontal: 8 };
  const square = { width: 44, height: 44, borderRadius: 10, alignItems: "center" as const, justifyContent: "center" as const, backgroundColor: colors.surface2 };
  return (
    <View style={{ borderRadius: 12, backgroundColor: colors.bg, padding: 12, gap: 8 }}>
      <Text weight="600" numberOfLines={1} style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>{name}</Text>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text tone="muted" size={12} weight="600">SETS</Text>
        <TextInput accessibilityLabel={`${name} sets`} keyboardType="number-pad" value={sets} onChangeText={setSets} onBlur={() => void guarded(commit)} style={[field, { width: 52 }]} />
        <Text tone="muted" size={12} weight="600">REPS</Text>
        <TextInput accessibilityLabel={`${name} reps`} value={reps} onChangeText={setReps} onBlur={() => void guarded(commit)} style={[field, { flex: 1, minWidth: 0 }]} />
      </View>
      {problem && <Text tone="danger" size={13} accessibilityRole="alert">{problem}</Text>}
      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Move ${name} up`} accessibilityState={{ disabled: first || busy }} disabled={first || busy} onPress={() => void guarded(() => onMove(-1))} style={[square, (first || busy) && { opacity: 0.3 }]}>
          <Text tone="muted">▲</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Move ${name} down`} accessibilityState={{ disabled: last || busy }} disabled={last || busy} onPress={() => void guarded(() => onMove(1))} style={[square, (last || busy) && { opacity: 0.3 }]}>
          <Text tone="muted">▼</Text>
        </Pressable>
        {confirm ? (
          <>
            <Pressable accessibilityRole="button" accessibilityLabel={`Confirm remove ${name}`} disabled={busy} onPress={() => void guarded(onRemove)} style={[square, { width: 88, backgroundColor: colors.danger }]}>
              <Text weight="600" style={{ color: colors.bg }}>Remove</Text>
            </Pressable>
            <Button kind="quiet" label="Keep" onPress={() => setConfirm(false)} />
          </>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${name}`} onPress={() => setConfirm(true)} style={square}>
            <Text tone="muted">✕</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
