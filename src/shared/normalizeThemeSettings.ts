import { themeColorFields } from "./themeColorFields";
import { themePresets } from "./themePresets";
import type { ThemeColor, ThemeColors, ThemePreset, ThemeSettings } from "./themeSettings";

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function isPreset(value: unknown): value is ThemePreset {
  return typeof value === "string" && Object.hasOwn(themePresets, value);
}

function normalizeColors(value: unknown, legacyTextNames: boolean): ThemeColors {
  const parsed = record(value);
  const raw = legacyTextNames
    ? { ...parsed, emphasizedText: parsed.text, text: parsed.mutedText }
    : parsed;
  const colors: ThemeColors = {};
  for (const key of Object.keys(themeColorFields) as ThemeColor[]) {
    const color = raw[key];
    if (typeof color === "string" && /^#[\da-f]{6}$/i.test(color)) colors[key] = color.toLowerCase();
  }
  return colors;
}

export function normalizeThemeSettings(value?: unknown, legacyTextNames = false): ThemeSettings {
  const raw = record(value);
  const mode = raw.mode === "light" || raw.mode === "auto" ? raw.mode : "dark";
  const { base, light, dark } = record(raw.custom);
  const custom = isPreset(base) ? {
    base,
    light: normalizeColors(light, legacyTextNames),
    dark: normalizeColors(dark, legacyTextNames),
  } : null;
  const preset = isPreset(raw.preset) || (raw.preset === "custom" && custom) ? raw.preset : "birdsong";
  return { mode, preset, custom };
}
