import { bindingDefinition, type KeybindingId, type KeybindingOverrides, type KeybindingPlatform } from "./keybindings";

export const modifierOrder = ["Control", "Alt", "Shift", "Meta"] as const;

export function resolveChord(chord: string, platform: KeybindingPlatform): string {
  const tokens = chord.split("+");
  const key = tokens.pop()!;
  const modifiers = tokens.map((modifier) => modifier === "Primary"
    ? (platform === "mac" ? "Meta" : "Control")
    : modifier);
  return [...modifierOrder.filter((modifier) => modifiers.includes(modifier)), key].join("+");
}

export function resolveKeybinding(
  id: KeybindingId, overrides: KeybindingOverrides, platform: KeybindingPlatform,
): readonly string[] {
  const value = overrides[id];
  if (value === null) return [];
  const definition = bindingDefinition(id);
  const defaults = (platform === "mac" ? definition.macKeys : undefined) ?? definition.keys;
  return (value === undefined ? defaults : [value]).map((chord) => resolveChord(chord, platform));
}
