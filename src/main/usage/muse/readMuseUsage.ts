import { agentCli } from "../agentCli";
import { runUsageCommand } from "../runUsageCommand";
import type { UsageReading } from "../UsageReading";
import { parseMuseUsage } from "./parseMuseUsage";

/** Muse answers `muse usage --json` without a model call. */
export async function readMuseUsage(): Promise<UsageReading> {
  return parseMuseUsage(JSON.parse(await runUsageCommand(agentCli("muse"), ["usage", "--json"])));
}
