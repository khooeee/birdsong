import { randomUUID } from "node:crypto";
import type { TranscriptTurn } from "../../shared/transcript";
import { addSessionNotice } from "./addSessionNotice";
import { recordTurn } from "./recordTurn";
import type { SessionDeps } from "./SessionDeps";

/**
 * Record what the user said, or a voice error, in the session's transcript; the agent never sees either.
 * Speech starts a turn that replies can join (see noteVoiceReply). Returns that turn's id.
 */
export async function noteVoice(deps: SessionDeps, sessionId: string, kind: "heard" | "error", text: string): Promise<string | null> {
  const { state, hydration, persistence } = deps;
  if (!state.sessions.has(sessionId)) return null;
  if (kind === "error") {
    // Never ask the failing voice agent to announce its own error.
    await addSessionNotice(deps, sessionId, text, { report: "none" });
    return null;
  }
  if (!(await hydration.ensure(sessionId))) return null;
  const at = Date.now();
  const turn: TranscriptTurn = {
    id: randomUUID(),
    at,
    user: { id: randomUUID(), role: "voice", text, at },
    assistant: null,
    events: [],
    fileChanges: [],
    status: "complete",
  };
  recordTurn(state, sessionId, turn);
  persistence.queuePersist();
  return turn.id;
}
