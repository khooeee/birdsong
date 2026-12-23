import { githubPullRequest } from "./githubPullRequest";

const pattern = /\bhttps:\/\/[a-z\d.-]+\/[\w-]+\/[\w.-]+\/pull\/[1-9]\d*(?![\w%-])/gi;

/** Unique pull request URLs in some text, on any server, in order of last mention. */
export function pullRequestUrlsIn(text: string): string[] {
  const links = new Set<string>();
  for (const match of text.matchAll(pattern)) {
    const pr = githubPullRequest(match[0]);
    if (!pr) continue;
    links.delete(pr.url);
    links.add(pr.url);
  }
  return [...links];
}
