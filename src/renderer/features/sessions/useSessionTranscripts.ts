import { useCallback, useEffect, useState } from "react";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { TranscriptTurn } from "../../../shared/transcript";
import { composerDraftStore } from "../chat/composerDraftStore";
import { shareById } from "./shareById";
import { shareTurn } from "./shareTurn";
import { upsertTurn } from "./upsertTurn";
import { markStartup } from "../startup/markStartup";

/**
 * Load the active session's transcript and keep all opened transcripts live over IPC. A session has no entry until
 * its transcript arrives; `loadError` says why the active one's never did.
 */
export function useSessionTranscripts(sessionId: string | undefined) {
  const [transcripts, setTranscripts] = useState<Record<string, TranscriptTurn[]>>({});
  const [loadError, setLoadError] = useState<string | null>(null);

  const replaceTranscript = useCallback((sessionId: string, turns: TranscriptTurn[]) => {
    setTranscripts((prev) => {
      const list = prev[sessionId];
      const next = list ? shareById(list, turns, shareTurn) : turns;
      return next === list ? prev : { ...prev, [sessionId]: next };
    });
  }, []);

  useEffect(() => {
    const unsubscribeTurn = window.birdsong.onTranscript(({ sessionId, turn }) => {
      setTranscripts((prev) => {
        const list = prev[sessionId] ?? [];
        const next = upsertTurn(list, turn);
        return next === list ? prev : { ...prev, [sessionId]: next };
      });
    });
    const unsubscribeReset = window.birdsong.onTranscriptReset(({ sessionId, turns, draft }) => {
      if (draft) composerDraftStore.edit(sessionId, draft);
      replaceTranscript(sessionId, turns);
    });
    return () => {
      unsubscribeTurn();
      unsubscribeReset();
    };
  }, [replaceTranscript]);

  useEffect(() => {
    if (!sessionId) return;
    let cancelled = false;
    setLoadError(null);
    void window.birdsong.getTranscript(sessionId).then((turns) => {
      if (cancelled) return;
      replaceTranscript(sessionId, turns);
      markStartup("renderer.transcript");
    }).catch((error: unknown) => {
      console.error(error);
      if (!cancelled) setLoadError(ipcErrorMessage(error));
    });
    return () => { cancelled = true; };
  }, [sessionId, replaceTranscript]);

  return { transcripts, loadError };
}
