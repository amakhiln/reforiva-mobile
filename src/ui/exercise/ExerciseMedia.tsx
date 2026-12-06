import { Image, Linking, View } from "react-native";
import type { Exercise } from "@/lib/types";
import { Text } from "@/ui/Text";
import { radius, useTheme } from "@/ui/theme";

const publicUrl = (path: string) => `${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/exercise-media/${path}`;
const credit = (author: string | null | undefined, license: string | null | undefined) => [author, license].filter(Boolean).join(" · ");

/** Images and video links for a library exercise, each with its author and licence (the licence requires it), plus the source credit. */
export function ExerciseMedia({ exercise }: { exercise: Exercise }) {
  const { colors } = useTheme();
  const media = [...(exercise.exercise_media ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const wger = exercise.source === "wger";
  if (media.length === 0 && !wger) return null; // wger text needs its credit even without media
  const sourceCredit = wger ? credit(exercise.author, exercise.license) : "";
  return (
    <View style={{ gap: 12 }}>
      {media.map((m) => (
        <View key={m.id} style={{ borderRadius: radius.md, backgroundColor: colors.bg, overflow: "hidden" }}>
          {m.kind === "image" ? (
            <Image accessibilityLabel={`${exercise.name} demonstration`} source={{ uri: publicUrl(m.storage_path) }} resizeMode="contain" style={{ width: "100%", height: 240 }} />
          ) : (
            <Text tone="accent" weight="500" style={{ padding: 12 }} onPress={() => void Linking.openURL(publicUrl(m.storage_path))}>Watch video</Text>
          )}
          {credit(m.author, m.license) ? <Text tone="muted" size={12} style={{ padding: 8 }}>{credit(m.author, m.license)}</Text> : null}
        </View>
      ))}
      <Text tone="muted" size={12}>
        {wger ? "Source: " : "Demo media from "}
        <Text tone="accent" size={12} style={{ textDecorationLine: "underline" }} onPress={() => void Linking.openURL((wger && exercise.source_url) || "https://wger.de")}>wger.de</Text>
        {sourceCredit ? ` · ${sourceCredit}` : ""}
      </Text>
    </View>
  );
}
