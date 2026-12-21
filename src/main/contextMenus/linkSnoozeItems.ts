import type { BrowserWindow, MenuItemConstructorOptions } from "electron";
import { enabledSnoozeTypes } from "../../shared/enabledSnoozeTypes";
import { githubIssue } from "../../shared/githubIssue";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { LinkSnoozeRequest } from "../../shared/linkSnoozeRequest";
import { getAppSettings } from "../appSettings";

/** For a GitHub pull request or issue link, a submenu whose items snooze the open session on it at once. */
export function linkSnoozeItems(win: BrowserWindow, link: string | undefined): MenuItemConstructorOptions[] {
  const pr = githubPullRequest(link);
  const target = pr ?? githubIssue(link);
  if (!target) return [];
  const kind = pr ? "pullRequest" : "issue";
  const submenu = enabledSnoozeTypes(getAppSettings().snoozeTypes).flatMap((entry) => {
    if (entry.kind !== kind) return [];
    const request: LinkSnoozeRequest = { type: entry.type, inputs: { url: target.url } };
    return [{ label: entry.label, click: () => win.webContents.send("snooze:link", request) }];
  });
  return submenu.length ? [{ label: "Snooze until", submenu }] : [];
}
