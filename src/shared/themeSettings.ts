import type { AppliedTheme } from "./appliedTheme";

export type ThemeMode = AppliedTheme | "auto";
export type ThemePreset = "birdsong" | "warm-neutral" | "cool-blue" | "high-contrast";
export type ThemeColor = "background" | "sidebar" | "emphasizedText" | "text" | "border" | "accent"
  | "userMessageBackground" | "composerBackground";
export type ThemeColors = Partial<Record<ThemeColor, string>>;

export interface ThemeSettings {
  mode: ThemeMode;
  preset: ThemePreset | "custom";
  custom: ({ base: ThemePreset } & Record<AppliedTheme, ThemeColors>) | null;
}
