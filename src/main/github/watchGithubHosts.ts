import { currentPlatform } from "../platform/currentPlatform";
import type { SessionState } from "../sessions/SessionState";
import { githubHosts } from "./githubHosts";

/** Updates each session's PR links and the phones when `gh` signs in to or out of a server. */
export function watchGithubHosts(state: SessionState): void {
  githubHosts.onChange = () => {
    state.send("githubHosts:changed", undefined);
    // Sessions without a loaded transcript pick up their links when it loads.
    const changed = [...state.transcripts.keys()].filter((id) => state.refreshPullRequests(id));
    if (changed.length) state.emitSessions();
  };
  // Signing in happens in a terminal, so look again when the user comes back.
  currentPlatform.get().onReturn(() => void githubHosts.refresh());
  void githubHosts.refresh();
}
