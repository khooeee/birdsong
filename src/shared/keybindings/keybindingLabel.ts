import type { KeybindingPlatform } from "./keybindings";
import { punctuation } from "./keyChord";

const names: Record<string, string> = {
  Control: "Ctrl", Meta: "Super", Escape: "Esc",
  ArrowLeft: "Left", ArrowRight: "Right", ArrowUp: "Up", ArrowDown: "Down",
  ...punctuation,
};
const macNames: Record<string, string> = {
  Control: "⌃", Alt: "⌥", Shift: "⇧", Meta: "⌘",
  ArrowLeft: "←", ArrowRight: "→", ArrowUp: "↑", ArrowDown: "↓",
};

export function keybindingLabel(chords: readonly string[], platform: KeybindingPlatform): string {
  const apple = platform === "mac" || platform === "ios";
  return chords.map((chord) => chord.split("+").map((part) =>
    (apple ? macNames[part] : undefined) ?? names[part] ?? part,
  ).join(apple ? "" : "+")).join(" / ");
}
