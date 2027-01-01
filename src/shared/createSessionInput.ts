import type { AgentKind } from "./agentKind";
import type { SandboxProvider } from "./sandboxProvider";

export interface CreateSessionInput {
  agent: AgentKind;
  cwd: string;
  /** Desktop only. Provision an isolated Claude session from this GitHub repository. */
  sandboxRepo?: string;
  /** Sandbox provider when `sandboxRepo` is set; defaults to Agent 37. */
  sandboxProvider?: SandboxProvider;
  /** Claim the agent session already configured in the new session modal. */
  draftId?: string;
  /** ACP choices to apply before the first prompt when there is no live draft. */
  modelValue?: string;
  effortValue?: string;
  speedValue?: string;
  /** A user's pick on a paired phone becomes the next New Session default. */
  rememberConfig?: boolean;
  title?: string;
  /** MCP servers to leave out, by name; absent leaves out the ones last turned off in the new session modal. */
  mcpServersOff?: string[];
  /** When true, add the session to the top of the pinned rail section. */
  pin?: boolean;
  /** Tags the session starts with. */
  tags?: string[];
  /** Started by a cron run, not the user. */
  cron?: boolean;
  /** Replace `title` with the agent's generated title once it has one. */
  autoTitle?: boolean;
  /** Sent as the first prompt once the session starts. */
  prompt?: string;
  /** Keep `prompt` in the chat without sending it: no agent starts until the next message, which takes it along. */
  todo?: boolean;
  /** Name of a workflow to run, started from `prompt`. */
  workflow?: string;
  /** Run on the Mac in the session's folder once the session starts, instead of a first prompt. */
  shell?: string;
}
