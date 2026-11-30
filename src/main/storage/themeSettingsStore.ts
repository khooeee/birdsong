import { readFile } from "node:fs/promises";
import { normalizeThemeSettings } from "../../shared/normalizeThemeSettings";
import type { ThemeSettings } from "../../shared/themeSettings";
import { isMissingFile } from "./isMissingFile";
import { themePath } from "./userDataPaths";
import { writeFileAtomic } from "./writeFileAtomic";

let current = normalizeThemeSettings();
let pending: Promise<unknown> = Promise.resolve();

export const themeSettingsStore = {
  get(): ThemeSettings {
    return current;
  },

  /** Return whether legacy settings can safely drop their theme field. */
  async load(legacyMode: unknown): Promise<boolean> {
    current = normalizeThemeSettings({ mode: legacyMode });
    try {
      current = normalizeThemeSettings(JSON.parse(await readFile(themePath(), "utf8")));
      return true;
    } catch (error) {
      if (!isMissingFile(error)) {
        console.warn("[theme] Could not read theme.json:", error);
        return false;
      }
    }
    try {
      await this.update(current);
      return true;
    } catch (error) {
      console.warn("[theme] Could not create theme.json:", error);
      return false;
    }
  },

  update(patch: Partial<ThemeSettings>): Promise<ThemeSettings> {
    const write = pending.then(async () => {
      const next = normalizeThemeSettings({ ...current, ...patch });
      await writeFileAtomic(themePath(), JSON.stringify(next, null, 2) + "\n");
      current = next;
      return next;
    });
    pending = write.catch(() => undefined);
    return write;
  },
};
