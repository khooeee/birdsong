import type { AppSettings } from "../../shared/appSettings";

const localKeys = [
  "railWidth",
  "railMode",
  "explorerWidth",
  "editorWordWrap",
  "rightRailWidth",
  "lastCwd",
  "recentCwds",
  "homeCwd",
  "homeAgent",
] as const satisfies readonly (keyof AppSettings)[];

export function splitAppSettings(settings?: Partial<AppSettings>) {
  // Discard settings left by the retired Inworld conversation model.
  const portable: Partial<AppSettings> & { voiceModel?: unknown; voiceReasoning?: unknown } = { ...settings };
  delete portable.voiceModel;
  delete portable.voiceReasoning;
  const local = [];
  for (const key of localKeys) {
    if (portable[key] !== undefined) local.push([key, portable[key]] as const);
    delete portable[key];
  }
  const ephemeral = Object.fromEntries(local) as Partial<Pick<AppSettings, typeof localKeys[number]>>;
  return { portable, ephemeral };
}
