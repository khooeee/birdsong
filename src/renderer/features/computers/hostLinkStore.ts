import type { HostLinkStatus } from "../../../shared/desktopLink/hostLinkStatus";
import { listenerSet } from "../../../shared/listenerSet";

let status: HostLinkStatus = { state: "connecting", message: null };
let installed = false;
const listeners = listenerSet();

function set(next: HostLinkStatus): void {
  status = next;
  listeners.notify();
}

/** A remote window's connection to the other computer, for `useSyncExternalStore`. */
export const hostLinkStore = {
  getSnapshot(): HostLinkStatus {
    return status;
  },

  subscribe(listener: () => void): () => void {
    if (!installed) {
      installed = true;
      window.birdsong.onHostLinkStatus(set);
      void window.birdsong.getHostLinkStatus().then(set);
    }
    return listeners.subscribe(listener);
  },

  /** Resolves right away while connected. */
  connected(): Promise<void> {
    return new Promise((resolve) => {
      const stop = hostLinkStore.subscribe(() => check());
      const check = () => {
        if (status.state !== "connected") return;
        stop();
        resolve();
      };
      check();
    });
  },
};
