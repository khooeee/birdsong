import type { ToolCallUpdate } from "@agentclientprotocol/sdk/unstable";
import type { CursorAskQuestionRequest } from "../../shared/agentRequests";
import type { SessionModelConfig, SessionUsage, SlashCommand } from "../../shared/session";
import type { TranscriptTurn } from "../../shared/transcript";
import type { PromptMentions } from "../mentions/PromptMentions";

export interface SessionCallbacks {
  onQuestionSettled?: (requestId: string) => void;
  onPromptStart?: () => void;
  onPromptComplete: () => void;
  /** Continue after a usage reset (epoch ms), optionally resending the refused prompt. */
  onUsageLimit?: (resetAt: number, retryPrompt?: string) => void;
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
  onStatus: (status: "connecting" | "ready" | "running" | "error" | "idle", error?: string | null) => void;
  onAskQuestion: (req: CursorAskQuestionRequest) => void;
  getSessionTitle: () => string;
  /** Reports of the user's `!` commands since the last prompt, handed over once for the next prompt. */
  takeShellContext?: () => string | null;
  /** What a prompt's `@` mentions point at: files and folders to link, other sessions to name. */
  resolveMentions?: (text: string) => PromptMentions;
}
