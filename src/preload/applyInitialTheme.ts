import { INITIAL_THEME_ARG } from "../shared/initialThemeArg";
import { applyThemeStyle } from "../shared/applyThemeStyle";
import { normalizeThemeSettings } from "../shared/normalizeThemeSettings";
import { resolveThemeStyle } from "../shared/resolveThemeStyle";

/** Apply the saved theme before the first paint, so launch never flashes the default one. */
export function applyInitialTheme(): void {
  const arg = process.argv.find((value) => value.startsWith(INITIAL_THEME_ARG));
  if (!arg) return;
  let settings;
  try {
    settings = normalizeThemeSettings(JSON.parse(arg.slice(INITIAL_THEME_ARG.length)));
  } catch {
    return;
  }
  const theme = resolveThemeStyle(settings, false);
  if (document.documentElement) {
    applyThemeStyle(document.documentElement, theme);
    return;
  }
  // Preload runs before <html> is parsed; wait for it.
  const observer = new MutationObserver(() => {
    if (!document.documentElement) return;
    applyThemeStyle(document.documentElement, theme);
    observer.disconnect();
  });
  observer.observe(document, { childList: true });
}
