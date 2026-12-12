import { useEffect, useState } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { PullRequestSnooze } from "../../../shared/pullRequestSnooze";
import type { Session } from "../../../shared/session";

interface SnoozeDialogState {
  session: Session;
  /** Only a pull request link supplies an initial pull request and condition. */
  prefill?: PullRequestSnooze;
}

/** Rail clicks target the clicked session. Shortcuts and menu commands target the active one. */
export function useSnoozeDialog(activeTabId: ActiveTabId, sessions: Session[]) {
  const [open, setOpen] = useState<SnoozeDialogState | null>(null);

  useEffect(() => {
    const session = sessions.find((item) => item.id === activeTabId);
    if (!session) return;
    const onSnoozeSession = () => setOpen({ session });
    const onSnoozePullRequest = (event: Event) =>
      setOpen({ session, prefill: (event as CustomEvent<PullRequestSnooze>).detail });
    window.addEventListener("birdsong:snooze-session", onSnoozeSession);
    window.addEventListener("birdsong:snooze-pull-request", onSnoozePullRequest);
    return () => {
      window.removeEventListener("birdsong:snooze-session", onSnoozeSession);
      window.removeEventListener("birdsong:snooze-pull-request", onSnoozePullRequest);
    };
  }, [activeTabId, sessions]);

  // The rail's live copy, so the dialog follows a snooze that ends or is cancelled while it is open.
  const snoozing = open && { ...open, session: sessions.find((item) => item.id === open.session.id) ?? open.session };
  return {
    snoozing,
    openSnooze: (session: Session) => setOpen({ session }),
    dismissSnooze: () => setOpen(null),
  };
}
