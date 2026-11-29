import { stripBirdsongContext } from "../../shared/stripBirdsongContext";

/**
 * The predicted next prompt in a `session_info_update`'s `_meta.promptSuggestions` (Claude and Codex adapters,
 * sent to AIR clients): its text, `null` when the agent cleared it, or `undefined` when the update carries none.
 */
export function promptSuggestionFromMeta(meta: unknown): string | null | undefined {
  if (!meta || typeof meta !== "object" || !("promptSuggestions" in meta)) return undefined;
  const value = (meta as { promptSuggestions?: { suggestions?: unknown } }).promptSuggestions;
  const suggestions = Array.isArray(value?.suggestions) ? value.suggestions : [];
  for (const suggestion of suggestions) {
    const raw = (suggestion as { text?: unknown } | null)?.text;
    const text = typeof raw === "string" ? stripBirdsongContext(raw).trim() : "";
    if (text) return text;
  }
  return null;
}
