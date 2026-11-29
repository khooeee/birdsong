import type { AppliedTheme } from "../../../shared/appliedTheme";
import type { Theme } from "../../../shared/appSettings";
import { resolveTheme } from "../../../shared/resolveTheme";
import { getAppSettingsCache } from "../settings/appSettingsCache";

const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");
let systemListenerInstalled = false;

function readStoredTheme(): Theme {
  return getAppSettingsCache().theme;
}

function applyTheme(theme: Theme): void {
  const applied: AppliedTheme = resolveTheme(theme, darkMedia.matches);
  document.documentElement.dataset.theme = applied;
}

/** Re-apply the applied theme when the OS dark/light setting changes, for "auto". */
function installSystemListener(): void {
  if (systemListenerInstalled) return;
  systemListenerInstalled = true;
  darkMedia.addEventListener("change", () => {
    if (readStoredTheme() === "auto") applyTheme("auto");
  });
}

export function applyStoredTheme(): Theme {
  installSystemListener();
  const theme = readStoredTheme();
  applyTheme(theme);
  return theme;
}
