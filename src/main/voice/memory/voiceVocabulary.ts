import { basename } from "node:path";
import { AGENT_LABELS } from "../../../shared/agentLabels";
import type { Session } from "../../../shared/session";
import { vocabularyTerm } from "./vocabularyTerm";

/** Prefer the user's spellings and the active project. A long glossary weakens each recognition hint. */
export function voiceVocabulary(session: Session, saved: string[], recent: { user: string }[]): string[] {
  const terms = new Map<string, string>();
  function add(raw: string) {
    const term = vocabularyTerm(raw);
    if (term && !terms.has(term.toLowerCase())) terms.set(term.toLowerCase(), term);
  }
  saved.forEach(add);
  add(basename(session.cwd));
  add(AGENT_LABELS[session.agent]);
  add("Birdsong");
  for (const root of session.workingFolders.slice(0, 4)) add(basename(root.path));

  // Pick out technical spellings (WebRTC, iOS, JSON) and recurring names from speech.
  const names = new Map<string, number>();
  for (const line of [session.title, ...recent.map(({ user }) => user)]) {
    for (const [index, word] of (line.match(/[\p{L}\p{N}]+/gu) ?? []).entries()) {
      if (word.length < 2 || word.length > 24 || !/\p{Lu}/u.test(word)) continue;
      // Skip ordinary sentence openings like "What" and "Remember".
      if (!index && !/\p{Lu}/u.test(word.slice(1))) continue;
      names.set(word, (names.get(word) ?? 0) + 1);
    }
  }
  for (const [word, count] of [...names].sort((a, b) => b[1] - a[1])) {
    if (/\p{Lu}/u.test(word.slice(1)) || (word.length >= 4 && count >= 2)) add(word);
  }
  return [...terms.values()].slice(0, 32);
}
