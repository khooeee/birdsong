import { useCallback } from "react";

/** Stable send / build / run shell / interrupt handlers for the chat panel showing `sessionId`. */
export function useChatActions(
  sessionId: string | null,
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

  return { send, build, runShell, interrupt };
}
