import type { SessionManager } from "../sessions/SessionManager";
import type { VoicePreferencesStore } from "./memory/VoicePreferencesStore";

/** What voice tools can read and change. */
export interface VoiceToolContext {
  sessions: SessionManager;
  preferences: VoicePreferencesStore;
  lastSpeech: () => string;
  /** The session voice belongs to; every session tool acts on it. */
  sessionId: () => string | null;
  /** Run a web search in the background; the answer arrives as a notice. */
  startSearch: (query: string, depth: "quick" | "deep") => void;
  /** Queries of web searches still running. */
  searching: () => string[];
  /** Notices queued but not yet spoken, removed from the queue so they are not announced again. */
  takeNotices: () => string[];
  stopListening: () => void;
  stopVoice: () => void;
}
