import type { ActiveTabId } from "./activeTabId";
import type { AppSettings } from "./appSettings";
import type { HostLinkStatus } from "./desktopLink/hostLinkStatus";
import type { ConnectedComputer } from "./desktopLink/connectedComputer";
import type { ThemeSettings } from "./themeSettings";
import type { AgentPermissionRequest } from "./agentPermissionRequest";
import type { AgentQuestion } from "./agentQuestion";
import type { ComposerDraft } from "./composerDraft";
import type { Cores3Command } from "./cores3Command";
import type { Cores3Status } from "./cores3Status";
import type { FindInSessionsHit } from "./findInSessionsHit";
import type { SessionFiles } from "./sessionFiles";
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
export interface SessionEvents {
  "sessions:changed": SessionListPayload;
  "session:removed": { message: string };
  "sessionDraft:commands": { id: string; commands: SlashCommand[] };
  "composerDraft:changed": { sessionId: string; draft: ComposerDraft };
  "bookmarks:changed": { sessionId: string; snapshot: SessionBookmarkSnapshot };
  "keybindings:changed": KeybindingOverrides;
  "settings:changed": AppSettings;
  "snoozeTypes:changed": void;
  "githubHosts:changed": void;
  "permission:requested": { sessionId: string; request: AgentPermissionRequest };
  "question:asked": { sessionId: string; question: AgentQuestion };
  "transcript": { sessionId: string; turn: TranscriptTurn };
  "subagent:turn": { sessionId: string; subagentId: string; turn: TranscriptTurn };
  "transcript:reset": { sessionId: string; turns: TranscriptTurn[]; draft?: string };
  "prompt:complete": { sessionId: string; announced?: boolean; notice?: string };
}

/** Additional channels sent directly to one window. */
export interface BirdsongEvents extends SessionEvents, FindEvents {
  "navigate-event": { sessionId: string; turnId: string; eventId: string };
  "files:openInSession": SessionFiles;
  "files:changed": { sessionId: string; folderId: string; paths: string[] | null };
  "app:prepareQuit": { requestId: number };
  "voice:command": VoiceCommand;
  "voice:status": VoiceStatus;
  "voice:direct:play": VoiceDirectPlay;
  "cores3:command": Cores3Command;
  "cores3:status": Cores3Status;
  "computers:changed": ConnectedComputer[];
  "hostLink:status": HostLinkStatus;
  "theme:changed": ThemeSettings;
}
