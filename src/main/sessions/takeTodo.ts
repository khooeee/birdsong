import { recordTurn } from "./recordTurn";
import type { SessionState } from "./SessionState";
import { todoTurn } from "./todoTurn";
import { unansweredPrompt } from "./unansweredPrompt";

/**
 * The message Create as Todo kept back, for the prompt about to go out. It waits again if that prompt fails before the
 * agent does anything, but not when the user stops the agent partway.
 */
export function takeTodo(state: SessionState, sessionId: string) {
  const turn = state.transcripts.get(sessionId)?.find(({ user }) => user?.todo === "waiting");
  if (!turn?.user) return null;
  recordTurn(state, sessionId, todoTurn(turn, "sent"));
  return {
    text: turn.user.text,
    settle: (delivered: boolean) => {
      if (delivered || unansweredPrompt(state.transcripts.get(sessionId) ?? []) === undefined) return;
      recordTurn(state, sessionId, todoTurn(turn, "waiting"));
    },
  };
}
