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

/** Drop retired fields and keep other unrecognized settings. */
export function splitAppSettings(settings?: Partial<AppSettings>) {
  const portable: Partial<AppSettings> & {
    lastPrefix?: unknown;
    apnsKeyPath?: unknown;
    composerHeight?: unknown;
  } = { ...settings };
  delete portable.lastPrefix;
  delete portable.apnsKeyPath;
  delete portable.composerHeight;
  const local = [];
  for (const key of localKeys) {
    if (portable[key] !== undefined) local.push([key, portable[key]] as const);
    delete portable[key];
  }
  const ephemeral = Object.fromEntries(local) as Partial<Pick<AppSettings, typeof localKeys[number]>>;
  return { portable, ephemeral };
}
