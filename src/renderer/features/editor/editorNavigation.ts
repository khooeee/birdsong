import { listenerSet } from "../../../shared/listenerSet";

interface Location {
  sessionId: string;
  path: string;
  line: number;
  column: number;
  length: number;
}

let pending: Location | null = null;
const listeners = listenerSet();

/** A location to select once its file's CodeMirror view is ready. */
export const editorNavigation = {
  subscribe: listeners.subscribe,
  getSnapshot: () => pending,
  request(location: Location): void {
    pending = location;
    listeners.notify();
  },
  clear(location: Location): void {
    if (pending !== location) return;
    pending = null;
    listeners.notify();
  },
};
