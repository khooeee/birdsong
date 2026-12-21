import type { AgentKind } from "./agentKind";
import type { AgentSignIn } from "./agentSignIn";
import type { UsageMeter } from "./usageMeter";
import type { UsagePage } from "./usagePage";
import type { UsageResetCredit } from "./usageResetCredit";

/** One agent's usage and limits, read on request; a failed read keeps the row with `error`. */
export interface AgentUsage {
  agent: AgentKind;
  /** Display name, so clients need not know every agent. */
  name: string;
  plan?: string;
  /** The CLI's login, as its own status command reports it; absent when it has none or the check failed. */
  signIn?: AgentSignIn;
  meters: UsageMeter[];
  /** Usage that is not a limit, or where the limits live instead. */
  notes: string[];
  /** Earned resets that can be spent now. Only Codex reports them. */
  resetCredits?: UsageResetCredit[];
  /** Link to the provider's usage dashboard when available. */
  page?: UsagePage;
  error?: string;
}
