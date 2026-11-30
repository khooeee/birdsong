import { readFile } from "node:fs/promises";
import type { KeybindingOverrides } from "../../shared/keybindings/keybindings";
import { keybindingError, readKeybindingOverrides } from "../../shared/keybindings/validateKeybindings";
import { isMissingFile } from "./isMissingFile";
import { keybindingsPath } from "./userDataPaths";
import { writeFileAtomic } from "./writeFileAtomic";

let unmigrated: KeybindingOverrides | undefined;

export const keybindingSettingsStore = {
  async load(legacy: KeybindingOverrides | undefined): Promise<KeybindingOverrides> {
    unmigrated = legacy;
    const fallback = readKeybindingOverrides(legacy);
    try {
      const parsed = JSON.parse(await readFile(keybindingsPath(), "utf8")) as KeybindingOverrides;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || keybindingError(parsed)) {
        throw new Error("Invalid keybindings.");
      }
      unmigrated = undefined;
      return readKeybindingOverrides(parsed);
    } catch (error) {
      if (!isMissingFile(error)) {
        console.warn("[keybindings] Could not read keybindings.json. Preserving the existing file:", error);
        return fallback;
      }
    }
    if (legacy === undefined) return fallback;
    try {
      await this.save(fallback);
    } catch (error) {
      console.warn("[keybindings] Could not create keybindings.json:", error);
    }
    return fallback;
  },

  /** Keep the legacy copy until the dedicated file has been read or written successfully. */
  legacy(): KeybindingOverrides | undefined {
    return unmigrated;
  },

  async save(overrides: KeybindingOverrides): Promise<void> {
    await writeFileAtomic(keybindingsPath(), JSON.stringify(overrides, null, 2) + "\n");
    unmigrated = undefined;
  },
};
