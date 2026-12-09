import { agentCli } from "../agentCli";
import { runUsageCommand } from "../runUsageCommand";
import type { UsageReading } from "../UsageReading";
import { parseGrokUsage } from "./parseGrokUsage";

/** Grok answers `grok usage --json` with the plan limit and no model call. */
export async function readGrokUsage(): Promise<UsageReading> {
  const out = await runUsageCommand(agentCli("grok"), ["usage", "--json"]);
  try {
    return parseGrokUsage(JSON.parse(out));
  } catch (error) {
    if (error instanceof SyntaxError) return parseGrokUsage(out);
    throw error;
  }
}
