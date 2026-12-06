import { readFile } from "node:fs/promises";
import { isRecord } from "../../shared/isRecord";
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

  async load(): Promise<void> {
    current = normalizeThemeSettings();
    try {
      const saved: unknown = JSON.parse(await readFile(themePath(), "utf8"));
      if (!isRecord(saved) || saved.version !== 2) throw new Error("Invalid theme version.");
      current = normalizeThemeSettings(saved);
      return;
    } catch (error) {
      if (!isMissingFile(error)) {
        console.warn("[theme] Could not read theme.json:", error);
        return;
      }
    }
    try {
      await this.update(current);
    } catch (error) {
      console.warn("[theme] Could not create theme.json:", error);
    }
  },

  update(patch: Partial<ThemeSettings>): Promise<ThemeSettings> {
    const write = pending.then(async () => {
      const next = normalizeThemeSettings({ ...current, ...patch });
      await writeFileAtomic(themePath(), JSON.stringify({ version: 2, ...next }, null, 2) + "\n");
      current = next;
      return next;
    });
    pending = write.catch(() => undefined);
    return write;
  },
};
