import type { Session } from "../../../shared/session";
import { composerDraftStore } from "./composerDraftStore";

/** Offer predictions separately from the user's saved composer text. */
export function seedPromptSuggestions(sessions: readonly Session[]): void {
  for (const { id, promptSuggestion } of sessions) composerDraftStore.suggest(id, promptSuggestion);
}
