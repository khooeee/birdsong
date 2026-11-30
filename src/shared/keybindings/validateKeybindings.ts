import {
  bindingDefinition, bindingInMode, bindingScope, keybindingIds, keybindingPlatforms, platformLabels,
  type KeybindingId, type KeybindingOverrides, type KeybindingPlatform,
} from "./keybindings";
import { isBindingKey } from "./keyChord";
import { modifierOrder, resolveChord, resolveKeybinding } from "./resolveKeybinding";

const modes = ["sessions", "files", "diff"] as const;
const reservedCommon = [
  "Primary+A", "Primary+C", "Primary+V", "Primary+X", "Primary+Z", "Primary+Shift+Z",
  "Primary+Insert", "Shift+Insert", "Primary+0", "Primary+Minus", "Primary+Equal",
  "Primary+Shift+Equal", "Primary+Shift+R", "F11", "F12",
];
const reservedPlatform: Record<KeybindingPlatform, readonly string[]> = {
  mac: [
    "Primary+Q", "Primary+H", "Primary+Alt+H", "Primary+M", "Primary+Tab", "Primary+Shift+Tab",
    "Primary+Space", "Primary+Alt+Space", "Primary+Control+F", "Primary+Alt+I",
    "Primary+ArrowUp", "Primary+ArrowDown",
  ],
  desktop: ["Alt+F4", "Alt+Tab", "Alt+Shift+Tab", "Primary+Shift+I", "Primary+Y"],
  daylight: ["Alt+Tab", "Alt+Shift+Tab", "Primary+Y", "Meta+Space"],
  ios: [
    "Primary+H", "Primary+Tab", "Primary+Shift+Tab", "Primary+Space",
    "Primary+ArrowUp", "Primary+ArrowDown", "Primary+ArrowLeft", "Primary+ArrowRight",
  ],
};

export function validKeybindingChord(id: KeybindingId, platform: KeybindingPlatform, chord: string): boolean {
  if (!bindingScope(id, platform)) return false;
  const tokens = chord.split("+");
  const key = tokens.pop()!;
  const modifiers = ["Primary", ...modifierOrder];
  if (!isBindingKey(key) || modifiers.filter((name) => tokens.includes(name)).join("+") !== tokens.join("+")) return false;
  if (key !== "Escape" && !tokens.some((name) => name !== "Shift") && !/^F\d+$/.test(key)) return false;
  const primary = platform === "mac" || platform === "ios" ? "Meta" : "Control";
  if (tokens.includes("Primary") && tokens.includes(primary)) return false;
  const resolved = resolveChord(chord, platform);
  // These commands are only available inside UI that uses bare Escape to close itself.
  if (resolved === "Escape" && (id === "matchCase" || id === "wholeWord" || (platform === "daylight" && id === "saveFile"))) return false;
  if (platform === "mac") {
    if (resolved === "Meta+ArrowLeft" && id !== "sessionBack") return false;
    if (resolved === "Meta+ArrowRight" && id !== "sessionForward") return false;
  }
  return ![...reservedCommon, ...reservedPlatform[platform]].some((value) => resolveChord(value, platform) === resolved);
}

export function keybindingError(overrides: KeybindingOverrides): string | undefined {
  for (const platform of keybindingPlatforms) {
    const device = platformLabels[platform];
    const bindings = overrides[platform];
    if (bindings !== undefined && (!bindings || typeof bindings !== "object" || Array.isArray(bindings))) {
      return `Invalid keybindings for ${device}.`;
    }
    for (const id of keybindingIds) {
      const value = bindings?.[id];
      if (value === undefined) continue;
      const valid = value === null ? bindingScope(id, platform)
        : typeof value === "string" && validKeybindingChord(id, platform, value);
      if (!valid) return `Choose a different shortcut for ${bindingDefinition(id).label} on ${device}. This combination is reserved or unsupported.`;
    }
    for (const mode of modes) {
      const seen = new Map<string, KeybindingId>();
      for (const id of keybindingIds) {
        if (!bindingInMode(id, platform, mode)) continue;
        for (const chord of resolveKeybinding(id, overrides, platform)) {
          const other = seen.get(chord);
          if (other) {
            return `${bindingDefinition(other).label} and ${bindingDefinition(id).label} use the same shortcut in ${mode} on ${device}.`;
          }
          seen.set(chord, id);
        }
      }
    }
  }
}
