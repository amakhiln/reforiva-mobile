import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { loadProgress, PROGRESS_WEEKS } from "@/data/progress";
import { formatCompact } from "@/lib/chartMath";
import { formatShortDate } from "@/lib/dates";
import { formatKg } from "@/lib/progression";
import type { PersonalRecord, WeekRow } from "@/lib/types";
import { Button } from "@/ui/Button";
import { BarChart } from "@/ui/charts/BarChart";
import { ChartCard } from "@/ui/charts/ChartCard";
import { Card } from "@/ui/Card";
import { Screen } from "@/ui/Screen";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";

export function ProgressScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [weeks, setWeeks] = useState<WeekRow[] | null>(null);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [recentSince, setRecentSince] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    loadProgress().then(
      (p) => (setWeeks(p.weeks), setRecords(p.records), setRecentSince(p.recentSince)),
      (e: unknown) => setError(e instanceof Error ? e.message : "Failed to load"),
    );
  }, []);
  useFocusEffect(load);

  const bars = useMemo(
    () => (weeks ?? []).map((w) => ({ key: w.week_start, axisLabel: formatShortDate(w.week_start), value: Number(w.volume), title: `Week of ${formatShortDate(w.week_start)}`, detail: `${w.sessions} ${w.sessions === 1 ? "session" : "sessions"} · ${w.sets} sets` })),
    [weeks],
  );
  const current = weeks?.[weeks.length - 1];
  const previous = weeks && weeks.length > 1 ? weeks[weeks.length - 2] : undefined;
  const hasData = (weeks ?? []).some((w) => w.sets > 0);
  const delta = current && previous && previous.volume > 0 ? ((current.volume - previous.volume) / previous.volume) * 100 : null;

  return (
    <Screen>
      <Text size={26} weight="600" accessibilityRole="header">Progress</Text>
      <Text tone="muted">{`Last ${PROGRESS_WEEKS} weeks`}</Text>
      {error && (
        <Card>
          <Text tone="danger" accessibilityRole="alert">{error}</Text>
          <Button kind="quiet" label="Try again" onPress={load} />
        </Card>
      )}
      {!weeks && !error && <Text tone="muted">Loading…</Text>}
      {weeks && !hasData && (
        <Card>
          <Text size={18} weight="600">Nothing to chart yet</Text>
          <Text tone="muted">Log your first session and your volume and personal bests will appear here.</Text>
        </Card>
      )}
      {weeks && hasData && current && (
        <>
          <View style={{ borderRadius: 24, backgroundColor: colors.accent, padding: 20, gap: 8 }}>
            <Text size={12} weight="600" style={{ color: colors.accentInk, opacity: 0.75 }}>VOLUME THIS WEEK</Text>
            <Text size={48} weight="600" style={{ color: colors.accentInk }}>{`${formatCompact(Math.round(current.volume))} kg`}</Text>
            <Text size={13} weight="600" style={{ color: colors.accentInk, opacity: 0.75 }}>
              {delta == null ? "No earlier week to compare" : `${delta >= 0 ? "+" : "−"}${Math.abs(Math.round(delta))}% vs last week`}
            </Text>
            <Text size={14} style={{ color: colors.accentInk, opacity: 0.85 }}>Total weight you lifted this week: weight × reps, added up for every set. Sets with no weight add 0 kg but still count as sets. The week runs Monday to Sunday.</Text>
            <View style={{ flexDirection: "row", gap: 24, borderTopWidth: 2, borderTopColor: colors.accentInk, paddingTop: 12 }}>
              <View>
                <Text size={11} weight="600" style={{ color: colors.accentInk, opacity: 0.75 }}>SESSIONS</Text>
                <Text size={28} weight="600" style={{ color: colors.accentInk }}>{current.sessions}</Text>
              </View>
              <View>
                <Text size={11} weight="600" style={{ color: colors.accentInk, opacity: 0.75 }}>SETS</Text>
                <Text size={28} weight="600" style={{ color: colors.accentInk }}>{current.sets}</Text>
              </View>
            </View>
          </View>

          <ChartCard
            title="Weekly volume"
            subtitle="Total kg lifted each week (weight × reps, all sets)"
            columns={["Week of", "Sessions", "Sets", "Volume (kg)"]}
            rows={[...weeks].reverse().map((w) => [formatShortDate(w.week_start), String(w.sessions), String(w.sets), formatCompact(Math.round(w.volume))])}
          >
            <BarChart bars={bars} unit="kg" ariaLabel={`Weekly training volume for the last ${PROGRESS_WEEKS} weeks. This week: ${formatCompact(Math.round(current.volume))} kilograms.`} />
          </ChartCard>

          <Text tone="muted" size={13} weight="600" accessibilityRole="header">PERSONAL BESTS</Text>
          {records.length === 0 ? (
            <Card><Text tone="muted">Bests appear once you log weighted sets of 1–12 reps.</Text></Card>
          ) : (
            records.map((r) => (
              <Pressable
                key={r.exercise_id}
                accessibilityRole="button"
                accessibilityLabel={`${r.name}, estimated one rep max ${formatKg(Number(r.e1rm))} kilograms`}
                onPress={() => router.push(`/exercises/${r.exercise_id}` as never)}
                style={{ flexDirection: "row", alignItems: "center", gap: 12, borderRadius: radius.lg, backgroundColor: colors.surface, padding: 16, minHeight: 56 }}
              >
                <View style={{ flex: 1 }}>
                  <Text weight="600" numberOfLines={1} style={{ textTransform: "uppercase", letterSpacing: 0.5 }}>{r.name}</Text>
                  <Text tone="muted" size={13}>{`${formatKg(Number(r.load_kg))} kg × ${r.reps} · ${formatShortDate(r.performed_on)}${r.performed_on >= recentSince ? " · Recent" : ""}`}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text size={20} weight="600">{`${formatKg(Number(r.e1rm))} kg`}</Text>
                  <Text tone="muted" size={11}>Est. 1RM</Text>
                </View>
              </Pressable>
            ))
          )}
        </>
      )}
    </Screen>
  );
}
