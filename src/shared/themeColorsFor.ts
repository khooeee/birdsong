import type { AppliedTheme } from "./appliedTheme";
import { mixHex } from "./mixHex";
import { themePresets } from "./themePresets";
import type { ThemeSettings } from "./themeSettings";

const defaultSurfaces = {
  light: { userMessageBackground: "#f6e8df", composerBackground: "#ffffff" },
  dark: { userMessageBackground: "#33261f", composerBackground: "#24201e" },
};

export function themeColorsFor(settings: ThemeSettings, appearance: AppliedTheme) {
  const custom = settings.preset === "custom" ? settings.custom : null;
  const preset = settings.preset === "custom" ? custom?.base ?? "birdsong" : settings.preset;
  const overrides = custom?.[appearance] ?? {};
  const colors = { ...themePresets[preset][appearance], ...overrides };
  const defaults = themePresets.birdsong[appearance];
  const personalized = (Object.keys(defaults) as Array<keyof typeof defaults>)
    .some((field) => colors[field] !== defaults[field]);
  // Match the sRGB mixes in palette.css for the color pickers, which need hex values.
  const surfaces = personalized ? {
    userMessageBackground: mixHex(colors.background, colors.accent, 0.12),
    composerBackground: mixHex(colors.background, colors.emphasizedText, 0.07),
  } : defaultSurfaces[appearance];
  return { colors: { ...surfaces, ...colors }, personalized, overrides };
}
