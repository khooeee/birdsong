import type { BrowserWindow, MenuItemConstructorOptions } from "electron";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";

const LABELS: Record<PullRequestSnooze["condition"], string> = {
  checks: "Snooze Until PR Checks Finish…",
  approval: "Snooze Until PR Is Approved…",
  merge: "Snooze Until PR Is Merged/Closed…",
};

/** For a GitHub pull request link, items that open the Snooze dialog filled in for that PR. */
export function pullRequestSnoozeItems(win: BrowserWindow, link: string | undefined): MenuItemConstructorOptions[] {
  const pr = githubPullRequest(link);
  if (!pr) return [];
  return Object.entries(LABELS).map(([condition, label]) => ({
    label,
    click: () => win.webContents.send("snooze:pull-request", { url: pr.url, condition }),
  }));
}
