import * as fs from "node:fs/promises";
import type { AppSettings } from "../../shared/appSettings";
import type { PersistedState } from "../../shared/persistedState";
import { isMissingFile } from "./isMissingFile";
import { keybindingSettingsStore } from "./keybindingSettingsStore";
import { splitAppSettings } from "./splitAppSettings";
import { themeSettingsStore } from "./themeSettingsStore";
import { ephemeralPath, statePath } from "./userDataPaths";
import { writeFileAtomic } from "./writeFileAtomic";

interface PortableState {
  version: 2;
  settings?: Partial<AppSettings>;
}

const unreadable = Symbol("unreadable state file");
const emptyLocalState: PersistedState = { version: 1, activeTabId: "", pinned: [], unpinned: [] };
let canWritePortable = true;
let canWriteEphemeral = true;
let portableWrite: { body: string; done: Promise<void> } | undefined;

function isSettingsObject(value: unknown): boolean {
  return value == null || (typeof value === "object" && !Array.isArray(value));
}

/** A saved map by session id; anything else is dropped. */
function isRecord<T>(value: Record<string, T> | undefined): value is Record<string, T> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function parsePersistedState(parsed: unknown): PersistedState | null {
  if (!parsed || typeof parsed !== "object") return null;
  const raw = parsed as PersistedState;
  if (raw.version !== 1 || typeof raw.activeTabId !== "string") return null;
  if (!Array.isArray(raw.pinned) || !Array.isArray(raw.unpinned)) return null;
  if (!isSettingsObject(raw.settings)) return null;
  const { version, activeTabId, settings, pinned, unpinned, homeId, snoozes, snoozedUntil, snoozedPullRequests, snoozePrompts } = raw;
  return {
    version, activeTabId, settings, pinned, unpinned,
    homeId: typeof homeId === "string" ? homeId : undefined,
    snoozes: isRecord(snoozes) ? snoozes : undefined,
    snoozedUntil: isRecord(snoozedUntil) ? snoozedUntil : undefined,
    snoozedPullRequests: isRecord(snoozedPullRequests) ? snoozedPullRequests : undefined,
    snoozePrompts: isRecord(snoozePrompts) ? snoozePrompts : undefined,
  };
}

function parsePortableFile(parsed: unknown): PortableState | null {
  if (!parsed || typeof parsed !== "object") return null;
  const raw = parsed as PortableState;
  return raw.version === 2 && isSettingsObject(raw.settings) ? raw : null;
}

async function readStateFile<T>(
  target: string,
  parse: (parsed: unknown) => T | null,
): Promise<T | undefined | typeof unreadable> {
  try {
    const raw = await fs.readFile(target, "utf8");
    if (!raw.trim()) return undefined;
    const parsed = parse(JSON.parse(raw));
    if (parsed) return parsed;
  } catch (error) {
    if (isMissingFile(error)) return undefined;
  }
  console.warn(`[storage] Could not load ${target}. Preserving the existing file.`);
  return unreadable;
}

function serializePortable(settings: Partial<AppSettings>): string {
  return JSON.stringify({ version: 2, settings } satisfies PortableState, null, 2);
}

function savePortable(settings: Partial<AppSettings>): Promise<void> {
  const { keybindings: _keybindings, ...preferences } = settings;
  const body = serializePortable(preferences);
  if (portableWrite?.body === body) return portableWrite.done;
  const next = { body, done: writeFileAtomic(statePath(), body) };
  portableWrite = next;
  void next.done.catch(() => {
    if (portableWrite === next) portableWrite = undefined;
  });
  return next.done;
}

function saveEphemeral(state: PersistedState): Promise<void> {
  return writeFileAtomic(ephemeralPath(), JSON.stringify(state, null, 2), 0o600);
}

export async function loadState(): Promise<PersistedState | null> {
  const [portableFile, localFile, keybindings] = await Promise.all([
    readStateFile(statePath(), parsePortableFile),
    readStateFile(ephemeralPath(), parsePersistedState),
    keybindingSettingsStore.load(),
    themeSettingsStore.load(),
  ]);
  canWritePortable = portableFile !== unreadable;
  canWriteEphemeral = localFile !== unreadable;
  portableWrite = undefined;
  const saved = portableFile === unreadable ? undefined : portableFile;
  const local = localFile === unreadable ? undefined : localFile;
  const { portable } = splitAppSettings(saved?.settings);
  const { ephemeral } = splitAppSettings(local?.settings);

  if (saved) {
    portableWrite = { body: serializePortable(saved.settings ?? {}), done: Promise.resolve() };
  }

  if (!local && !saved && Object.keys(keybindings).length === 0) return null;
  return { ...(local ?? emptyLocalState), settings: { ...portable, ...ephemeral, keybindings } };
}

export async function saveState(state: PersistedState): Promise<void> {
  const { portable, ephemeral } = splitAppSettings(state.settings);
  await Promise.all([
    canWritePortable && savePortable(portable),
    canWriteEphemeral && saveEphemeral({ ...state, settings: ephemeral }),
  ]);
}
