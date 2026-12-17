import type { BrowserWindow, MenuItemConstructorOptions } from "electron";
import { githubPullRequest } from "../../shared/githubPullRequest";
import { enabledSnoozeTypes } from "../../shared/enabledSnoozeTypes";
import type { PullRequestSnoozeRequest } from "../../shared/pullRequestSnoozeRequest";
import { getAppSettings } from "../appSettings";

/** For a GitHub pull request link, a submenu whose items snooze the open session on that PR at once. */
export function pullRequestSnoozeItems(win: BrowserWindow, link: string | undefined): MenuItemConstructorOptions[] {
  const pr = githubPullRequest(link);
  if (!pr) return [];
  const choices = enabledSnoozeTypes(getAppSettings().snoozeTypes).filter((entry) => entry.kind === "pullRequest");
  if (!choices.length) return [];
  const submenu = choices.map(({ type, label }) => {
    const request: PullRequestSnoozeRequest = { type, inputs: { url: pr.url } };
    return { label, click: () => win.webContents.send("snooze:pull-request", request) };
  });
  return [{ label: "Snooze until", submenu }];
}
