import { getAppSettings } from "../appSettings";

/**
 * Prompt suggestion env for the Claude and Codex adapters, read at spawn (running agents keep theirs until they
 * restart). On: Claude predicts even once it warns the account is near a usage limit, which it otherwise skips; it
 * still stops at the limit, and this outranks `promptSuggestionEnabled` in the user's Claude settings. Off: neither
 * predicts, which also saves Codex's extra high-effort sample per turn.
 */
export function promptSuggestionEnv(): Record<string, string> {
  if (getAppSettings().promptSuggestions) return { CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION: "true" };
  return { CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION: "false", CODEX_ACP_PROMPT_SUGGESTIONS: "false" };
}
