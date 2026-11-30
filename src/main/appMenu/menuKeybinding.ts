import type { KeybindingId, KeybindingOverrides } from "../../shared/keybindings/keybindings";
import { resolveKeybinding } from "../../shared/keybindings/resolveKeybinding";
import { punctuation } from "../../shared/keybindings/keyChord";

const electronNames: Record<string, string> = {
  Meta: "Super", Control: "Ctrl", ArrowLeft: "Left", ArrowRight: "Right", ArrowUp: "Up", ArrowDown: "Down",
  ...punctuation,
};

export function menuKeybinding(id: KeybindingId, overrides: KeybindingOverrides): string | undefined {
  const mac = process.platform === "darwin";
  const [chord] = resolveKeybinding(id, overrides, mac ? "mac" : "desktop");
  return chord?.split("+").map((key) => key === "Meta" && mac ? "Cmd" : electronNames[key] ?? key).join("+");
}
