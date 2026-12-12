import { agentCli } from "../agentCli";
import type { UsageReading } from "../UsageReading";
import { withUsageRpc } from "../withUsageRpc";
import { parseCopilotQuota } from "./parseCopilotQuota";

/** Copilot returns the active login's quota without opening a session. */
export async function readCopilotUsage(): Promise<UsageReading> {
  const result = await withUsageRpc(agentCli("copilot"), ["--headless", "--no-auto-update", "--stdio"], "content-length", async (rpc) => {
    await rpc.request("connect", { supportedTaskKinds: ["agent", "client", "shell"] });
    return rpc.request("account.getQuota");
  });
  return parseCopilotQuota(result);
}
