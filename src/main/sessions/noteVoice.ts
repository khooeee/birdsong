import { randomUUID } from "node:crypto";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";
import { recordTurn } from "./recordTurn";
import type { SessionDeps } from "./SessionDeps";

/**
 * Record what voice heard (the user) or said (its reply) in the session's transcript; the agent never sees it.
 * A reply joins `openTurnId` while that is still the newest turn; anything else starts a turn. Returns the turn's id.
 */
export async function noteVoice(
  { state, hydration, persistence }: SessionDeps,
  sessionId: string,
  kind: "heard" | "said",
  text: string,
  openTurnId: string | null,
): Promise<string | null> {
  if (!state.sessions.has(sessionId) || !(await hydration.ensure(sessionId))) return null;
  const at = Date.now();
  const item: TranscriptItem = { id: randomUUID(), role: "voice", text, at };
  const last = state.transcripts.get(sessionId)?.at(-1);
  const turn: TranscriptTurn =
    kind === "said" && last && last.id === openTurnId
      ? { ...last, assistant: last.assistant ? { ...last.assistant, text: `${last.assistant.text}\n\n${text}` } : item }
      : {
          id: randomUUID(),
          at,
          user: kind === "heard" ? item : null,
          assistant: kind === "said" ? item : null,
          events: [],
          fileChanges: [],
          status: "complete",
        };
  recordTurn(state, sessionId, turn);
  persistence.queuePersist();
  return turn.id;
}
