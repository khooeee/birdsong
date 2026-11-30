import type { AppliedTheme } from "./appliedTheme";
import { themePresets } from "./themePresets";
import type { ThemeSettings } from "./themeSettings";

const defaultSurfaces = {
  light: { userMessageBackground: "#f6e8df", composerBackground: "#ffffff" },
  dark: { userMessageBackground: "#33261f", composerBackground: "#24201e" },
};

/** Match the sRGB mixes in palette.css for the color pickers, which need hex values. */
function mixHex(background: string, tint: string, weight: number): string {
  const channels = [1, 3, 5].map((offset) => {
    const base = parseInt(background.slice(offset, offset + 2), 16);
    const color = parseInt(tint.slice(offset, offset + 2), 16);
    return Math.round(base * (1 - weight) + color * weight).toString(16).padStart(2, "0");
  });
  return "#" + channels.join("");
}

export function themeColorsFor(settings: ThemeSettings, appearance: AppliedTheme) {
  const custom = settings.preset === "custom" ? settings.custom : null;
  const preset = settings.preset === "custom" ? custom?.base ?? "birdsong" : settings.preset;
  const overrides = custom?.[appearance] ?? {};
  const colors = { ...themePresets[preset][appearance], ...overrides };
  const defaults = themePresets.birdsong[appearance];
  const personalized = (Object.keys(defaults) as Array<keyof typeof defaults>)
    .some((field) => colors[field] !== defaults[field]);
  const surfaces = personalized ? {
    userMessageBackground: mixHex(colors.background, colors.accent, 0.12),
    composerBackground: mixHex(colors.background, colors.emphasizedText, 0.07),
  } : defaultSurfaces[appearance];
  return { colors: { ...surfaces, ...colors }, personalized, overrides };
}
