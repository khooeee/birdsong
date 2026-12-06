import { bindingInMode, keybindingIds, type KeybindingId, type KeybindingOverrides, type KeybindingPlatform } from "./keybindings";
import { resolveKeybinding } from "./resolveKeybinding";

const modes = ["sessions", "files", "diff", "new-session"] as const;

export function* keybindingConflicts(overrides: KeybindingOverrides, platform: KeybindingPlatform) {
  for (const mode of modes) {
    const seen = new Map<string, KeybindingId>();
    for (const id of keybindingIds) {
      if (!bindingInMode(id, platform, mode)) continue;
      for (const chord of resolveKeybinding(id, overrides, platform)) {
        const first = seen.get(chord);
        if (!first) seen.set(chord, id);
        else if (first !== id) yield { first, second: id, mode };
      }
    }
  }
}
