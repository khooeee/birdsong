import type { TranscriptTurn } from "./transcript";
import { turnPullRequestUrls } from "./turnPullRequestUrls";

/** Unique PR URLs, starting with the most recent mention in the transcript. */
export function transcriptPullRequests(turns: TranscriptTurn[]): string[] {
  const links = new Set<string>();
  for (let index = turns.length - 1; index >= 0; index--) {
    const urls = turnPullRequestUrls(turns[index]);
    for (let urlIndex = urls.length - 1; urlIndex >= 0; urlIndex--) {
      links.add(urls[urlIndex]!);
    }
  }
  return [...links];
}
