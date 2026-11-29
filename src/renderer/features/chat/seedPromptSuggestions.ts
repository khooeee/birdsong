import type { Session } from "../../../shared/session";
import { composerDraftStore } from "./composerDraftStore";
import { seedComposerDraft } from "./seedComposerDraft";
import { suggestedDraft } from "./suggestedDraft";

/** Fill each session's empty composer with its agent's newest prompt suggestion, or clear an untouched stale one. */
export function seedPromptSuggestions(sessions: readonly Session[]): void {
  const { drafts, suggestions } = composerDraftStore;
  for (const session of sessions) {
    const previous = suggestions.get(session.id);
    const next = session.promptSuggestion;
    const text = suggestedDraft(drafts.get(session.id) ?? "", previous, next);
    if (next) suggestions.set(session.id, next);
    else suggestions.delete(session.id);
    if (text !== null) seedComposerDraft(session.id, text);
  }
}
