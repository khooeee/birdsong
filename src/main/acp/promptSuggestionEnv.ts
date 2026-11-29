import { getAppSettings } from "../appSettings";

/**
 * With prompt suggestions off, stop the Claude and Codex adapters predicting at all: Codex spends an extra
 * high-effort sample per turn on it. Read at spawn, so running agents keep predicting until they restart.
 */
export function promptSuggestionEnv(): Record<string, string> {
  if (getAppSettings().promptSuggestions) return {};
  return { CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION: "false", CODEX_ACP_PROMPT_SUGGESTIONS: "false" };
}
