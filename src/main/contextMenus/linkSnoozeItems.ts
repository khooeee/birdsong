import type { BrowserWindow, MenuItemConstructorOptions } from "electron";
import { enabledSnoozeTypes } from "../../shared/enabledSnoozeTypes";
import { githubIssue } from "../../shared/githubIssue";
import { githubPullRequest } from "../../shared/githubPullRequest";
import type { LinkSnoozeRequest } from "../../shared/linkSnoozeRequest";
import type { SnoozePreference } from "../../shared/snoozePreferences";

/** The snoozes to offer, from the computer whose session is open. */
export type LinkSnoozes = {
  snoozeTypes: readonly SnoozePreference[];
  /** Servers `gh` is signed in to there. */
  githubHosts: readonly string[];
};

/** For a pull request or issue link on a server `gh` is signed in to, a submenu whose items snooze the open session on it at once. */
export function linkSnoozeItems(
  win: BrowserWindow, link: string | undefined, { snoozeTypes, githubHosts }: LinkSnoozes,
): MenuItemConstructorOptions[] {
  const pr = githubPullRequest(link);
  const target = pr ?? githubIssue(link);
  if (!target || !githubHosts.includes(target.host)) return [];
  const kind = pr ? "pullRequest" : "issue";
  const submenu = enabledSnoozeTypes(snoozeTypes).flatMap((entry) => {
    if (entry.kind !== kind) return [];
    const request: LinkSnoozeRequest = { type: entry.type, inputs: { url: target.url } };
    // A native menu drops a single "&" as a shortcut marker and shows "&&" as "&".
    const label = entry.label.replaceAll("&", "&&");
    return [{ label, click: () => win.webContents.send("snooze:link", request) }];
  });
  return submenu.length ? [{ label: "Snooze until", submenu }] : [];
}
