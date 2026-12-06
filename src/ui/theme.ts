import { useColorScheme } from "react-native";

// Same tokens as the web app's globals.css.
export const palettes = {
  light: {
    bg: "#f3f1ee", surface: "#ffffff", surface2: "#ebe8e4", border: "#dcd8d2", text: "#1a1a1a", muted: "#6b665f",
    accent: "#c2410c", accentInk: "#ffffff", accentSoft: "#fde8dc", danger: "#b42318",
  },
  dark: {
    bg: "#1a1a1a", surface: "#262626", surface2: "#333333", border: "#3d3d3d", text: "#f2f2f2", muted: "#9b9b9b",
    accent: "#ee6124", accentInk: "#1a0d05", accentSoft: "#3a2316", danger: "#f87171",
  },
};

export type Colors = typeof palettes.light;

export function useTheme(): { scheme: "light" | "dark"; colors: Colors } {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return { scheme, colors: palettes[scheme] };
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const radius = { md: 12, lg: 16 };
