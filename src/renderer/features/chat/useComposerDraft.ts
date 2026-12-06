import { useCallback, useEffect, useSyncExternalStore } from "react";
import { composerDraftStore } from "./composerDraftStore";

/** Subscribe only the open composer, and flush its draft when leaving it. */
export function useComposerDraft(sessionId: string): string {
  const subscribe = useCallback((changed: () => void) =>
    composerDraftStore.changes.subscribe((id) => { if (id === sessionId) changed(); }), [sessionId]);
  const text = useCallback(() => composerDraftStore.text(sessionId), [sessionId]);

  useEffect(() => {
    const unsubscribe = window.birdsong.onComposerDraft(({ sessionId: id, draft }) => {
      composerDraftStore.receive(id, draft);
    });
    void composerDraftStore.load(sessionId);
    return () => {
      unsubscribe();
      void composerDraftStore.flush(sessionId);
    };
  }, [sessionId]);

  return useSyncExternalStore(subscribe, text);
}
