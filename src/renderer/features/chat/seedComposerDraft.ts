import { composerDraftStore } from "./composerDraftStore";

/** Set a session's composer text from outside the composer (e.g. fork on a user message, a prompt suggestion). */
export function seedComposerDraft(sessionId: string, text: string): void {
  if (text) composerDraftStore.drafts.set(sessionId, text);
  else composerDraftStore.drafts.delete(sessionId);
  for (const listener of composerDraftStore.seedListeners) listener(sessionId);
}
