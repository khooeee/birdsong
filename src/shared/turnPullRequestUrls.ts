import { pullRequestUrlsIn } from "./pullRequestUrlsIn";
import type { TranscriptTurn } from "./transcript";

const empty: string[] = [];
const cached = new WeakMap<TranscriptTurn, string[]>();

/** Unique URLs in this version of a turn, in order of last mention. */
export function turnPullRequestUrls(turn: TranscriptTurn | undefined): string[] {
  if (!turn) return empty;
  const previous = cached.get(turn);
  if (previous) return previous;

  const links = new Set<string>();
  for (const item of [turn.user, ...turn.events, turn.assistant]) {
    for (const url of pullRequestUrlsIn(item?.text ?? "")) {
      links.delete(url);
      links.add(url);
    }
  }
  const urls = links.size ? [...links] : empty;
  cached.set(turn, urls);
  return urls;
}
