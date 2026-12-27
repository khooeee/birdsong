import type { AppSettings } from "../../../shared/appSettings";
import { defaultAppSettings } from "../../../shared/defaultAppSettings";
import { listenerSet } from "../../../shared/listenerSet";
import { mergeAppSettings } from "../../../shared/mergeAppSettings";

let cache: AppSettings = defaultAppSettings();
const listeners = listenerSet();
let stopFollowing: (() => void) | undefined;

/** Load settings from main into the renderer cache, then follow changes from other windows and devices. */
export async function loadAppSettings(): Promise<AppSettings> {
  stopFollowing ??= window.birdsong.onSettingsChanged((settings) => {
    cache = mergeAppSettings(settings);
    listeners.notify();
  });
  cache = mergeAppSettings(await window.birdsong.getSettings());
  listeners.notify();
  return cache;
}

export function getAppSettingsCache(): AppSettings {
  return cache;
}

export async function patchAppSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  // Publish bindings only once the main process confirms they were saved.
  cache = { ...cache, ...patch, keybindings: cache.keybindings };
  listeners.notify();
  cache = await window.birdsong.updateSettings(patch);
  listeners.notify();
  return cache;
}

export const subscribeAppSettings = listeners.subscribe;
