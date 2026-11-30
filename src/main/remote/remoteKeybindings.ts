import { bindingScope, keybindingIds, type KeybindingOverrides, type KeybindingPlatform } from "../../shared/keybindings/keybindings";
import { resolveKeybinding } from "../../shared/keybindings/resolveKeybinding";

/** A remote client receives the effective bindings for its supported commands. */
export function remoteKeybindings(
  overrides: KeybindingOverrides, platform: Extract<KeybindingPlatform, "daylight" | "ios">,
): Record<string, readonly string[]> {
  return Object.fromEntries(keybindingIds.filter((id) => bindingScope(id, platform))
    .map((id) => [id, resolveKeybinding(id, overrides, platform)]));
}
