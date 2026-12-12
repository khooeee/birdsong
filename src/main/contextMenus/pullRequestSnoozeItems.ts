import type { BrowserWindow, MenuItemConstructorOptions } from "electron";
import { githubPullRequest } from "../../shared/githubPullRequest";
import { PULL_REQUEST_SNOOZE_LABELS } from "../../shared/pullRequestSnoozeLabels";

/** For a GitHub pull request link, a submenu whose items open the Snooze dialog filled in for that PR. */
export function pullRequestSnoozeItems(win: BrowserWindow, link: string | undefined): MenuItemConstructorOptions[] {
  const pr = githubPullRequest(link);
  if (!pr) return [];
  const submenu = Object.entries(PULL_REQUEST_SNOOZE_LABELS).map(([condition, label]) => ({
    label: `${label}…`,
    click: () => win.webContents.send("snooze:pull-request", { url: pr.url, condition }),
  }));
  return [{ label: "Snooze until", submenu }];
}
