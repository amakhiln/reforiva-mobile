import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTheme } from "@/ui/theme";

type Name = keyof typeof Ionicons.glyphMap;
const TABS: { name: string; title: string; icon: Name }[] = [
  { name: "index", title: "Today", icon: "today-outline" },
  { name: "plan", title: "Plan", icon: "list-outline" },
  { name: "progress", title: "Progress", icon: "trending-up-outline" },
  { name: "history", title: "History", icon: "time-outline" },
  { name: "more", title: "More", icon: "ellipsis-horizontal" },
];

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen key={t.name} name={t.name} options={{ title: t.title, tabBarIcon: ({ color, size }) => <Ionicons name={t.icon} size={size} color={color as string} /> }} />
      ))}
    </Tabs>
  );
}
