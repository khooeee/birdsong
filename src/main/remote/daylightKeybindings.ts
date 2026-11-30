import { bindingScope, keybindingIds, type KeybindingOverrides } from "../../shared/keybindings/keybindings";
import { resolveKeybinding } from "../../shared/keybindings/resolveKeybinding";

/** Only keyboard commands supported by Daylight go over the remote connection. */
export function daylightKeybindings(overrides: KeybindingOverrides): Record<string, readonly string[]> {
  return Object.fromEntries(keybindingIds.filter((id) => bindingScope(id, "daylight"))
    .map((id) => [id, resolveKeybinding(id, overrides, "daylight")]));
}
