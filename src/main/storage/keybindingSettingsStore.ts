import { readFile } from "node:fs/promises";
import type { KeybindingOverrides } from "../../shared/keybindings/keybindings";
import { parseKeybindingOverrides } from "../../shared/keybindings/parseKeybindingOverrides";
import { isMissingFile } from "./isMissingFile";
import { keybindingsPath } from "./userDataPaths";
import { writeFileAtomic } from "./writeFileAtomic";

export const keybindingSettingsStore = {
  async load(): Promise<KeybindingOverrides> {
    try {
      const parsed = parseKeybindingOverrides(JSON.parse(await readFile(keybindingsPath(), "utf8")));
      if (!parsed) throw new Error("Invalid keybindings.");
      return parsed;
    } catch (error) {
      if (!isMissingFile(error)) {
        console.warn("[keybindings] Could not read keybindings.json. Preserving the existing file:", error);
      }
      return {};
    }
  },

  async save(overrides: KeybindingOverrides): Promise<void> {
    await writeFileAtomic(keybindingsPath(), JSON.stringify(overrides, null, 2) + "\n");
  },
};
