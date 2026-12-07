import {
  keybindingIds, keybindingPlatforms,
  type KeybindingOverrides, type PlatformKeybindings,
} from "./keybindings";
import { unbindShadowedDefaults } from "./unbindShadowedDefaults";
import { keybindingError } from "./validateKeybindings";

function isMap(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function parseKeybindingOverrides(value: unknown): KeybindingOverrides | null {
  if (!isMap(value)) return null;
  const overrides: KeybindingOverrides = {};
  for (const platform of keybindingPlatforms) {
    const source = value[platform];
    if (source === undefined) continue;
    if (!isMap(source)) return null;
    const bindings: PlatformKeybindings = {};
    for (const id of keybindingIds) {
      if (!Object.hasOwn(source, id)) continue;
      const chord = source[id];
      if (chord !== null && typeof chord !== "string") return null;
      bindings[id] = chord;
    }
    if (Object.keys(bindings).length) overrides[platform] = bindings;
  }
  const resolved = unbindShadowedDefaults(overrides);
  return keybindingError(resolved) ? null : resolved;
}
