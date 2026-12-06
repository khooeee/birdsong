import { useCallback } from "react";
import type { CursorAskQuestionRequest } from "../../../shared/agentRequests";
import type { AskQuestionOutcome } from "../permissions/AskQuestionBar";

/** Stable send / run shell / interrupt / answer handlers for the chat panel showing `sessionId`. */
export function useChatActions(
  sessionId: string | null,
  askQuestion: CursorAskQuestionRequest | null,
  beforeSend: () => void,
) {
  const send = useCallback(async (text: string, revision?: number) => {
    if (!sessionId) return;
    beforeSend();
    await window.birdsong.sendPrompt(sessionId, text, revision);
  }, [sessionId, beforeSend]);

  const build = useCallback(async (eventId: string) => {
    if (!sessionId) return;
    beforeSend();
    await window.birdsong.buildPlan(sessionId, eventId);
  }, [sessionId, beforeSend]);

  const runShell = useCallback(async (command: string, revision?: number) => {
    if (!sessionId) return;
    beforeSend();
    await window.birdsong.runShell(sessionId, command, revision);
  }, [sessionId, beforeSend]);

  const interrupt = useCallback(() => {
    if (!sessionId) return;
    void window.birdsong.cancelPrompt(sessionId).catch(console.error);
  }, [sessionId]);

  const answer = useCallback((outcome: AskQuestionOutcome) => {
    if (!askQuestion) return;
    void window.birdsong.respondAskQuestion(askQuestion.requestId, outcome).catch(console.error);
  }, [askQuestion]);

  return { send, build, runShell, interrupt, answer };
}
