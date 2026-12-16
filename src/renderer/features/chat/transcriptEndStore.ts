import { listenerSet } from "../../../shared/listenerSet";

interface TranscriptEnd {
  sessionId: string | null;
  /** Stuck to the bottom, following live output. */
  following: boolean;
  /** Scrolled up by more than one viewport. */
  far: boolean;
}

let end: TranscriptEnd = { sessionId: null, following: true, far: false };
const listeners = listenerSet();

/** Where the open transcript is scrolled relative to its end. A store, so scrolling re-renders only its readers. */
export const transcriptEndStore = {
  subscribe: listeners.subscribe,

  getSnapshot(): TranscriptEnd {
    return end;
  },

  set(sessionId: string, following: boolean, far: boolean): void {
    if (end.sessionId === sessionId && end.following === following && end.far === far) return;
    end = { sessionId, following, far };
    listeners.notify();
  },
};
