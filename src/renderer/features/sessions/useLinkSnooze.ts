import { useEffect } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import { ipcErrorMessage } from "../../../shared/ipcErrorMessage";
import type { LinkSnoozeRequest } from "../../../shared/linkSnoozeRequest";
import type { Session } from "../../../shared/session";
import { listenForWindowEvents } from "../shortcuts/listenForWindowEvents";

/** Snoozes the active session at once when a pull request or issue link's menu picks what to wait for. */
export function useLinkSnooze(activeTabId: ActiveTabId, sessions: Session[]) {
  useEffect(() => {
    const session = sessions.find((item) => item.id === activeTabId);
    if (!session) return;
    const onSnooze = (request: LinkSnoozeRequest) => {
      // A PR link from the chat that isn't saved on the session is kept, as a pasted one is.
      const snooze = request.type === "github.issue" ? request
        : { ...request, rememberPullRequest: !session.pullRequestUrls?.includes(request.inputs.url) };
      void window.birdsong.snoozeSession(session.id, snooze)
        .catch((error) => window.alert(`Couldn't snooze session: ${ipcErrorMessage(error)}`));
    };
    return listenForWindowEvents({ "birdsong:snooze-link": onSnooze });
  }, [activeTabId, sessions]);
}
