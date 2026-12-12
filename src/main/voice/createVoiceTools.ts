import { runVoiceSearch } from "./runVoiceSearch";
import type { VoiceConversation } from "./VoiceConversation";
import type { VoiceNotices } from "./VoiceNotices";
import type { VoiceToolContext } from "./VoiceToolContext";

const ACKNOWLEDGE_AFTER_MS = 5_000;

type Deps = Pick<VoiceToolContext, "sessions" | "preferences" | "sessionId" | "stopVoice"> & {
  conversation: Pick<VoiceConversation, "lastSpeech" | "unansweredTurn">;
  notices: VoiceNotices;
  /** The live call's key; searches need it. */
  key: () => string | null;
};

/** What the voice agent's tools act on: its session, background search, queued notices, and stopping voice. */
export function createVoiceTools({ sessions, notices, sessionId, key, stopVoice, preferences, conversation }: Deps): VoiceToolContext {
  const searching = new Set<{ session: string; query: string }>();
  return {
    sessions,
    preferences,
    lastSpeech: () => conversation.lastSpeech,
    sessionId,
    startSearch: (query, depth) => {
      const current = key();
      const session = sessionId();
      if (!current || !session) return;
      const search = { session, query };
      searching.add(search);
      const turn = conversation.unansweredTurn;
      const timer = turn && setTimeout(() => {
        if (turn === conversation.unansweredTurn && sessionId() === session) notices.acknowledgeSearch();
      }, ACKNOWLEDGE_AFTER_MS);
      void runVoiceSearch(current, sessions.getSettings().voiceModel, query, depth).then((text) => {
        clearTimeout(timer);
        searching.delete(search);
        if (sessionId() === session) notices.push(text);
      });
    },
    searching: () => [...searching].filter((search) => search.session === sessionId()).map(({ query }) => query),
    takeNotices: () => notices.take(),
    stopVoice,
  };
}
