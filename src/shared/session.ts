import type { WorkingFolder } from "./workingFolder";
import type { AgentKind } from "./agentKind";
import type { AgentPermissionRequest } from "./agentPermissionRequest";
import type { AgentQuestion } from "./agentQuestion";
import type { BackgroundTask } from "./backgroundTask";
import type { PromptSuggestion } from "./promptSuggestion";
import type { SandboxProvider } from "./sandboxProvider";
import type { SessionSnooze } from "./sessionSnooze";
import type { WorkflowProgress } from "./workflowProgress";

export type SessionStatus = "idle" | "connecting" | "ready" | "running" | "error";

export interface SessionUsage {
  used: number;
  size: number;
  cost?: { amount: number; currency: string };
}

/** Display names and restorable ACP values of the current model, reasoning effort and speed. */
export interface SessionModelConfig {
  model?: string;
  effort?: string;
  /** Absent when the model has no speeds to choose from. */
  speed?: string;
  modelValue?: string;
  effortValue?: string;
  speedValue?: string;
  /** A speed above the standard one, which costs more. */
  faster?: boolean;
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
  /**
   * A closed sandbox keeps its transcript and must never fall back to a local agent. `setup` is the step an unfinished
   * sandbox is at; one that fails, or that a quit cuts short, is deleted and made again.
   */
  sandbox?: {
    provider?: SandboxProvider;
    /** Daytona API generation that owns `id` ("v2" on api.daytona.com, "v0" on app.daytona.io). */
    api?: "v0" | "v2";
    repo: string;
    id?: string;
    setup?: "creating" | "installing" | "cloning";
    deleted?: true;
  };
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
  /** Commands the agent left running, oldest first; finished ones stay until the next message (not persisted). */
  backgroundTasks?: BackgroundTask[];
  /** A turn finished while the session was off screen; opening it on the Mac or the phone clears this (persisted). */
  unread?: boolean;
  /** Labels the rail filters by, unique ignoring case; absent when there are none (persisted). */
  tags?: string[];
  /** The workflow it is running (set in lists; the run itself is persisted). */
  workflow?: WorkflowProgress;
  /** The Home session: always first in the rail and never closed or unpinned (set in lists, not persisted). */
  home?: boolean;
}
