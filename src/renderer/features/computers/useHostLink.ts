import { useSyncExternalStore } from "react";
import { hostLinkStore } from "./hostLinkStore";

export function useHostLink() {
  return useSyncExternalStore(hostLinkStore.subscribe, hostLinkStore.getSnapshot);
}
