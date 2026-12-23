import type { ThemeSettings } from "../../../shared/themeSettings";
import { themePreferences } from "../theme/themePreferences";
import { getAppSettingsCache } from "./appSettingsCache";
import { draftFromSettings } from "./draftFromSettings";
import type { SettingsDraft } from "./SettingsDraft";

/** Whether closing Settings now would lose edits that only its Save button keeps. */
export function hasUnsavedSettings(draft: SettingsDraft, theme: ThemeSettings): boolean {
  return JSON.stringify(draft) !== JSON.stringify(draftFromSettings(getAppSettingsCache()))
    || JSON.stringify(theme) !== JSON.stringify(themePreferences.get());
}
