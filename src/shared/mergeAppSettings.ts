import type { AppSettings } from "./appSettings";
import { parseKeybindingOverrides } from "./keybindings/parseKeybindingOverrides";
import { defaultAppSettings } from "./defaultAppSettings";

export function mergeAppSettings(partial?: Partial<AppSettings> | null): AppSettings {
  return { ...defaultAppSettings(), ...partial, keybindings: parseKeybindingOverrides(partial?.keybindings) ?? {} };
}
