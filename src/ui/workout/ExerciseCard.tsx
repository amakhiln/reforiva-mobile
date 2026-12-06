import { Link } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import type { SetValues } from "@/data/sets";
import { formatShortDate } from "@/lib/dates";
import { formatKg, placeholderForSet, suggestNext } from "@/lib/progression";
import { defaultRep } from "@/lib/repTarget";
import { withRir } from "@/lib/rir";
import type { PreviousSet, WorkoutExercise } from "@/lib/types";
import { Button } from "@/ui/Button";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";
import { SetRow } from "./SetRow";

type Props = {
  item: WorkoutExercise;
  previous: PreviousSet[];
  open: boolean;
  onToggleOpen: () => void;
  onLogSet: (setNumber: number, v: SetValues) => Promise<void>;
  onEditSet: (setNumber: number, v: SetValues) => Promise<void>;
  onUnlogSet: (setNumber: number) => Promise<void>;
  onRir: (setNumber: number, rir: number | null) => Promise<void>;
  onToggleDone: () => Promise<void>;
  onNotes: (notes: string) => Promise<void>;
};

export function ExerciseCard(props: Props) {
  const { item, previous, open } = props;
  const { colors } = useTheme();
  const ex = item.exercises;
  const planned = item.planned_exercises;
  const timed = planned?.is_timed ?? ex.is_timed;
  // an exercise outside the plan (added or swapped today) uses default targets, so it still gets suggestions
  const target = planned ?? { planned_sets: 3, per_side: false, ...defaultRep(timed) };
  const timedUnit: "sec" | "min" = target.rep_target.toLowerCase().includes("min") ? "min" : "sec";
  const plannedSets = target.planned_sets;
  const [extra, setExtra] = useState(0);
  const [notes, setNotes] = useState(item.notes ?? "");

  const logsByNumber = useMemo(() => new Map(item.set_logs.map((s) => [s.set_number, s])), [item.set_logs]);
  const maxLogged = item.set_logs.reduce((m, s) => Math.max(m, s.set_number), 0);
  const rows = Math.max(plannedSets, maxLogged) + extra;
  const prevSets = useMemo(() => previous.map((p) => ({ load_kg: p.load_kg, reps: p.reps })), [previous]);
  const suggestion = useMemo(
    () => suggestNext({ plannedSets, repMin: target.rep_min, repMax: target.rep_max, previous: prevSets }),
    [plannedSets, target.rep_min, target.rep_max, prevSets],
  );
  const lastSummary = useMemo(() => {
    if (previous.length === 0) return null;
    const parts = previous.map((p) =>
      timed ? `${p.duration_sec ?? 0}s` : p.load_kg != null && p.load_kg > 0 ? withRir(`${formatKg(Number(p.load_kg))}×${p.reps ?? 0}`, p.rir) : withRir(`${p.reps ?? 0} reps`, p.rir),
    );
    return `${parts.join(" · ")} (${formatShortDate(previous[0].performed_on)})`;
  }, [previous, timed]);

  const done = item.completed;
  return (
    <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: done ? colors.accent : colors.border, backgroundColor: colors.surface, overflow: "hidden" }}>
      <Pressable
        onPress={props.onToggleOpen}
        accessibilityRole="button"
        accessibilityLabel={ex.name}
        accessibilityState={{ expanded: open }}
        style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16, minHeight: 56 }}
      >
        <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: done ? colors.accent : "transparent", borderWidth: done ? 0 : 1, borderColor: colors.border }}>
          {done ? <Text weight="700" size={14} style={{ color: colors.accentInk }}>✓</Text> : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text weight="600" numberOfLines={2} style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>{ex.name}</Text>
          <Text tone="muted" size={13}>{`${plannedSets} × ${target.rep_target} · ${item.set_logs.length}/${plannedSets} sets`}</Text>
        </View>
        <Text tone="muted">{open ? "▴" : "▾"}</Text>
      </Pressable>

      {open && (
        <View style={{ gap: 16, padding: 16, borderTopWidth: 1, borderTopColor: colors.border }}>
          {(lastSummary || suggestion.kind !== "first") && (
            <View style={{ borderRadius: 12, backgroundColor: colors.accentSoft, padding: 12, gap: 6 }}>
              {lastSummary && <Text tone="muted" size={14}>Last time: {lastSummary}</Text>}
              {!timed && suggestion.kind !== "first" && <Text tone="accent" size={14} weight="500">{suggestion.message}</Text>}
            </View>
          )}
          {!lastSummary && !timed && suggestion.kind === "first" && <Text tone="muted" size={14}>{suggestion.message}</Text>}

          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", gap: 8, paddingLeft: 44, paddingRight: 56 }}>
              {timed ? (
                <Text tone="muted" size={12} weight="600" style={{ flex: 1, textAlign: "center" }}>{`${timedUnit === "min" ? "MINUTES" : "SECONDS"}${target.per_side ? " / SIDE" : ""}`}</Text>
              ) : (
                <>
                  <Text tone="muted" size={12} weight="600" style={{ flex: 1, textAlign: "center" }}>KG</Text>
                  <Text tone="muted" size={12} weight="600" style={{ flex: 1, textAlign: "center" }}>{`REPS${target.per_side ? " / SIDE" : ""}`}</Text>
                </>
              )}
            </View>
            {Array.from({ length: rows }, (_, i) => i + 1).map((n) => (
              <SetRow
                key={n}
                setNumber={n}
                log={logsByNumber.get(n)}
                timed={timed}
                timedUnit={timedUnit}
                placeholder={timed ? { load: null, reps: target.rep_min } : placeholderForSet(n, suggestion, prevSets, item.set_logs)}
                onLog={(v) => props.onLogSet(n, v)}
                onEditLogged={(v) => props.onEditSet(n, v)}
                onUnlog={() => props.onUnlogSet(n)}
                onRir={(r) => props.onRir(n, r)}
              />
            ))}
            {rows < 8 && <Button kind="quiet" label="Add set" onPress={() => setExtra((e) => e + 1)} />}
            {!timed && <Text tone="muted" size={12}>RIR is reps in reserve: how many more reps you could have done. Most sets should finish with 1–3.</Text>}
          </View>

          <View style={{ gap: 4 }}>
            <Text tone="muted" size={12} weight="600">NOTES</Text>
            <TextInput
              accessibilityLabel="Notes"
              value={notes}
              onChangeText={setNotes}
              onBlur={() => notes !== (item.notes ?? "") && void props.onNotes(notes)}
              placeholder="Seat position, how it felt…"
              placeholderTextColor={colors.muted}
              style={{ minHeight: 44, borderRadius: 12, backgroundColor: colors.surface2, color: colors.text, paddingHorizontal: 14, fontSize: 16 }}
            />
          </View>

          <Link href={`/exercises/${ex.id}` as never}>
            <Text tone="accent" weight="500">View progress</Text>
          </Link>
          <Button kind={done ? "quiet" : "primary"} label={done ? "Mark as not done" : "Mark exercise done"} onPress={() => void props.onToggleDone()} />
        </View>
      )}
    </View>
  );
}
