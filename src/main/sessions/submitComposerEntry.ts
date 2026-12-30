import type { SessionManager } from "./SessionManager";

/** Clear only the submitted draft revision, once the prompt or command is accepted. */
export async function submitComposerEntry(
  sessions: SessionManager,
  sessionId: string,
  entry: { prompt: string; messageId?: string } | { command: string },
  draftRevision: unknown,
): Promise<string> {
  const turnId = "prompt" in entry
    ? await sessions.enqueuePrompt(sessionId, entry.prompt, { messageId: entry.messageId, fromUser: true })
    : await sessions.shell.run(sessionId, entry.command);
  await sessions.composerDrafts.clearSubmitted(sessionId, draftRevision);
  return turnId;
}
