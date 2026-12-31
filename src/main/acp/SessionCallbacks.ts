import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";
import type { AgentQuestion } from "../../shared/agentQuestion";
import type { SessionModelConfig, SessionUsage, SlashCommand } from "../../shared/session";
import type { BackgroundTasks } from "./backgroundTasks/BackgroundTasks";
import type { TranscriptTurn } from "../../shared/transcript";
import type { PromptContext } from "./PromptContext";

export interface SessionCallbacks {
  onPromptStart?: () => void;
  onPromptComplete: (turn: TranscriptTurn | undefined) => void;
  /** A usage limit stopped the turn until `resetAt` (epoch ms, null when unknown). `retryPrompt` was refused whole. */
  onUsageLimit?: (resetAt: number | null, retryPrompt?: string) => void;
  onSteeringSupport: (supported: boolean) => void;
  /** Agent advertised `sessionCapabilities.fork` in ACP initialize. */
  onForkSupport: (supported: boolean) => void;
  onAvailableCommands: (commands: SlashCommand[]) => void;
  onUsage: (usage: SessionUsage) => void;
  onModelConfig: (config: SessionModelConfig) => void;
  /** The agent named the session (ACP `session_info_update`). */
  onTitle: (title: string) => void;
  /** The agent predicted the next prompt, or cleared its prediction (`null`). */
  onPromptSuggestion?: (text: string | null) => void;
  onTurn: (turn: TranscriptTurn) => void;
  /** A live tool call started or changed (not load/resume replay); partial updates are merged. */
  onToolCall?: (tool: ToolCallUpdate) => void;
  onTurnRemoved?: (turnId: string) => void;
  /** A turn in one of this session's subagent transcripts started or changed. */
  onSubagentTurn?: (subagentId: string, turn: TranscriptTurn) => void;
  /** Like `onToolCall`, for one of this session's subagents. */
  onSubagentToolCall?: (subagentId: string, tool: ToolCallUpdate) => void;
  /** The commands the agent runs in the background changed. */
  onBackgroundTasks?: (tasks: BackgroundTasks) => void;
  onStatus: (status: "connecting" | "ready" | "running" | "error" | "idle", error?: string | null) => void;
  /** The oldest agent question waiting for the user changed; null when none is left. */
  onQuestion?: (question: AgentQuestion | null) => void;
  /** A cron started the session; it skips questions instead of waiting. */
  cronRun?: () => boolean;
  /** The oldest permission request waiting for the user changed; null when none is left. */
  onPermissionRequest?: (request: AgentPermissionRequest | null) => void;
  getSessionTitle: () => string;
  /** Handed over once, with the next prompt: a todo, the brief after Continue with, and the user's `!` commands since the last prompt. */
  takePromptContext?: () => PromptContext | null;
}
