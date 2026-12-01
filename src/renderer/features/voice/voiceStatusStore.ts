import type { VoiceStatus } from "../../../shared/voiceStatus";
import { listenerSet } from "../../../shared/listenerSet";

let status: VoiceStatus = { state: "off", activity: "idle", error: null, peer: "desktop", sessionId: null };
const listeners = listenerSet();
let installed = false;

function set(next: VoiceStatus): void {
  status = next;
  listeners.notify();
}

/** Main's voice status for `useSyncExternalStore` (button, completion sound). */
export const voiceStatusStore = {
  subscribe(listener: () => void): () => void {
    if (!installed) {
      installed = true;
      window.birdsong.onVoiceStatus(set);
      void window.birdsong.getVoiceStatus().then(set);
    }
    return listeners.subscribe(listener);
  },

  getSnapshot(): VoiceStatus {
    return status;
  },
};
