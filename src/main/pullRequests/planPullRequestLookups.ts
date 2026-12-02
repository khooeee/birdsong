import type { Session } from "../../shared/session";
import type { FolderBranch } from "./FolderBranch";
import { isPullRequestDone } from "./isPullRequestDone";
import type { PullRequestLookup } from "./PullRequestLookup";
import { titlePullRequestUrls } from "./titlePullRequestUrls";

export type PullRequestLookupPlan = {
  lookups: PullRequestLookup[];
  /** Lookup index by lowercased URL. */
  byUrl: Map<string, number>;
  /** Lookup index by folder path. */
  byFolder: Map<string, number>;
};

/**
 * What to ask GitHub for these sessions: linked pull requests that can still change, title URLs not
 * linked yet, and each feature branch once. Merged and closed pull requests aren't asked again.
 */
export function planPullRequestLookups(sessions: Session[], branches: Map<string, FolderBranch>): PullRequestLookupPlan {
  const plan: PullRequestLookupPlan = { lookups: [], byUrl: new Map(), byFolder: new Map() };
  const addUrl = (url: string) => {
    const key = url.toLowerCase();
    if (plan.byUrl.has(key)) return;
    plan.byUrl.set(key, plan.lookups.push({ kind: "url", url }) - 1);
  };
  for (const session of sessions) {
    const linked = session.pullRequests ?? [];
    for (const pr of linked) if (!isPullRequestDone(pr)) addUrl(pr.url);
    const known = new Set(linked.map((pr) => pr.url.toLowerCase()));
    for (const url of titlePullRequestUrls(session.title)) if (!known.has(url.toLowerCase())) addUrl(url);
  }
  const byBranch = new Map<string, number>();
  for (const [folder, { owner, name, branch }] of branches) {
    const key = `${owner}/${name}#${branch}`.toLowerCase();
    let index = byBranch.get(key);
    if (index === undefined) {
      index = plan.lookups.push({ kind: "branch", owner, name, branch }) - 1;
      byBranch.set(key, index);
    }
    plan.byFolder.set(folder, index);
  }
  return plan;
}
