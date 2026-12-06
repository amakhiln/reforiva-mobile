import { render, screen } from "@testing-library/react-native";
import { ExerciseMedia } from "./ExerciseMedia";

process.env.EXPO_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
const base = { id: "e1", name: "Bench Press", main_muscles: null, purpose: null, form_instructions: null, common_mistakes: null, alternatives: null, video_url: null, is_timed: false };

test("each picture shows its author and licence, and the source credit links to wger", async () => {
  await render(
    <ExerciseMedia exercise={{ ...base, source: "wger", license: "CC-BY-SA 4.0", author: "Someone", exercise_media: [{ id: "m1", kind: "image", storage_path: "a/b.png", license: "CC-BY-SA 3.0", author: "Photographer", is_main: true, sort_order: 0 }] }} />,
  );
  expect(screen.getByText("Photographer · CC-BY-SA 3.0")).toBeTruthy();
  expect(screen.getByText(/Source:/)).toBeTruthy();
  expect(screen.getByText(/Someone · CC-BY-SA 4.0/)).toBeTruthy();
  expect(screen.getByLabelText("Bench Press demonstration").props.source.uri).toBe("https://x.supabase.co/storage/v1/object/public/exercise-media/a/b.png");
});

test("an exercise with no media and no wger source renders nothing", async () => {
  await render(<ExerciseMedia exercise={{ ...base, exercise_media: [] }} />);
  expect(screen.toJSON()).toBeNull();
});
