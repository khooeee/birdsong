import { resolveTheme } from "./resolveTheme";
import { themeColorFields } from "./themeColorFields";
import { themeColorsFor } from "./themeColorsFor";
import { themePresets } from "./themePresets";
import type { ThemeColor, ThemeSettings } from "./themeSettings";

function onAccent(hex: string): string {
  const components = [1, 3, 5].map((offset) => {
    const srgb = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  const luminance = components[0] * 0.2126 + components[1] * 0.7152 + components[2] * 0.0722;
  return luminance > Math.sqrt(0.05 * 1.05) - 0.05 ? "#000000" : "#ffffff";
}

export function resolveThemeStyle(settings: ThemeSettings, prefersDark: boolean) {
  const appearance = resolveTheme(settings.mode, prefersDark);
  const { colors, personalized, overrides } = themeColorsFor(settings, appearance);
  const defaults = themePresets.birdsong[appearance];
  const properties: Record<string, string> = { "--on-accent": colors.accent === defaults.accent ? "" : onAccent(colors.accent) };
  for (const field of Object.keys(themeColorFields) as ThemeColor[]) {
    const { property, overrideOnly } = themeColorFields[field];
    properties[property] = overrideOnly ? overrides[field] ?? "" : colors[field];
  }
  return { appearance, colors, personalized, properties };
}
