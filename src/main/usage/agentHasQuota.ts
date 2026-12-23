import type { AgentKind } from "../../shared/agentKind";
import type { UsageMeter } from "../../shared/usageMeter";
import { readAgentUsage } from "./readAgentUsage";

/** A slow CLI counts as unknown. */
const TIMEOUT_MS = 20_000;

/** Whether the agent is signed in with plan quota left. Unknown counts as yes, since the agent itself then says no. */
export async function agentHasQuota(agent: AgentKind): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<undefined>((resolve) => {
    timer = setTimeout(() => resolve(undefined), TIMEOUT_MS);
  });
  const usage = await Promise.race([readAgentUsage(agent).catch(() => undefined), timeout]);
  clearTimeout(timer);
  if (!usage) return true;
  return usage.signIn?.state !== "signedOut" && !isUsedUp(usage.meters);
}

/** One used-up plan limit stops an agent. Limits on single models only do when every one is used up. */
function isUsedUp(meters: UsageMeter[]): boolean {
  const usedUp = ({ usedPercent, resetsAt }: UsageMeter) =>
    usedPercent !== null && usedPercent >= 100 && (resetsAt === null || resetsAt > Date.now());
  const plan = meters.filter((meter) => !meter.partial);
  return plan.length ? plan.some(usedUp) : meters.length > 0 && meters.every(usedUp);
}
