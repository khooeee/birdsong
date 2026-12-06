import { composerDraftStore } from "./composerDraftStore";

/** True when the session has no composer text of the user's own. */
export function isComposerDraftEmpty(sessionId: string): boolean {
  return !composerDraftStore.ownText(sessionId).trim();
}
