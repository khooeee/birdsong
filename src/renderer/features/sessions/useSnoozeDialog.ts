import { useEffect, useState } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { PullRequestSnooze } from "../../../shared/pullRequestSnooze";
import type { Session } from "../../../shared/session";

interface SnoozeDialogState {
  session: Session;
  /** Only a pull request link's menu supplies a starting PR and condition. */
  prefill?: PullRequestSnooze;
}

/** The rail menu targets its row. The Session menu, shortcut and PR links target the active session. */
export function useSnoozeDialog(activeTabId: ActiveTabId, sessions: Session[]) {
  const [open, setOpen] = useState<SnoozeDialogState | null>(null);

  useEffect(() => {
    const onSnooze = (event: Event) => {
      const session = sessions.find((item) => item.id === activeTabId);
      if (!session) return;
      const { detail } = event as CustomEvent<PullRequestSnooze | null>;
      setOpen({ session, prefill: detail ?? undefined });
    };
    window.addEventListener("birdsong:snooze-session", onSnooze);
    window.addEventListener("birdsong:snooze-pull-request", onSnooze);
    return () => {
      window.removeEventListener("birdsong:snooze-session", onSnooze);
      window.removeEventListener("birdsong:snooze-pull-request", onSnooze);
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
