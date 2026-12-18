import { useEffect } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { PullRequestSnoozeRequest } from "../../../shared/pullRequestSnoozeRequest";
import type { Session } from "../../../shared/session";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";

/** Snoozes the active session at once when a pull request link's menu picks what to wait for. */
export function usePullRequestLinkSnooze(activeTabId: ActiveTabId, sessions: Session[]) {
  useEffect(() => {
    const session = sessions.find((item) => item.id === activeTabId);
    if (!session) return;
    const onSnooze = ({ type, inputs }: PullRequestSnoozeRequest) => {
      // A link from the chat that isn't saved on the session is kept, as a pasted one is.
      const rememberPullRequest = !session.pullRequestUrls?.includes(inputs.url);
      void window.birdsong.snoozeSession(session.id, { type, inputs, rememberPullRequest })
        .catch((error) => window.alert(`Couldn't snooze session: ${ipcErrorMessage(error)}`));
    };
    return listenForWindowEvents({ "birdsong:snooze-pull-request": onSnooze });
  }, [activeTabId, sessions]);
}
