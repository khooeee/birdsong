import type { BrowserWindow, MenuItemConstructorOptions } from "electron";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { PullRequestSnooze } from "../../shared/pullRequestSnooze";

const LABELS: Record<PullRequestSnooze["condition"], string> = {
  checks: "GitHub PR checks finish…",
  approval: "GitHub PR is approved…",
  merge: "GitHub PR is merged/closed…",
  commitStatus: "GitHub commit status changes…",
};

/** For a GitHub pull request link, a submenu whose items open the Snooze dialog filled in for that PR. */
export function pullRequestSnoozeItems(win: BrowserWindow, link: string | undefined): MenuItemConstructorOptions[] {
  const pr = githubPullRequest(link);
  if (!pr) return [];
  const submenu = Object.entries(LABELS).map(([condition, label]) => ({
    label,
    click: () => win.webContents.send("snooze:pull-request", { url: pr.url, condition }),
  }));
  return [{ label: "Snooze until", submenu }];
}
