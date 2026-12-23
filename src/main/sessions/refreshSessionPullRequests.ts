import type { TranscriptTurn } from "../../shared/transcript";
import { githubPullRequest } from "../../shared/githubPullRequest";
import { transcriptPullRequests } from "../../shared/transcriptPullRequests";
import { githubHosts } from "../github/githubHosts";
import type { ManagedSession } from "./ManagedSession";

/** Combine pasted links with transcript matches on servers `gh` is signed in to, respecting removals from the session. */
export function refreshSessionPullRequests(session: ManagedSession, turns: TranscriptTurn[]): boolean {
  const edits = session.pullRequestEdits ?? {};
  const added = Object.keys(edits).filter((url) => edits[url] === "added");
  const detected = transcriptPullRequests(turns).filter((url) =>
    edits[url] !== "removed" && githubHosts.includes(githubPullRequest(url)));
  const urls = [...new Set([...added.reverse(), ...detected])];
  const previous = session.pullRequestUrls ?? [];
  if (previous.length === urls.length && previous.every((url, index) => url === urls[index])) return false;
  session.pullRequestUrls = urls.length ? urls : undefined;
  return true;
}
