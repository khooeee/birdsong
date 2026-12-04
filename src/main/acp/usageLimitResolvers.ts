import type { AgentKind } from "../../shared/agentKind";
import type { UsageLimitResolver } from "./UsageLimitResolver";
import { claudeUsageLimitResume } from "./claudeUsageLimitResume";
import { codexUsageLimitResume } from "./codexUsageLimitResume";

export const USAGE_LIMIT_RESOLVERS: Partial<Record<AgentKind, UsageLimitResolver>> = {
  claude: claudeUsageLimitResume,
  codex: codexUsageLimitResume,
};
