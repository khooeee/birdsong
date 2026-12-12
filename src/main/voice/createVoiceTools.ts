import type { SessionManager } from "../sessions/SessionManager";
import { runVoiceSearch } from "./runVoiceSearch";
import type { VoiceNotices } from "./VoiceNotices";
import type { VoiceToolContext } from "./VoiceToolContext";

type Deps = Pick<VoiceToolContext, "preferences" | "lastSpeech"> & {
  sessions: SessionManager;
  notices: VoiceNotices;
  sessionId: () => string | null;
  /** The live call's key; searches need it. */
  key: () => string | null;
  stopVoice: () => void;
};

/** What the voice agent's tools act on: its session, background search, queued notices, and stopping voice. */
export function createVoiceTools({ sessions, notices, sessionId, key, stopVoice, preferences, lastSpeech }: Deps): VoiceToolContext {
  const searching = new Set<{ session: string; query: string }>();
  return {
    sessions,
    preferences,
    lastSpeech,
    sessionId,
    startSearch: (query, depth) => {
      const current = key();
      const session = sessionId();
      if (!current || !session) return;
      const search = { session, query };
      searching.add(search);
      void runVoiceSearch(current, sessions.getSettings().voiceModel, query, depth).then((text) => {
        searching.delete(search);
        if (sessionId() === session) notices.push(text);
      });
    },
    searching: () => [...searching].filter((search) => search.session === sessionId()).map(({ query }) => query),
    takeNotices: () => notices.take(),
    stopVoice,
  };
}
