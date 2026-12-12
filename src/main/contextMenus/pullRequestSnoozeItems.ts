import type { BrowserWindow, MenuItemConstructorOptions } from "electron";
import { githubPullRequest } from "../../shared/githubPullRequest";
import { enabledSnoozeTypes } from "../../shared/enabledSnoozeTypes";
import { getAppSettings } from "../appSettings";

/** For a GitHub pull request link, a submenu whose items open the Snooze dialog filled in for that PR. */
export function pullRequestSnoozeItems(win: BrowserWindow, link: string | undefined): MenuItemConstructorOptions[] {
  const pr = githubPullRequest(link);
  if (!pr) return [];
  const choices = enabledSnoozeTypes(getAppSettings().snoozeTypes).filter((entry) => entry.kind === "pullRequest");
  if (!choices.length) return [];
  const submenu = choices.map(({ key: condition, label }) => ({
    label: `${label}…`,
    click: () => win.webContents.send("snooze:pull-request", { url: pr.url, condition }),
  }));
  return [{ label: "Snooze until", submenu }];
}
