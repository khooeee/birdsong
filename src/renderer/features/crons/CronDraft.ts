import type { AgentKind } from "../../../shared/agentKind";
import type { CronInput } from "../../../shared/cronInput";
import type { CronTarget } from "../../../shared/cronTarget";

/** Keep new-session fields while Home is picked so switching back restores them. */
export type CronDraft = CronInput & { target: CronTarget; agent: AgentKind; cwd: string; prompt: string };
