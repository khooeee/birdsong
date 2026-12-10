import { useEffect, useState } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { PullRequestSnooze } from "../../../shared/pullRequestSnooze";
import type { Session } from "../../../shared/session";

interface SnoozeDialogState {
  session: Session;
  /** The pull request and condition the dialog starts with; absent when opened from the rail. */
  prefill?: PullRequestSnooze;
}

/** Which session's Snooze dialog is open, from its rail menu or a pull request link's menu (sent from main via preload). */
export function useSnoozeDialog(activeTabId: ActiveTabId, sessions: Session[]) {
  const [open, setOpen] = useState<SnoozeDialogState | null>(null);

  useEffect(() => {
    const onSnoozePullRequest = (event: Event) => {
      const session = sessions.find((item) => item.id === activeTabId);
      if (session) setOpen({ session, prefill: (event as CustomEvent<PullRequestSnooze>).detail });
    };
    window.addEventListener("birdsong:snooze-pull-request", onSnoozePullRequest);
    return () => window.removeEventListener("birdsong:snooze-pull-request", onSnoozePullRequest);
  }, [activeTabId, sessions]);

  // The rail's live copy, so the dialog's list follows snoozes that end or are cancelled while it is open.
  const snoozing = open && { ...open, session: sessions.find((item) => item.id === open.session.id) ?? open.session };
  return {
    snoozing,
    openSnooze: (session: Session) => setOpen({ session }),
    dismissSnooze: () => setOpen(null),
  };
}
