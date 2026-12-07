import { keybindingPlatforms, type KeybindingId, type KeybindingOverrides } from "./keybindings";
import { keybindingConflicts } from "./keybindingConflicts";

/**
 * Saved overrides can collide with a default that changed in a later release.
 * The user's explicit choice wins: the colliding default is unbound instead of
 * the whole file being rejected. Conflicts between two explicit overrides stay.
 */
export function unbindShadowedDefaults(overrides: KeybindingOverrides): KeybindingOverrides {
  const result: KeybindingOverrides = { ...overrides };
  for (const platform of keybindingPlatforms) {
    const bindings = result[platform];
    if (!bindings) continue;
    const explicit = (id: KeybindingId) => Object.hasOwn(bindings, id);
    const shadowed = new Set<KeybindingId>();
    for (const { first, second } of keybindingConflicts(result, platform)) {
      if (explicit(first) && !explicit(second)) shadowed.add(second);
      else if (explicit(second) && !explicit(first)) shadowed.add(first);
    }
    if (!shadowed.size) continue;
    result[platform] = { ...bindings, ...Object.fromEntries([...shadowed].map((id) => [id, null])) };
  }
  return result;
}
