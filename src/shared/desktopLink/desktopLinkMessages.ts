import type { BirdsongEvents } from "../birdsongEvents";
import type { Confirmation } from "../confirmation";
import type { ActiveTabId } from "../activeTabId";
import type { Session } from "../session";
import type { TranscriptItem, TranscriptTurn } from "../transcript";
import type { HostChannel } from "./ipcChannels";

/** Which streamed turn a delta is for. */
export type TurnKey = { sessionId: string; subagentId?: string };

/** A streamed turn as the steps that changed: the first `keep` steps are those of the turn sent before. */
export type TurnDelta = { turn: Omit<TranscriptTurn, "events">; keep: number; events: TranscriptItem[] };

/** The session list as its order and the sessions that changed since the last one. */
export type SessionListDelta = {
  pinned: string[];
  unpinned: string[];
  activeTabId: ActiveTabId;
  changed: Session[];
};

/** Events sent as they are; turns and the session list go as deltas. */
export type PlainEvent = Exclude<keyof BirdsongEvents, "transcript" | "subagent:turn" | "sessions:changed">;

/** What the computer that runs the sessions sends to a window on another computer. */
export type HostMessage =
  | { type: "hello"; version: string }
  | { type: "result"; id: number; value: unknown }
  | { type: "failed"; id: number; message: string }
  | { type: "event"; channel: PlainEvent; payload: unknown }
  | ({ type: "sessions" } & SessionListDelta)
  | ({ type: "turn" } & TurnKey & TurnDelta)
  /** Ask the user, in that window, before the request that needs it goes on. */
  | { type: "confirm"; id: number; question: Confirmation };

/** What the window sends back. */
export type WindowMessage =
  | { type: "call"; id: number; channel: HostChannel; args: unknown[] }
  | { type: "answer"; id: number; ok: boolean };
