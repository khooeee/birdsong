import { listenerSet } from "../../../shared/listenerSet";
import { remoteComputer } from "../computers/remoteComputer";

let hasKey = false;
const listeners = listenerSet();
let loaded = false;

function refresh(): void {
  void window.birdsong.getVoiceKeyInfo().then((info) => {
    hasKey = info.hasKey;
    listeners.notify();
  }, console.warn);
}

/** Whether an Inworld key is saved, for `useSyncExternalStore` (the mic hides without one). */
export const voiceKeyPresence = {
  subscribe(listener: () => void): () => void {
    if (!loaded) {
      loaded = true;
      refresh();
      // The key may have been added on the other computer meanwhile.
      if (remoteComputer !== null) window.addEventListener("focus", refresh);
    }
    return listeners.subscribe(listener);
  },

  getSnapshot(): boolean {
    return hasKey;
  },

  /** Re-read after the key is saved or removed. */
  refresh,
};
