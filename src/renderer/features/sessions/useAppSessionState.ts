import { useEffect, useMemo, useRef, useState } from "react";
import type { ActiveTabId } from "../../../shared/activeTabId";
import type { Session } from "../../../shared/session";
import { railModeStore } from "../explorer/railModeStore";
import { composerDraftStore } from "../chat/composerDraftStore";
import { seedPromptSuggestions } from "../chat/seedPromptSuggestions";
import { flatRailSessions } from "../../../shared/tabNav/flatRailSessions";
import { shareSession } from "./shareSession";
import { shareById } from "./shareById";
import { useSessionTranscripts } from "./useSessionTranscripts";
import { markStartup } from "../startup/markStartup";

/** IPC-backed session list and transcripts. */
export function useAppSessionState() {
  const [pinnedSessions, setPinnedSessions] = useState<Session[]>([]);
  const [unpinnedSessions, setUnpinnedSessions] = useState<Session[]>([]);
  const [activeTabId, setActiveTabId] = useState<ActiveTabId>(null);
  const [focusEvent, setFocusEvent] = useState<{
    id: string;
    turnId: string;
    sessionId: string;
    key: number;
  } | null>(null);
  const nextFocusKey = useRef(0);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  useEffect(() => {
    let previousActiveTabId: ActiveTabId | undefined;
    const updateActiveTabId = (id: ActiveTabId) => {
      if (previousActiveTabId !== undefined && previousActiveTabId !== id) {
        railModeStore.set("sessions");
      }
      previousActiveTabId = id;
      setActiveTabId(id);
    };

    void window.birdsong.listSessions().then((data) => {
      railModeStore.setHasSessions(data.pinned.length + data.unpinned.length > 0);
      seedPromptSuggestions([...data.pinned, ...data.unpinned]);
      void composerDraftStore.flushAll();
      setPinnedSessions(data.pinned);
      setUnpinnedSessions(data.unpinned);
      updateActiveTabId(data.activeTabId);
      markStartup("renderer.sessions");
    });

    const unsubs = [
      window.birdsong.onSessionsChanged(({ pinned: p, unpinned: u, activeTabId: a }) => {
        railModeStore.setHasSessions(p.length + u.length > 0);
        seedPromptSuggestions([...p, ...u]);
        setPinnedSessions((prev) => shareById(prev, p, shareSession));
        setUnpinnedSessions((prev) => shareById(prev, u, shareSession));
        updateActiveTabId(a);
        // A focus belongs to one session. Clear it on leaving so a later visit does not force
        // that session's right rail (which each tab keeps) back onto the old event.
        setFocusEvent((prev) => (prev && prev.sessionId !== a ? null : prev));
      }),
      window.birdsong.onSessionRemoved(({ message }) => setSessionNotice(message)),
      window.birdsong.onNavigateToEvent(({ sessionId, turnId, eventId }) => {
        setFocusEvent({
          id: eventId,
          turnId,
          sessionId,
          key: ++nextFocusKey.current,
        });
      }),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  const openSessions = useMemo(
    () => flatRailSessions(pinnedSessions, unpinnedSessions),
    [pinnedSessions, unpinnedSessions],
  );

  const activeSession = useMemo(
    () => openSessions.find((t) => t.id === activeTabId) ?? null,
    [openSessions, activeTabId],
  );

  const transcripts = useSessionTranscripts(activeSession?.id);

  return {
    pinnedSessions,
    unpinnedSessions,
    activeTabId,
    activeSession,
    transcripts,
    focusEvent,
    setFocusEvent,
    sessionNotice,
    setSessionNotice,
  };
}
