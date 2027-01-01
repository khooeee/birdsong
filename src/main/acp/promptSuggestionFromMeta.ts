import { stripBirdsongContext } from "../../shared/stripBirdsongContext";
import { isRecord } from "../../shared/isRecord";

/**
 * The predicted next prompt in a `session_info_update`'s `_meta.promptSuggestions` (Claude and Codex adapters,
 * sent to AIR clients): its text, `null` when the agent cleared it, or `undefined` when the update carries none.
 */
export function promptSuggestionFromMeta(meta: unknown): string | null | undefined {
  if (!isRecord(meta) || !("promptSuggestions" in meta)) return undefined;
  const value = meta.promptSuggestions;
  const suggestions = isRecord(value) && Array.isArray(value.suggestions) ? value.suggestions.filter(isRecord) : [];
  for (const { text: raw } of suggestions) {
    const text = typeof raw === "string" ? stripBirdsongContext(raw).trim() : "";
    if (text) return text;
  }
  return null;
}
