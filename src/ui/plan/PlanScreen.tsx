import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { activatePlan, loadPlan, movePlanned, removePlanned, resetToDefault, savePlanned, type PlanData, type PlanSession } from "@/data/plans";
import { DAY_NAMES } from "@/lib/dates";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { useTheme } from "@/ui/theme";
import { OtherPlans } from "./OtherPlans";
import { PlanRow } from "./PlanRow";

export function PlanScreen() {
  const { colors } = useTheme();
  const [data, setData] = useState<PlanData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await loadPlan());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load");
    }
  }, []);
  useFocusEffect(useCallback(() => void load(), [load]));

  /** Runs one edit, then shows what is really saved. A failure goes to the row that asked (it rethrows). */
  const edit = (fn: () => Promise<void>) => async () => {
    try {
      await fn();
    } finally {
      await load();
    }
  };

  async function restore() {
    if (busy) return;
    setBusy(true);
    try {
      await resetToDefault();
      setAsking(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t restore the default plan");
    } finally {
      setBusy(false);
    }
  }

  const renderSession = (s: PlanSession) => {
    const items = s.planned_exercises;
    const isOpen = open === s.id;
    return (
      <View key={s.id} style={{ borderRadius: 16, backgroundColor: colors.surface, overflow: "hidden" }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${s.name}, ${DAY_NAMES[s.day_of_week - 1]}`}
          accessibilityState={{ expanded: isOpen }}
          onPress={() => setOpen(isOpen ? null : s.id)}
          style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16, minHeight: 56 }}
        >
          <Text tone="muted" size={13} style={{ width: 36 }}>{DAY_NAMES[s.day_of_week - 1].slice(0, 3)}</Text>
          <View style={{ flex: 1 }}>
            <Text weight="600" numberOfLines={1} style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>{s.name}</Text>
            <Text tone="muted" size={12}>{`${items.length} ${items.length === 1 ? "exercise" : "exercises"}${s.is_optional ? " · optional" : ""}`}</Text>
          </View>
          <Text tone="muted">{isOpen ? "▴" : "▾"}</Text>
        </Pressable>
        {isOpen && (
          <View style={{ gap: 8, padding: 16, borderTopWidth: 1, borderTopColor: colors.border }}>
            {items.map((it, i) => (
              <PlanRow
                key={`${it.id}:${it.planned_sets}:${it.rep_target}`}
                item={it}
                first={i === 0}
                last={i === items.length - 1}
                onMove={(dir) => edit(() => movePlanned({ id: it.id, sort_order: it.sort_order }, { id: items[i + dir].id, sort_order: items[i + dir].sort_order }))()}
                onSave={(patch) => edit(() => savePlanned(it.id, patch))()}
                onRemove={() => edit(() => removePlanned(it.id))()}
              />
            ))}
            {items.length === 0 && <Text tone="muted" size={14}>No exercises yet.</Text>}
          </View>
        )}
      </View>
    );
  };

  return (
    <Screen>
      <Text size={26} weight="600" accessibilityRole="header">Plan</Text>
      <Text tone="muted">Changes apply to future sessions. A workout you’ve already started keeps its exercises.</Text>
      {error && (
        <Card>
          <Text tone="danger" accessibilityRole="alert">{error}</Text>
          <Button kind="quiet" label="Try again" onPress={() => void load()} />
        </Card>
      )}
      {!data && !error && <Text tone="muted">Loading…</Text>}
      {data && data.sessions.length === 0 && <Card><Text tone="muted">No plan yet. Use “Restore default plan” below.</Text></Card>}
      {data?.sessions.map(renderSession)}
      {data && <OtherPlans plans={data.others} onSwitch={async (id) => { await activatePlan(id); await load(); }} />}
      {data && (
        <View style={{ gap: 8, paddingTop: 8 }}>
          {asking ? (
            <Card>
              <Text size={14}>Replace your current plan with the default program? Your other plans stay. Workouts you logged are kept.</Text>
              <Button label="Restore default plan" onPress={() => void restore()} busy={busy} />
              <Button kind="quiet" label="Keep my plan" onPress={() => setAsking(false)} disabled={busy} />
            </Card>
          ) : (
            <Button kind="quiet" label="Restore default plan…" onPress={() => setAsking(true)} />
          )}
          <Text tone="muted" size={12} style={{ textAlign: "center" }} onPress={() => void Linking.openURL("https://wger.de")}>
            Exercise library includes content from wger.de (CC BY-SA)
          </Text>
        </View>
      )}
    </Screen>
  );
}
