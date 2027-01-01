import type { HostLinkStatus } from "../../../shared/desktopLink/hostLinkStatus";
import { mainStatusStore } from "../startup/mainStatusStore";

const store = mainStatusStore<HostLinkStatus>(
  { state: "connecting", message: null },
  (set) => window.birdsong.onHostLinkStatus(set),
  () => window.birdsong.getHostLinkStatus(),
);

/** A remote window's connection to the other computer, for `useSyncExternalStore`. */
export const hostLinkStore = {
  ...store,

  /** Resolves right away while connected. */
  connected(): Promise<void> {
    return new Promise((resolve) => {
      const stop = store.subscribe(() => check());
      const check = () => {
        if (store.getSnapshot().state !== "connected") return;
        stop();
        resolve();
      };
      check();
    });
  },
};
