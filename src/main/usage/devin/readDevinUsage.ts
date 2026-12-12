import { agentCli } from "../agentCli";
import type { UsageReading } from "../UsageReading";
import { readDevinUsageTerminal } from "./readDevinUsageTerminal";

export function readDevinUsage(): Promise<UsageReading> {
  return readDevinUsageTerminal(agentCli("devin"));
}
