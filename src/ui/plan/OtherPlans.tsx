import { useRef, useState } from "react";
import { View } from "react-native";
import { formatShortDate, localISO } from "@/lib/dates";
import type { EarlierPlan } from "@/lib/plans";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Text } from "@/ui/Text";

/** Earlier plans, each of which can be switched back on. The one in use then joins this list. */
export function OtherPlans({ plans, onSwitch }: { plans: EarlierPlan[]; onSwitch: (id: string) => Promise<void> }) {
  const [asking, setAsking] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false); // set at once, so a second tap in the same moment is ignored

  async function switchTo(id: string) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await onSwitch(id);
      setAsking(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn’t switch plans");
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  if (!plans.length) return null;
  return (
    <View style={{ gap: 12, paddingTop: 16 }}>
      <Text tone="muted" size={13} weight="600" accessibilityRole="header">YOUR OTHER PLANS</Text>
      <Text tone="muted" size={14}>An older plan may not reflect sore areas or equipment you’ve changed since it was made.</Text>
      {error && <Text tone="danger" size={14} accessibilityRole="alert">{error}</Text>}
      {plans.map((p) => (
        <Card key={p.id}>
          <Text weight="600">{p.name}</Text>
          <Text tone="muted" size={14}>{p.days}</Text>
          <Text tone="muted" size={12}>{`${p.from} · ${formatShortDate(localISO(new Date(p.created_at)))}`}</Text>
          {asking === p.id ? (
            <View style={{ gap: 8 }}>
              <Text size={14}>Switch to this plan? Your current one moves to this list.</Text>
              <Button label="Switch" onPress={() => void switchTo(p.id)} busy={busy} />
              <Button kind="quiet" label="Cancel" onPress={() => setAsking(null)} disabled={busy} />
            </View>
          ) : (
            <Button kind="quiet" label="Use this plan" onPress={() => setAsking(p.id)} disabled={busy} />
          )}
        </Card>
      ))}
    </View>
  );
}
