import { pathToFileURL } from "node:url";
import * as path from "node:path";
import type { Session } from "../../shared/session";
import { parseMentions } from "../../shared/parseMentions";
import { existingMentionPath } from "./existingMentionPath";
import type { PromptMentions } from "./PromptMentions";

/**
 * What `text`'s mentions point at for `session`: a path that exists wins, else another session whose
 * title matches (ignoring case). Anything else, like a decorator or a handle, stays plain text.
 */
export function resolvePromptMentions(text: string, session: Session, sessions: Iterable<Session>): PromptMentions {
  const mentions: PromptMentions = { links: [], sessions: [] };
  const names = parseMentions(text);
  if (names.length === 0) return mentions;
  const others = [...sessions].filter((other) => other.id !== session.id);
  const seen = new Set<string>();
  for (const name of names) {
    const file = existingMentionPath(name, session.cwd);
    if (file) {
      if (seen.has(file)) continue;
      seen.add(file);
      mentions.links.push({ type: "resource_link", uri: pathToFileURL(file).href, name: path.basename(file) || file });
      continue;
    }
    const title = name.trim().toLowerCase();
    for (const other of others) {
      if (other.title.trim().toLowerCase() !== title || seen.has(other.id)) continue;
      seen.add(other.id);
      mentions.sessions.push({ id: other.id, title: other.title, agent: other.agent, cwd: other.cwd });
    }
  }
  return mentions;
}
