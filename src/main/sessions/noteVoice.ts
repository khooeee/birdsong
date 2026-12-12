import { randomUUID } from "node:crypto";
import type { TranscriptItem, TranscriptTurn } from "../../shared/transcript";
import { addSessionNotice } from "./addSessionNotice";
import { recordTurn } from "./recordTurn";
import type { SessionDeps } from "./SessionDeps";

/**
 * Record speech and errors in the session's transcript; the agent never sees them.
 * A reply joins `openTurnId` while that is still the newest turn; anything else starts a turn. Returns the turn's id.
 */
export async function noteVoice(
  deps: SessionDeps,
  sessionId: string,
  kind: "heard" | "said" | "error",
  text: string,
  openTurnId: string | null,
): Promise<string | null> {
  const { state, hydration, persistence } = deps;
  if (!state.sessions.has(sessionId)) return null;
  if (kind === "error") {
    // Never ask the failing voice agent to announce its own error.
    await addSessionNotice(deps, sessionId, text, { report: "none" });
    return null;
  }
  if (!(await hydration.ensure(sessionId))) return null;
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
