import type { AppSettings } from "./appSettings";
import { readKeybindingOverrides } from "./keybindings/validateKeybindings";
import { defaultAppSettings } from "./defaultAppSettings";

export function mergeAppSettings(partial?: Partial<AppSettings> | null): AppSettings {
  return { ...defaultAppSettings(), ...partial, keybindings: readKeybindingOverrides(partial?.keybindings) };
}
