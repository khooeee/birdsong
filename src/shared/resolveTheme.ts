import type { AppliedTheme } from "./appliedTheme";
import type { ThemeMode } from "./themeSettings";

/** Concrete light/dark for a persisted choice; "auto" follows `prefersDark`. */
export function resolveTheme(theme: ThemeMode, prefersDark: boolean): AppliedTheme {
  if (theme === "auto") return prefersDark ? "dark" : "light";
  return theme;
}
