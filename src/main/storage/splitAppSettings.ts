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
  "cores3DeviceId",
] as const satisfies readonly (keyof AppSettings)[];

const retiredKeys = ["voiceModel", "voiceReasoning", "lanEnabled", "lanPort"] as const;

export function splitAppSettings(settings?: Partial<AppSettings>) {
  // Discard settings left by the retired Inworld conversation model and Wi-Fi link to the CoreS3.
  const portable: Partial<AppSettings> & Partial<Record<typeof retiredKeys[number], unknown>> = { ...settings };
  for (const key of retiredKeys) delete portable[key];
  const local = [];
  for (const key of localKeys) {
    if (portable[key] !== undefined) local.push([key, portable[key]] as const);
    delete portable[key];
  }
  const ephemeral = Object.fromEntries(local) as Partial<Pick<AppSettings, typeof localKeys[number]>>;
  return { portable, ephemeral };
}
