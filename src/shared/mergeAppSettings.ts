import type { AppSettings } from "./appSettings";
import { parseKeybindingOverrides } from "./keybindings/parseKeybindingOverrides";
import { defaultAppSettings } from "./defaultAppSettings";
import { isLocalTime } from "./isLocalTime";

export function mergeAppSettings(partial?: Partial<AppSettings> | null): AppSettings {
  const defaults = defaultAppSettings();
  return {
    ...defaults,
    ...partial,
    keybindings: parseKeybindingOverrides(partial?.keybindings) ?? {},
    snoozeNextDayEnabled: partial?.snoozeNextDayEnabled === true,
    snoozeNextDayTime: isLocalTime(partial?.snoozeNextDayTime) ? partial.snoozeNextDayTime : defaults.snoozeNextDayTime,
  };
}
