import { Linking, View } from "react-native";
import type { Exercise } from "@/lib/types";
import { Text } from "@/ui/Text";
import { ExerciseMedia } from "./ExerciseMedia";

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  if (!value) return null;
  return (
    <View style={{ gap: 2 }}>
      <Text tone="muted" size={12} weight="600">{label.toUpperCase()}</Text>
      <Text>{value}</Text>
    </View>
  );
}

/** Everything the library knows about an exercise: guide text, media and a demo link. */
export function ExerciseDetails({ exercise: ex }: { exercise: Exercise }) {
  return (
    <View style={{ gap: 12 }}>
      <Row label="Main muscles" value={ex.main_muscles} />
      <Row label="Equipment" value={ex.equipment} />
      <Row label="Purpose" value={ex.purpose} />
      <Row label="How to" value={ex.form_instructions} />
      <Row label="Avoid" value={ex.common_mistakes} />
      <Row label="No equipment? Try" value={ex.alternatives} />
      <ExerciseMedia exercise={ex} />
      {ex.video_url ? <Text tone="accent" weight="500" onPress={() => void Linking.openURL(ex.video_url as string)}>Watch a demo</Text> : null}
    </View>
  );
}
