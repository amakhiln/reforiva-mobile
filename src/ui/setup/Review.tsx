import { useState } from "react";
import { Pressable, View } from "react-native";
import { EATING_GOALS, STEPS, eatingGoal, nutritionRow, reviewRows, type Answers, type StepId } from "@/lib/intake";
import { Button } from "@/ui/Button";
import { Card } from "@/ui/Card";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";
import { Choices } from "./Choices";

type Props = { answers: Answers; onEdit: (step: StepId) => void; onChange: (patch: Answers) => void; onDelete: () => void; busy: boolean };

export function Review({ answers, onEdit, onChange, onDelete, busy }: Props) {
  const { colors } = useTheme();
  const [confirm, setConfirm] = useState(false);
  // answers grouped by the section they belong to, in the order of the questions
  const groups: { section: string; rows: ReturnType<typeof reviewRows> }[] = [];
  for (const r of reviewRows(answers)) {
    const section = STEPS[r.step].section;
    const last = groups[groups.length - 1];
    if (last?.section === section) last.rows.push(r);
    else groups.push({ section, rows: [r] });
  }
  return (
    <View style={{ gap: 20 }}>
      {groups.map((g) => (
        <View key={g.section} style={{ gap: 8 }}>
          <Text tone="muted" size={12} weight="700" accessibilityRole="header">{g.section.toUpperCase()}</Text>
          <View style={{ borderRadius: radius.lg, backgroundColor: colors.surface, overflow: "hidden" }}>
            {g.rows.map((r, i) => (
              <Pressable
                key={r.step}
                accessibilityRole="button"
                accessibilityLabel={`Edit ${r.label}: ${r.value}`}
                onPress={() => onEdit(r.step)}
                style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 56, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}
              >
                <View style={{ flex: 1 }}>
                  <Text tone="muted" size={12} weight="600">{r.label}</Text>
                  <Text size={15}>{r.value}</Text>
                </View>
                <Text tone="accent" size={13} weight="700">Edit</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
      {nutritionRow(answers) && !answers.see_professional && (
        <View style={{ gap: 8 }}>
          <Text tone="muted" size={12} weight="700">EATING GOAL FOR YOUR CALORIE TARGETS</Text>
          <Choices label="Eating goal" columns={3} options={EATING_GOALS} selected={[eatingGoal(answers)]} onPick={(eating_goal) => onChange({ eating_goal })} />
        </View>
      )}
      {confirm ? (
        <Card>
          <Text size={14}>This deletes every setup answer and your questions to Via. Your nutrition profile, if you have one, is deleted separately on the Nutrition screen.</Text>
          <Button label="Delete answers" onPress={onDelete} busy={busy} />
          <Button kind="quiet" label="Keep" onPress={() => setConfirm(false)} />
        </Card>
      ) : (
        <Button kind="quiet" label="Delete my answers" onPress={() => setConfirm(true)} />
      )}
    </View>
  );
}
