import { githubPullRequest } from "../../../shared/githubPullRequest";
import type { TranscriptTurn } from "../../../shared/transcript";

/** Unique PR URLs, starting with the most recent mention in the transcript. */
export function transcriptPullRequests(turns: TranscriptTurn[]) {
  const links = new Map<string, NonNullable<ReturnType<typeof githubPullRequest>>>();
  const pattern = /\bhttps:\/\/github\.com\/[\w-]+\/[\w.-]+\/pull\/[1-9]\d*(?![\w%-])/gi;
  for (const turn of turns) {
    for (const item of [turn.user, ...turn.events, turn.assistant]) {
      for (const match of item?.text.matchAll(pattern) ?? []) {
        const pr = githubPullRequest(match[0]);
        if (!pr) continue;
        links.delete(pr.url);
        links.set(pr.url, pr);
      }
    }
  }
  return [...links.values()].reverse();
}
