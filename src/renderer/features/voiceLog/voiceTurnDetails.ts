import { listenerSet } from "../../../shared/listenerSet";

let openTurnId: string | null = null;
const listeners = listenerSet();

function set(next: string | null): void {
  if (next === openTurnId) return;
  openTurnId = next;
  listeners.notify();
}

/** Which voice turn the Voice Log's Turn Details rail shows; null when closed. */
export const voiceTurnDetails = {
  subscribe: listeners.subscribe,

  getSnapshot(): string | null {
    return openTurnId;
  },

  toggle(turnId: string): void {
    set(openTurnId === turnId ? null : turnId);
  },

  close(): void {
    set(null);
  },
};
