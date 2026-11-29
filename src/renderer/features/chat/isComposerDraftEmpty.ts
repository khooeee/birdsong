import { composerDraftStore } from "./composerDraftStore";

/** True when the session has no composer text of the user's own: whitespace, or an untouched prompt suggestion. */
export function isComposerDraftEmpty(sessionId: string): boolean {
  const draft = composerDraftStore.drafts.get(sessionId) ?? "";
  return !draft.trim() || draft === composerDraftStore.suggestions.get(sessionId)?.text;
}
