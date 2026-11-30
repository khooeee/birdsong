import type { AppliedTheme } from "./appliedTheme";
import type { ThemeColor, ThemePreset } from "./themeSettings";

export const themePresets: Record<ThemePreset, { label: string } & Record<AppliedTheme, Record<ThemeColor, string>>> = {
  birdsong: {
    label: "Birdsong",
    light: {
      background: "#fbf9f7", sidebar: "#f4f0ec", text: "#1e1a19",
      mutedText: "#786d67", border: "#e5ded7", accent: "#c0532a",
    },
    dark: {
      background: "#1c1917", sidebar: "#161413", text: "#f3ede8",
      mutedText: "#a3978f", border: "#38312d", accent: "#e2794c",
    },
  },
  "warm-neutral": {
    label: "Warm Neutral",
    light: {
      background: "#f8f4ec", sidebar: "#eee6da", text: "#2d251f",
      mutedText: "#655747", border: "#b7a995", accent: "#8a542b",
    },
    dark: {
      background: "#241d18", sidebar: "#1b1510", text: "#fcf0db",
      mutedText: "#bfae97", border: "#614c3d", accent: "#e3a66f",
    },
  },
  "cool-blue": {
    label: "Cool Blue",
    light: {
      background: "#f1f7fa", sidebar: "#e1edf3", text: "#162c3b",
      mutedText: "#486176", border: "#9db6c5", accent: "#255f8b",
    },
    dark: {
      background: "#182633", sidebar: "#101d2a", text: "#e8f6fa",
      mutedText: "#a0b9ca", border: "#486479", accent: "#79c5eb",
    },
  },
  "high-contrast": {
    label: "High Contrast",
    light: {
      background: "#ffffff", sidebar: "#f5f5f5", text: "#111111",
      mutedText: "#343434", border: "#555555", accent: "#093db7",
    },
    dark: {
      background: "#080808", sidebar: "#101010", text: "#ffffff",
      mutedText: "#d3d3d3", border: "#a6a6a6", accent: "#ffdb52",
    },
  },
};
