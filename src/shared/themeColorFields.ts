import type { ThemeColor } from "./themeSettings";

export const themeColorFields = {
  background: { label: "Background", property: "--bg-1" },
  sidebar: { label: "Sidebar", property: "--rail-bg" },
  text: { label: "Text", property: "--text" },
  mutedText: { label: "Muted text", property: "--text-dim" },
  border: { label: "Borders", property: "--border" },
  accent: { label: "Accent", property: "--accent" },
} as const satisfies Record<ThemeColor, { label: string; property: string }>;
