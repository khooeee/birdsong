import type { KeybindingId } from "../../../shared/keybindings/keybindings";
import { punctuation } from "../../../shared/keybindings/keyChord";
import { keybindingLabel } from "../../../shared/keybindings/keybindingLabel";
import { resolveKeybinding } from "../../../shared/keybindings/resolveKeybinding";
import { desktopPlatform, useKeybindingOverrides } from "./desktopKeybindings";

const ariaNames: Record<string, string> = punctuation;

export function useKeybindingHints() {
  const overrides = useKeybindingOverrides();
  return (id: KeybindingId, label?: string) => {
    const chords = resolveKeybinding(id, overrides, desktopPlatform);
    const shortcut = keybindingLabel(chords, desktopPlatform);
    const keys = chords.map((chord) => chord.split("+").map((key) => ariaNames[key] ?? key).join("+")).join(" ");
    return {
      shortcut: shortcut || undefined,
      keys: keys || undefined,
      tooltip: label && (shortcut ? `${label} (${shortcut})` : label),
    };
  };
}
