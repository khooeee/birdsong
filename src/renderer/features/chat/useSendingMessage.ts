import { useCallback, useSyncExternalStore } from "react";
import { findTranscriptMessage } from "../../../shared/findTranscriptMessage";
import type { TranscriptItem, TranscriptTurn } from "../../../shared/transcript";
import { composerDraftStore } from "./composerDraftStore";

/** The session's prompt on its way to the agent, until the transcript has the real message, which shares its id. */
export function useSendingMessage(sessionId: string, turns: TranscriptTurn[]): TranscriptItem | undefined {
  const read = useCallback(() => composerDraftStore.sendingMessage(sessionId), [sessionId]);
  const message = useSyncExternalStore(composerDraftStore.changes.subscribe, read);
  return message && !turns.some((turn) => findTranscriptMessage(turn, message.id)) ? message : undefined;
}
