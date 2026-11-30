import { useSyncExternalStore } from "react";
import type { KeybindingId } from "../../../shared/keybindings/keybindings";
import { keyChord } from "../../../shared/keybindings/keyChord";
import { resolveKeybinding } from "../../../shared/keybindings/resolveKeybinding";
import { getAppSettingsCache, subscribeAppSettings } from "../settings/appSettingsCache";
import { isMac } from "./isMac";

export const desktopPlatform = isMac ? "mac" : "desktop";

export function chordFromEvent(event: KeyboardEvent): string | null {
  if (event.isComposing || event.getModifierState("AltGraph")) return null;
  return keyChord({
    key: event.key, code: event.code, control: event.ctrlKey, alt: event.altKey,
    shift: event.shiftKey, meta: event.metaKey,
  });
}

export function matchesKeybinding(event: KeyboardEvent, id: KeybindingId): boolean {
  const chord = chordFromEvent(event);
  return chord !== null && resolveKeybinding(id, getAppSettingsCache().keybindings, desktopPlatform).includes(chord);
}

export function useKeybindingOverrides() {
  return useSyncExternalStore(subscribeAppSettings, () => getAppSettingsCache().keybindings);
}
