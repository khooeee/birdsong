import type { AgentKind } from "../../../shared/agentKind";
import type { CronInput } from "../../../shared/cronInput";
import type { CronTarget } from "../../../shared/cronTarget";

/** The cron form's state. It keeps title, agent, folder and pin while Home is picked, so switching back restores them. */
export type CronDraft = CronInput & { target: CronTarget; agent: AgentKind; cwd: string };
