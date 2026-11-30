import type { AppliedTheme } from "./appliedTheme";
import type { ThemeColor, ThemePreset } from "./themeSettings";

type PresetColors = Record<Exclude<ThemeColor, "userMessageBackground" | "composerBackground">, string>;

export const themePresets: Record<ThemePreset, { label: string } & Record<AppliedTheme, PresetColors>> = {
  birdsong: {
    label: "Birdsong",
    light: {
      background: "#fbf9f7", sidebar: "#f4f0ec", emphasizedText: "#1e1a19",
      text: "#786d67", border: "#e5ded7", accent: "#c0532a",
    },
    dark: {
      background: "#1c1917", sidebar: "#161413", emphasizedText: "#f3ede8",
      text: "#a3978f", border: "#38312d", accent: "#e2794c",
    },
  },
  "warm-neutral": {
    label: "Warm Neutral",
    light: {
      background: "#f8f4ec", sidebar: "#eee6da", emphasizedText: "#2d251f",
      text: "#655747", border: "#b7a995", accent: "#8a542b",
    },
    dark: {
      background: "#241d18", sidebar: "#1b1510", emphasizedText: "#fcf0db",
      text: "#bfae97", border: "#614c3d", accent: "#e3a66f",
    },
  },
  "cool-blue": {
    label: "Cool Blue",
    light: {
      background: "#f1f7fa", sidebar: "#e1edf3", emphasizedText: "#162c3b",
      text: "#486176", border: "#9db6c5", accent: "#255f8b",
    },
    dark: {
      background: "#182633", sidebar: "#101d2a", emphasizedText: "#e8f6fa",
      text: "#a0b9ca", border: "#486479", accent: "#79c5eb",
    },
  },
  "high-contrast": {
    label: "High Contrast",
    light: {
      background: "#ffffff", sidebar: "#f5f5f5", emphasizedText: "#111111",
      text: "#343434", border: "#555555", accent: "#093db7",
    },
    dark: {
      background: "#080808", sidebar: "#101010", emphasizedText: "#ffffff",
      text: "#d3d3d3", border: "#a6a6a6", accent: "#ffdb52",
    },
  },
};
