import { githubPullRequest } from "./githubPullRequest";
import type { TranscriptTurn } from "./transcript";

const empty: string[] = [];
const cached = new WeakMap<TranscriptTurn, string[]>();
const pattern = /\bhttps:\/\/github\.com\/[\w-]+\/[\w.-]+\/pull\/[1-9]\d*(?![\w%-])/gi;

/** Unique URLs in this version of a turn, in order of last mention. */
export function turnPullRequestUrls(turn: TranscriptTurn | undefined): string[] {
  if (!turn) return empty;
  const previous = cached.get(turn);
  if (previous) return previous;

  const links = new Set<string>();
  for (const item of [turn.user, ...turn.events, turn.assistant]) {
    for (const match of item?.text.matchAll(pattern) ?? []) {
      const pr = githubPullRequest(match[0]);
      if (!pr) continue;
      links.delete(pr.url);
      links.add(pr.url);
    }
  }
  const urls = links.size ? [...links] : empty;
  cached.set(turn, urls);
  return urls;
}
