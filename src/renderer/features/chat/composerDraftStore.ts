import type { PromptSuggestion } from "../../../shared/promptSuggestion";

/** Per-session composer text kept outside React, plus listeners for drafts seeded from outside. */
export const composerDraftStore = {
  drafts: new Map<string, string>(),
  seedListeners: new Set<(sessionId: string) => void>(),
  /** The prompt suggestion last filled into (or offered to) each session's composer. */
  suggestions: new Map<string, PromptSuggestion>(),
};
