import type { AppliedTheme } from "./appliedTheme";
import type { Theme } from "./appSettings";

/** Concrete light/dark for a persisted choice; "auto" follows `prefersDark`. */
export function resolveTheme(theme: Theme, prefersDark: boolean): AppliedTheme {
  if (theme === "auto") return prefersDark ? "dark" : "light";
  return theme;
}
