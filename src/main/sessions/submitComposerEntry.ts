import type { SessionManager } from "./SessionManager";
import { UnsentPromptError } from "./UnsentPromptError";

/** Clear only the submitted draft revision, once the prompt or command is accepted or the transcript keeps it as unsent. */
export async function submitComposerEntry(
  sessions: SessionManager,
  sessionId: string,
  entry: { prompt: string; messageId?: string } | { command: string },
  draftRevision: unknown,
): Promise<string> {
  const clear = () => sessions.composerDrafts.clearSubmitted(sessionId, draftRevision);
  try {
    const turnId = "prompt" in entry
      ? await sessions.enqueuePrompt(sessionId, entry.prompt, { messageId: entry.messageId, fromUser: true })
      : await sessions.shell.run(sessionId, entry.command);
    await clear();
    return turnId;
  } catch (error) {
    if (error instanceof UnsentPromptError) await clear();
    throw error;
  }
}
