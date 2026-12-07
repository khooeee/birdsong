import type { TranscriptTurn } from "../../shared/transcript";
import { transcriptPullRequests } from "../../shared/transcriptPullRequests";
import type { ManagedSession } from "./ManagedSession";

/** Combine pasted links with transcript matches, respecting removals from the session. */
export function refreshSessionPullRequests(session: ManagedSession, turns: TranscriptTurn[]): boolean {
  const edits = session.pullRequestEdits ?? {};
  const added = Object.keys(edits).filter((url) => edits[url] === "added");
  const detected = transcriptPullRequests(turns).filter((url) => edits[url] !== "removed");
  const urls = [...new Set([...added.reverse(), ...detected])];
  const previous = session.pullRequestUrls ?? [];
  if (previous.length === urls.length && previous.every((url, index) => url === urls[index])) return false;
  session.pullRequestUrls = urls.length ? urls : undefined;
  return true;
}
