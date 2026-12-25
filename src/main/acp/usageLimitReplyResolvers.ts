import type { AgentKind } from "../../shared/agentKind";
import { antigravityUsageLimitReply } from "./antigravityUsageLimitReply";
import type { UsageLimitReplyResolver } from "./UsageLimitReplyResolver";

/** Agents that report a used-up limit as their reply to a finished turn, rather than failing it. */
export const USAGE_LIMIT_REPLY_RESOLVERS: Partial<Record<AgentKind, UsageLimitReplyResolver>> = {
  antigravity: antigravityUsageLimitReply,
};
