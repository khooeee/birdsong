import type { AppliedTheme } from "./appliedTheme";
import { themePresets } from "./themePresets";
import type { ThemeColor, ThemeSettings } from "./themeSettings";

export function themeColorsFor(settings: ThemeSettings, appearance: AppliedTheme): Record<ThemeColor, string> {
  if (settings.preset === "custom") {
    const custom = settings.custom;
    return { ...themePresets[custom?.base ?? "birdsong"][appearance], ...custom?.[appearance] };
  }
  return themePresets[settings.preset][appearance];
}
