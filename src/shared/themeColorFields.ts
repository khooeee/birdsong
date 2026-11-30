import type { ThemeColor } from "./themeSettings";

export const themeColorFields = {
  background: { label: "Background", property: "--bg-1" },
  sidebar: { label: "Sidebar", property: "--rail-bg" },
  emphasizedText: { label: "Emphasized Text", property: "--emphasized-text" },
  text: { label: "Text", property: "--text" },
  border: { label: "Borders", property: "--border" },
  accent: { label: "Accent", property: "--accent" },
} as const satisfies Record<ThemeColor, { label: string; property: string }>;
