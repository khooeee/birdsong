import { useEffect } from "react";
import type { TranscriptTurn } from "../../../shared/transcript";
import { newestMessageKey } from "./newestMessageKey";

/** The newest message when each session's transcript was last at the bottom; this app run only. */
const seen = new Map<string, string>();

/** Whether a message arrived since the reader left the bottom, including while another session was open. */
export function useHasNewMessage(sessionId: string, turns: readonly TranscriptTurn[], following: boolean): boolean {
  const newest = newestMessageKey(turns);

  useEffect(() => {
    if (newest !== null && (following || !seen.has(sessionId))) seen.set(sessionId, newest);
  }, [sessionId, newest, following]);

  return !following && newest !== null && seen.has(sessionId) && seen.get(sessionId) !== newest;
}
