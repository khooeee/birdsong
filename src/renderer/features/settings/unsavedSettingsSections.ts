import type { AppSettings } from "../../../shared/appSettings";
import { keybindingIds, keybindingPlatforms } from "../../../shared/keybindings/keybindings";
import { normalizeThemeSettings } from "../../../shared/normalizeThemeSettings";
import { sameNameSet } from "../../../shared/sameNameSet";
import type { ThemeSettings } from "../../../shared/themeSettings";
import { patchFromDraft } from "./patchFromDraft";
import type { SettingsDraft } from "./SettingsDraft";
import type { SettingsSection } from "./SettingsSection";

type Field = keyof SettingsDraft & keyof AppSettings;

const sectionByField: Record<Field, SettingsSection> = {
  soundEnabled: "general",
  promptSuggestions: "general",
  pinOnSend: "general",
  resumeOnLaunch: "general",
  sessionListMax: "general",
  historyMaxGb: "general",
  historyMaxMonths: "general",
  askAgentPermissions: "agent",
  agentQuestions: "agent",
  agentOrder: "agent",
  autoContinue: "agent",
  autoContinueAgents: "agent",
  homeCwd: "home",
  homeAgent: "home",
  keybindings: "keybindings",
  remoteEnabled: "mobile",
  controlPort: "mobile",
  tailscaleServePort: "mobile",
  lanEnabled: "mobile",
  lanPort: "mobile",
  apnsKeyId: "mobile",
  apnsTeamId: "mobile",
  otlpEndpoint: "opentelemetry",
  voiceName: "voice",
  voiceLanguage: "voice",
  voiceIdleMinutes: "voice",
  snoozeNextDayEnabled: "snoozes",
  snoozeNextDayTime: "snoozes",
  snoozeTypes: "snoozes",
};

/** Compare what the Settings footer would save, regardless of which panel is open. */
export function unsavedSettingsSections(
  draft: SettingsDraft, saved: AppSettings, theme: ThemeSettings, savedTheme: ThemeSettings,
): Set<SettingsSection> {
  const sections = new Set<SettingsSection>();
  if (draft.sandboxKeys) sections.add("sandbox");
  if (draft.mcpServers !== null) sections.add("mcp");
  if (draft.voicePreferences !== null || draft.voiceKey !== null) sections.add("voice");
  if (JSON.stringify(normalizeThemeSettings(theme)) !== JSON.stringify(savedTheme)) sections.add("theme");

  const patch = patchFromDraft(draft, saved);
  for (const key of Object.keys(sectionByField) as Field[]) {
    if (patch[key] === undefined || patch[key] === saved[key]) continue;
    // Rechecking an agent or reassigning a shortcut can change key order.
    if (key === "autoContinueAgents" && sameNameSet(patch[key], saved[key])) continue;
    if (key === "keybindings" && keybindingPlatforms.every((platform) =>
      keybindingIds.every((id) => patch.keybindings?.[platform]?.[id] === saved.keybindings[platform]?.[id]))) continue;
    if (JSON.stringify(patch[key]) !== JSON.stringify(saved[key])) sections.add(sectionByField[key]);
  }
  return sections;
}
