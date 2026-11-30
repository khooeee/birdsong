import {
  bindingDefinition, bindingInMode, bindingScope, keybindingIds,
  type KeybindingId, type KeybindingOverrides, type KeybindingPlatform,
} from "./keybindings";
import { isBindingKey } from "./keyChord";
import { modifierOrder, resolveChord, resolveKeybinding } from "./resolveKeybinding";

const platforms = ["mac", "desktop", "daylight"] as const;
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
};

export function validKeybindingChord(id: KeybindingId, chord: string): boolean {
  const tokens = chord.split("+");
  const key = tokens.pop()!;
  const modifiers = ["Primary", ...modifierOrder];
  if (!isBindingKey(key) || modifiers.filter((name) => tokens.includes(name)).join("+") !== tokens.join("+")) return false;
  if (key === "Escape") return id === "stopAgent" && tokens.length === 0;
  if (!tokens.some((name) => name !== "Shift") && !/^F\d+$/.test(key)) return false;
  return platforms.filter((platform) => bindingScope(id, platform)).every((platform) => {
    if (tokens.includes("Primary") && tokens.includes(platform === "mac" ? "Meta" : "Control")) return false;
    const resolved = resolveChord(chord, platform);
    if (platform === "mac") {
      if (resolved === "Meta+ArrowLeft" && id !== "sessionBack") return false;
      if (resolved === "Meta+ArrowRight" && id !== "sessionForward") return false;
    }
    const reserved = [...reservedCommon, ...reservedPlatform[platform]];
    return !reserved.some((value) => resolveChord(value, platform) === resolved);
  });
}

export function keybindingError(overrides: KeybindingOverrides): string | undefined {
  for (const id of keybindingIds) {
    const value = overrides[id];
    if (value != null && (typeof value !== "string" || !validKeybindingChord(id, value))) {
      return `Choose a different shortcut for ${bindingDefinition(id).label}. This combination is reserved or unsupported.`;
    }
  }
  for (const platform of platforms) {
    for (const mode of modes) {
      const seen = new Map<string, KeybindingId>();
      for (const id of keybindingIds) {
        if (!bindingInMode(id, platform, mode)) continue;
        for (const chord of resolveKeybinding(id, overrides, platform)) {
          const other = seen.get(chord);
          if (other) {
            const device = { mac: "Mac", desktop: "Linux", daylight: "Daylight" }[platform];
            return `${bindingDefinition(other).label} and ${bindingDefinition(id).label} use the same shortcut in ${mode} on ${device}.`;
          }
          seen.set(chord, id);
        }
      }
    }
  }
}

export function readKeybindingOverrides(value: unknown): KeybindingOverrides {
  if (!value || typeof value !== "object") return {};
  const overrides: KeybindingOverrides = {};
  for (const id of keybindingIds) {
    if (!Object.hasOwn(value, id)) continue;
    const chord = (value as Record<string, unknown>)[id];
    if (chord === null || (typeof chord === "string" && validKeybindingChord(id, chord))) overrides[id] = chord;
  }
  return keybindingError(overrides) ? {} : overrides;
}
