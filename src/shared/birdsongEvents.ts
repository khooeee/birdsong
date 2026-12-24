import type { ActiveTabId } from "./activeTabId";
import type { AgentPermissionRequest } from "./agentPermissionRequest";
import type { AgentQuestion } from "./agentQuestion";
import type { ComposerDraft } from "./composerDraft";
import type { Cores3Command } from "./cores3Command";
import type { Cores3Status } from "./cores3Status";
import type { FindInSessionsHit } from "./findInSessionsHit";
import type { HomeFiles } from "./homeFiles";
import type { KeybindingOverrides } from "./keybindings/keybindings";
import type { Session, SlashCommand } from "./session";
import type { SessionBookmarkSnapshot } from "./sessionBookmarkSnapshot";
import type { TranscriptTurn } from "./transcript";
import type { VoiceCommand } from "./voiceCommand";
import type { VoiceDirectPlay } from "./voiceDirectPlay";
import type { VoiceStatus } from "./voiceStatus";

export interface SessionListPayload {
  pinned: Session[];
  unpinned: Session[];
  activeTabId: ActiveTabId;
}

export interface FindEvents {
  "find:progress": { searchId: number; scanned: number; total: number; matchCount: number };
  "find:chunk": { searchId: number; added: FindInSessionsHit[] };
  "find:done": { searchId: number; stopped: boolean };
}

/** SessionState sends these to both the renderer and main-process listeners. */
export interface SessionEvents extends FindEvents {
  "sessions:changed": SessionListPayload;
  "session:removed": { message: string };
  "sessionDraft:commands": { id: string; commands: SlashCommand[] };
  "composerDraft:changed": { sessionId: string; draft: ComposerDraft };
  "bookmarks:changed": { sessionId: string; snapshot: SessionBookmarkSnapshot };
  "keybindings:changed": KeybindingOverrides;
  "snoozeTypes:changed": void;
  "githubHosts:changed": void;
  "permission:requested": { sessionId: string; request: AgentPermissionRequest };
  "question:asked": { sessionId: string; question: AgentQuestion };
  "transcript": { sessionId: string; turn: TranscriptTurn };
  "subagent:turn": { sessionId: string; subagentId: string; turn: TranscriptTurn };
  "transcript:reset": { sessionId: string; turns: TranscriptTurn[]; draft?: string };
  "prompt:complete": { sessionId: string; announced?: boolean; notice?: string };
  "navigate-event": { sessionId: string; turnId: string; eventId: string };
}

/** Additional channels sent directly to the renderer. */
export interface BirdsongEvents extends SessionEvents {
  "files:openInHome": HomeFiles;
  "files:changed": { sessionId: string; folderId: string; paths: string[] | null };
  "app:prepareQuit": { requestId: number };
  "voice:command": VoiceCommand;
  "voice:status": VoiceStatus;
  "voice:direct:play": VoiceDirectPlay;
  "cores3:command": Cores3Command;
  "cores3:status": Cores3Status;
}
