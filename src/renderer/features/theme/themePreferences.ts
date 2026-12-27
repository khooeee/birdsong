import { applyThemeStyle } from "../../../shared/applyThemeStyle";
import type { AppliedTheme } from "../../../shared/appliedTheme";
import { normalizeThemeSettings } from "../../../shared/normalizeThemeSettings";
import { resolveThemeStyle } from "../../../shared/resolveThemeStyle";
import type { ThemeSettings } from "../../../shared/themeSettings";

const darkMedia = window.matchMedia("(prefers-color-scheme: dark)");
let saved = normalizeThemeSettings();
let preview: ThemeSettings | undefined;

function apply(): void {
  applyThemeStyle(document.documentElement, resolveThemeStyle(preview ?? saved, darkMedia.matches));
}

export const themePreferences = {
  async load(): Promise<void> {
    saved = await window.birdsong.getThemeSettings();
    darkMedia.addEventListener("change", apply);
    window.birdsong.onThemeChanged((theme) => {
      saved = theme;
      apply();
    });
    apply();
  },

  get(): ThemeSettings {
    return saved;
  },

  preview(draft: ThemeSettings, appearance?: AppliedTheme): void {
    preview = appearance ? { ...draft, mode: appearance } : draft;
    apply();
  },

  restore(): void {
    if (!preview) return;
    preview = undefined;
    apply();
  },

  async save(patch: Partial<ThemeSettings>): Promise<void> {
    saved = await window.birdsong.updateThemeSettings(patch);
    apply();
  },
};
