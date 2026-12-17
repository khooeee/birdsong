import { useEffect, useState } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { Session } from "../../../shared/session";

/** Rail clicks target the clicked session. Shortcuts and menu commands target the active one. */
export function useSnoozeDialog(activeTabId: ActiveTabId, sessions: Session[]) {
  const [open, setOpen] = useState<Session | null>(null);

  useEffect(() => {
    const session = sessions.find((item) => item.id === activeTabId);
    if (!session) return;
    const onSnoozeSession = () => setOpen(session);
    window.addEventListener("birdsong:snooze-session", onSnoozeSession);
    return () => window.removeEventListener("birdsong:snooze-session", onSnoozeSession);
  }, [activeTabId, sessions]);

  // The rail's live copy, so the dialog follows a snooze that ends or is cancelled while it is open.
  const snoozing = open && (sessions.find((item) => item.id === open.id) ?? open);
  return { snoozing, openSnooze: setOpen, dismissSnooze: () => setOpen(null) };
}
