import type { AgentKind } from "../../shared/agentKind";
import type { UsageLimitResolver } from "./UsageLimitResolver";
import { claudeUsageLimitResume } from "./claudeUsageLimitResume";
import { codexUsageLimitResume } from "./codexUsageLimitResume";
import { museUsageLimitResume } from "./museUsageLimitResume";
import { opencodeUsageLimitResume } from "./opencodeUsageLimitResume";

export const USAGE_LIMIT_RESOLVERS: Partial<Record<AgentKind, UsageLimitResolver>> = {
  claude: claudeUsageLimitResume,
  codex: codexUsageLimitResume,
  muse: museUsageLimitResume,
  opencode: opencodeUsageLimitResume,
};
