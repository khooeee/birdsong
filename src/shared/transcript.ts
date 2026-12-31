import type { AgentKind } from "./agentKind";
import type { FileChange } from "./fileChange";

type TurnStatus = "running" | "complete" | "stopped";

export type TranscriptRole =
  | "user"
  | "assistant"
  | "thought"
  | "tool"
  | "system"
  | "stopped"
  /** A subagent the agent started; its own transcript is stored separately. */
  | "subagent"
  /** A `!` command from the composer, run on the Mac: the command is its turn's `user`, the output its `assistant`. */
  | "shell"
  /** Voice on this session: what the user said is its turn's `user`, what voice said back its `assistant`. */
  | "voice"
  /** A note Birdsong added itself, such as a snooze ending: its turn's `assistant`, never sent to the agent. */
  | "notice"
  /** Continue with moved the session to another agent: "Continued with …" is its turn's `user`, the brief its `assistant`. */
  | "handoff";

export interface TranscriptItem {
  id: string;
  role: TranscriptRole;
  text: string;
  at: number;
  /** Waiting behind an in-flight prompt (not yet sent to the agent). */
  queued?: boolean;
  /** `user` rows: the message never reached the agent; the line under it that says why. */
  unsent?: string;
  /** `user` rows: Create as Todo kept this message back (`waiting`) until the next one took it along (`sent`). */
  todo?: "waiting" | "sent";
  toolCallId?: string;
  toolStatus?: string;
  toolTitle?: string;
  fileChanges?: FileChange[];
  /** `tool` rows: saved image file names the tool returned or viewed (see storeImage). */
  images?: string[];
  /** `subagent` rows: id of the subagent transcript this row opens. */
  subagentId?: string;
  /** `shell` output: the command's exit status once it exits on its own. */
  exitCode?: number;
  /** `notice` rows: the pull request or issue the notice is about. `label` is the part of `text` that links to it. */
  link?: { label: string; url: string };
  /** `handoff` rows: the agent and agent session that worked on the turns before it, which forks from them use. */
  handoffFrom?: { agent: AgentKind; agentSessionId: string | null; supportsForkAtMessage: boolean };
}

/** One turn of work and its session updates. An agent-started turn has no user message. */
export interface TranscriptTurn {
  id: string;
  /** Turn start time — used for find sort order. */
  at: number;
  user: TranscriptItem | null;
  /** Latest assistant message; prior assistants live in `events`. */
  assistant: TranscriptItem | null;
  events: TranscriptItem[];
  /** Aggregated from tool events in this turn. */
  fileChanges: FileChange[];
  status: TurnStatus;
}
