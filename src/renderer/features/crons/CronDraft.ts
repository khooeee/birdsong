import type { AgentKind } from "../../../shared/agentKind";
import type { CronInput } from "../../../shared/cronInput";

export type CronDraft = CronInput & { agent: AgentKind; cwd: string; prompt: string };
