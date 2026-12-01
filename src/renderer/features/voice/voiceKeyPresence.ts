import { listenerSet } from "../../../shared/listenerSet";

let hasKey = false;
const listeners = listenerSet();
let loaded = false;

function refresh(): void {
  void window.birdsong.getVoiceKeyInfo().then((info) => {
    hasKey = info.hasKey;
    listeners.notify();
  });
}

/** Whether an Inworld key is saved, for `useSyncExternalStore` (the mic hides without one). */
export const voiceKeyPresence = {
  subscribe(listener: () => void): () => void {
    if (!loaded) {
      loaded = true;
      refresh();
    }
    return listeners.subscribe(listener);
  },

  getSnapshot(): boolean {
    return hasKey;
  },

  /** Re-read after the key is saved or removed. */
  refresh,
};
