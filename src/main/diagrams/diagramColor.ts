import themeCss from "../../renderer/features/theme/theme.css?raw";
import themeLightCss from "../../renderer/features/theme/themeLight.css?raw";
import type { AppliedTheme } from "../../shared/appliedTheme";
import { resolveThemeStyle } from "../../shared/resolveThemeStyle";
import type { ThemeSettings } from "../../shared/themeSettings";

/** Reads a CSS color property as hex, as the page would: the user's chosen colors first, then the theme's own. */
export function diagramColor(settings: ThemeSettings, theme: AppliedTheme): (property: string) => string {
  const { properties } = resolveThemeStyle({ ...settings, mode: theme }, theme === "dark");
  const css = theme === "light" ? themeLightCss : themeCss;
  return (property) => {
    const color = properties[property] || new RegExp(`${property}:\\s*(#[0-9a-f]{6});`, "i").exec(css)?.[1];
    if (!color) throw new Error(`No ${theme} color for ${property}`);
    return color;
  };
}
