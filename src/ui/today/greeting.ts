/** "Good morning, Akhil": by the hour, with the first name when setup has one. */
export function greeting(hour: number, name: string | null): string {
  const part = hour >= 5 && hour < 12 ? "morning" : hour >= 12 && hour < 17 ? "afternoon" : "evening";
  return name ? `Good ${part}, ${name}` : `Good ${part}`;
}
