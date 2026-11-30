import type { ThemeColor } from "./themeSettings";

export const themeColorFields: Record<ThemeColor, { label: string; property: string; overrideOnly?: boolean }> = {
  background: { label: "Background", property: "--bg-1" },
  sidebar: { label: "Sidebar", property: "--rail-bg" },
  emphasizedText: { label: "Emphasized Text", property: "--emphasized-text" },
  text: { label: "Text", property: "--text" },
  border: { label: "Borders", property: "--border" },
  accent: { label: "Accent", property: "--accent" },
  userMessageBackground: { label: "User Message Background", property: "--user-message-bg", overrideOnly: true },
  composerBackground: { label: "Composer Background", property: "--composer-bg-override", overrideOnly: true },
};
