import { listenerSet } from "../../../shared/listenerSet";

let open = false;
const listeners = listenerSet();

function set(next: boolean): void {
  if (next === open) return;
  open = next;
  listeners.notify();
}

/** Whether the main pane shows the Voice Log instead of the active session. */
export const voiceLogView = {
  subscribe: listeners.subscribe,

  getSnapshot(): boolean {
    return open;
  },

  toggle(): void {
    set(!open);
  },

  close(): void {
    set(false);
  },
};
