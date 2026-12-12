import { useState } from "react";
import { View } from "react-native";
import {
  ALLERGIES, CUISINES, DIETS, EQUIPMENT, EXPERIENCE, HEALTH, INJURIES, MEALS, MINUTES, NAME_MAX, NOTE_MAX, SEXES, WEEKDAYS,
  goalOptions, healthFlags, reviewRows, toggleChoice, type Answers, type Option, type StepId,
} from "@/lib/intake";
import { Button } from "@/ui/Button";
import { AuthField } from "@/ui/auth/AuthField";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";
import { Choices } from "./Choices";
import { LookPicker } from "./LookPicker";

function Num({ label, value, onChange, placeholder }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void; placeholder?: string }) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  return (
    <AuthField
      label={label}
      keyboardType="decimal-pad"
      value={text}
      placeholder={placeholder}
      onChangeText={(raw) => {
        const next = raw.replace(/[^\d.]/g, "").slice(0, 5);
        setText(next);
        const n = Number(next);
        onChange(next !== "" && Number.isFinite(n) ? n : undefined);
      }}
    />
  );
}

function HealthCheck({ answers, onChange }: { answers: Answers; onChange: (patch: Answers) => void }) {
  const { colors } = useTheme();
  const [said, setSaid] = useState<Record<string, boolean>>({});
  const saved = reviewRows(answers).find((r) => r.step === "health")?.value;

  function answer(id: string, yes: boolean) {
    const next = { ...said, [id]: yes };
    setSaid(next);
    // a result exists only once every line is answered
    const complete = HEALTH.every((h) => next[h.id] !== undefined);
    onChange(complete ? healthFlags(HEALTH.filter((h) => next[h.id]).map((h) => h.id)) : { training_caution: undefined, see_professional: undefined });
  }

  return (
    <View style={{ gap: 8 }}>
      <Button
        kind="quiet"
        label="None of these"
        onPress={() => {
          setSaid(Object.fromEntries(HEALTH.map((h) => [h.id, false])));
          onChange(healthFlags([]));
        }}
      />
      {answers.training_caution !== undefined && Object.keys(said).length === 0 && (
        <Text size={14} style={{ backgroundColor: colors.surface2, borderRadius: radius.md, padding: 12 }}>{`Saved result: ${saved}. Answer again to change it, or continue.`}</Text>
      )}
      {HEALTH.map((h) => (
        <View key={h.id} style={{ borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 8 }}>
          <Text size={14}>{h.text}</Text>
          <Choices
            label={h.text}
            options={[{ id: "yes", label: "Yes" }, { id: "no", label: "No" }]}
            selected={said[h.id] === undefined ? [] : [said[h.id] ? "yes" : "no"]}
            onPick={(v) => answer(h.id, v === "yes")}
          />
        </View>
      ))}
      {answers.training_caution && <Text accessibilityRole="alert" size={14} style={{ backgroundColor: colors.accentSoft, borderRadius: radius.md, padding: 12 }}>Please check with a doctor before you start training.</Text>}
      {answers.see_professional && <Text accessibilityRole="alert" size={14} style={{ backgroundColor: colors.accentSoft, borderRadius: radius.md, padding: 12 }}>I won’t set calorie targets. A doctor or a registered dietitian is the right person for that.</Text>}
    </View>
  );
}

/** The input for one setup question. It only reports what the user chose or typed. */
export function Question({ step, answers: a, onChange }: { step: StepId; answers: Answers; onChange: (patch: Answers) => void }) {
  const pickOne = <T extends string | number>(label: string, options: Option<T>[], value: T | undefined, key: keyof Answers, columns?: number) => (
    <Choices label={label} options={options} selected={value === undefined ? [] : [value]} onPick={(id) => onChange({ [key]: id })} columns={columns} />
  );
  const pickMany = (label: string, options: Option<string>[], key: "injuries" | "equipment" | "allergies") => (
    <Choices label={label} options={options} selected={a[key] ?? []} onPick={(id) => onChange({ [key]: toggleChoice(a[key] ?? [], id) })} />
  );

  switch (step) {
    case "name":
      return <AuthField label="Your name (optional)" value={a.name ?? ""} maxLength={NAME_MAX} onChangeText={(name) => onChange({ name })} autoComplete="name" />;
    case "birth_year":
      return <Num label="Year of birth" placeholder="e.g. 1995" value={a.birth_year} onChange={(birth_year) => onChange({ birth_year })} />;
    case "goal":
      return pickOne("Main goal", goalOptions(a), a.goal, "goal", 1);
    case "look":
      return <LookPicker answers={a} onPick={(look) => onChange({ look })} />;
    case "health":
      return <HealthCheck answers={a} onChange={onChange} />;
    case "injuries":
      return (
        <View style={{ gap: 16 }}>
          {pickMany("Sore or injured areas", INJURIES, "injuries")}
          <AuthField label="Anything to add? (optional)" value={a.injury_note ?? ""} maxLength={NOTE_MAX} onChangeText={(injury_note) => onChange({ injury_note })} />
        </View>
      );
    case "sex":
      return pickOne("Sex", SEXES, a.sex, "sex");
    case "body":
      return (
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}><Num label="Height (cm)" value={a.height_cm} onChange={(height_cm) => onChange({ height_cm })} /></View>
          <View style={{ flex: 1 }}><Num label="Weight (kg)" value={a.weight_kg} onChange={(weight_kg) => onChange({ weight_kg })} /></View>
        </View>
      );
    case "experience":
      return pickOne("Experience", EXPERIENCE, a.experience, "experience", 1);
    case "days":
      return (
        <Choices
          label="Training days"
          columns={4}
          options={WEEKDAYS}
          selected={a.days ?? []}
          onPick={(d) => onChange({ days: (a.days?.includes(d) ? a.days.filter((x) => x !== d) : [...(a.days ?? []), d]).sort((x, y) => x - y) })}
        />
      );
    case "minutes":
      return pickOne("Session length", MINUTES, a.session_minutes, "session_minutes");
    case "equipment":
      return pickMany("Equipment", EQUIPMENT, "equipment");
    case "diet":
      return pickOne("How you eat", DIETS, a.diet, "diet", 1);
    case "allergies":
      return (
        <View style={{ gap: 16 }}>
          {pickMany("Allergies", ALLERGIES, "allergies")}
          <AuthField label="Other allergies (optional)" value={a.allergy_note ?? ""} maxLength={NOTE_MAX} onChangeText={(allergy_note) => onChange({ allergy_note })} />
          <AuthField label="Foods you dislike (optional)" value={a.dislikes ?? ""} maxLength={NOTE_MAX} onChangeText={(dislikes) => onChange({ dislikes })} />
        </View>
      );
    case "meals":
      return pickOne("Meals a day", MEALS, a.meals, "meals", 4);
    case "cuisine":
      return pickOne("Cuisine", CUISINES, a.cuisine, "cuisine");
    default:
      return null;
  }
}
