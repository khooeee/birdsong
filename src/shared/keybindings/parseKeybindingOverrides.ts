import {
  bindingScope, keybindingIds, keybindingPlatforms,
  type KeybindingOverrides, type PlatformKeybindings,
} from "./keybindings";
import { keybindingError } from "./validateKeybindings";

function isMap(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/** Read per-platform settings or expand the earlier shared Desktop/Daylight overrides. */
export function parseKeybindingOverrides(value: unknown): KeybindingOverrides | null {
  if (!isMap(value)) return null;
  const legacy = !keybindingPlatforms.some((platform) => Object.hasOwn(value, platform));
  const overrides: KeybindingOverrides = {};
  for (const platform of keybindingPlatforms) {
    if (legacy && platform === "ios") continue;
    const source = legacy ? value : value[platform];
    if (source === undefined) continue;
    if (!isMap(source)) return null;
    const bindings: PlatformKeybindings = {};
    for (const id of keybindingIds) {
      if (!Object.hasOwn(source, id)) continue;
      if (legacy && !bindingScope(id, platform)) continue;
      const chord = source[id];
      if (chord !== null && typeof chord !== "string") return null;
      bindings[id] = chord;
    }
    if (Object.keys(bindings).length) overrides[platform] = bindings;
  }
  return keybindingError(overrides) ? null : overrides;
}
