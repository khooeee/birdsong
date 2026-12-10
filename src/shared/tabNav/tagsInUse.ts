import type { Session } from "../session";

/** Every tag on the sessions, once each ignoring case, in alphabetical order. */
export function tagsInUse(sessions: Session[]): string[] {
  const tags = new Map<string, string>();
  for (const tag of sessions.flatMap((session) => session.tags ?? [])) {
    if (!tags.has(tag.toLowerCase())) tags.set(tag.toLowerCase(), tag);
  }
  return [...tags.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}
