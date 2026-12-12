import type { WorkingFolder } from "./workingFolder";
import type { AgentKind } from "./agentKind";
import type { AgentPermissionRequest } from "./agentPermissionRequest";
import type { AgentQuestion } from "./agentQuestion";
import type { PromptSuggestion } from "./promptSuggestion";
import type { PlanningMode } from "./planningMode";
import type { SessionSnooze } from "./sessionSnooze";
import type { WorkflowProgress } from "./workflowProgress";

export type SessionStatus = "idle" | "connecting" | "ready" | "running" | "error";

export interface SessionUsage {
  used: number;
  size: number;
  cost?: { amount: number; currency: string };
}

/** Display names and restorable ACP values of the current model and reasoning effort. */
export interface SessionModelConfig {
  model?: string;
  effort?: string;
  modelValue?: string;
  effortValue?: string;
}

export interface SlashCommand {
  name: string;
  description: string;
  hint?: string;
}

export interface Session {
  id: string;
  title: string;
  agent: AgentKind;
  cwd: string;
  /** Ordered roots shown in Files mode, independent of the agent's starting cwd. */
  workingFolders: WorkingFolder[];
  /** ACP agent session id (not the Birdsong session folder id). */
  agentSessionId: string | null;
  status: SessionStatus;
  supportsSteering?: boolean;
  /** Agent supports ACP `session/fork` (assumed until an agent of this kind connects). */
  supportsFork?: boolean;
  /** Fork can drop agent history after a transcript message, not just copy all of it. */
  supportsForkAtMessage?: boolean;
  error: string | null;
  createdAt: number;
  /** ACP slash commands advertised by the agent for this session. */
  slashCommands?: SlashCommand[];
  /** Context window usage from ACP usage_update (persisted in session meta). */
  usage?: SessionUsage;
  /** Current model and effort from ACP config options (persisted in session meta). */
  modelConfig?: SessionModelConfig;
  /** The connected agent advertises a Plan choice. */
  supportsPlanning?: boolean;
  /** Plan mode is active. The previous mode is saved so Build still works after restart. */
  planningMode?: PlanningMode;
  /** Plan chip state in a session payload. Absent if Plan mode isn't offered. */
  planActive?: boolean;
  /** MCP servers this session leaves out, by name; absent when it gets every one (persisted). */
  mcpServersOff?: string[];
  /** Started by a cron run (persisted); forks of it are the user's own. */
  cron?: boolean;
  /** Take the agent's generated title (persisted); cleared when the user renames the session. */
  autoTitle?: boolean;
  /** When to continue a turn its usage limit stopped (epoch ms, persisted); the next prompt or a stop clears it. */
  resumeAt?: number;
  /** The pending snooze (persisted); absent when there is none. When it ends, the session wakes into Pinned. */
  snooze?: SessionSnooze;
  /** Pull request links shown on the session and suggested for snoozes. */
  pullRequestUrls?: string[];
  /** Quitting interrupted this session mid-turn. Sending a prompt clears it. */
  interrupted?: boolean;
  /** The agent's predicted next prompt, filled into empty composers; sending any prompt clears it (not persisted). */
  promptSuggestion?: PromptSuggestion;
  /** The oldest tool call waiting for the user's approval; later ones show after it is answered (not persisted). */
  permissionRequest?: AgentPermissionRequest;
  /** The oldest agent question waiting for the user; later ones show after it is answered (not persisted). */
  question?: AgentQuestion;
  /** A turn finished while the session was off screen; opening it on the Mac or the phone clears this (persisted). */
  unread?: boolean;
  /** Labels the rail filters by, unique ignoring case; absent when there are none (persisted). */
  tags?: string[];
  /** The workflow it is running (set in lists; the run itself is persisted). */
  workflow?: WorkflowProgress;
  /** The Home session: always first in the rail and never closed or unpinned (set in lists, not persisted). */
  home?: boolean;
}
