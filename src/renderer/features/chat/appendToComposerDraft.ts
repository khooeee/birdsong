import { composerDraftStore } from "./composerDraftStore";

/**
 * Append text to a session's composer draft from outside the composer (e.g. "Add to prompt" in Diff).
 * Replaces an untouched prompt suggestion or empty draft; otherwise appends after the user's text.
 */
export function appendToComposerDraft(sessionId: string, text: string): void {
  const existing = composerDraftStore.drafts.get(sessionId) ?? "";
  const suggestion = composerDraftStore.suggestions.get(sessionId)?.text;
  const base = !existing.trim() || existing === suggestion ? "" : existing.replace(/\s+$/, "");
  composerDraftStore.drafts.set(sessionId, base ? `${base}\n\n${text}` : text);
  composerDraftStore.seeds.notify(sessionId);
}
