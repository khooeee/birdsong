import { useEffect } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { PullRequestSnoozeRequest } from "../../../shared/pullRequestSnoozeRequest";
import type { Session } from "../../../shared/session";

/** Snoozes the active session at once when a pull request link's menu picks what to wait for. */
export function usePullRequestLinkSnooze(activeTabId: ActiveTabId, sessions: Session[]) {
  useEffect(() => {
    const session = sessions.find((item) => item.id === activeTabId);
    if (!session) return;
    const onSnooze = (event: Event) => {
      const { type, inputs } = (event as CustomEvent<PullRequestSnoozeRequest>).detail;
      // A link from the chat that isn't saved on the session is kept, as a pasted one is.
      const rememberPullRequest = !session.pullRequestUrls?.includes(inputs.url);
      void window.birdsong.snoozeSession(session.id, { type, inputs, rememberPullRequest })
        .catch((error) => window.alert(`Couldn't snooze session: ${ipcErrorMessage(error)}`));
    };
    window.addEventListener("birdsong:snooze-pull-request", onSnooze);
    return () => window.removeEventListener("birdsong:snooze-pull-request", onSnooze);
  }, [activeTabId, sessions]);
}
