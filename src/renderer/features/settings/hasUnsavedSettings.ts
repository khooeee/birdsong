import type { AppSettings } from "../../../shared/appSettings";
import { keybindingIds, keybindingPlatforms } from "../../../shared/keybindings/keybindings";
import { sameNameSet } from "../../../shared/sameNameSet";
import { patchFromDraft } from "./patchFromDraft";
import type { SettingsDraft } from "./SettingsDraft";

/** Compare the values Save would write. Rechecking an agent or reassigning a shortcut can change key order. */
export function hasUnsavedSettings(draft: SettingsDraft, saved: AppSettings): boolean {
  if (draft.mcpServers !== null || draft.voicePreferences !== null || draft.voiceKey !== null) return true;
  const { keybindings, autoContinueAgents, ...fields } = patchFromDraft(draft, saved);
  if (autoContinueAgents && !sameNameSet(autoContinueAgents, saved.autoContinueAgents)) return true;
  if (keybindings && keybindingPlatforms.some((platform) =>
    keybindingIds.some((id) => keybindings[platform]?.[id] !== saved.keybindings[platform]?.[id]))) return true;

  return (Object.keys(fields) as (keyof typeof fields)[]).some((key) =>
    JSON.stringify(fields[key]) !== JSON.stringify(saved[key]));
}
