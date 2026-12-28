import { tmpdir } from "node:os";
import { isRecord } from "../../../shared/isRecord";
import { resolvePathCommand } from "../../acp/resolvePathCommand";
import { currentPlatform } from "../../platform/currentPlatform";
import type { UsageReading } from "../UsageReading";
import { withUsageRpc } from "../withUsageRpc";
import { parseVibeUsage } from "./parseVibeUsage";

/** Vibe requires a session ID to resolve the account. An ephemeral session stays out of history. */
export async function readVibeUsage(): Promise<UsageReading> {
  const result = await withUsageRpc(resolvePathCommand("vibe-app-server"), [], "lines", async (rpc) => {
    await rpc.request("initialize", { clientInfo: { name: "birdsong", version: currentPlatform.get().version, entrypoint: "cli" } });
    rpc.notify("initialized");
    const started = await rpc.request("session/start", { kind: "ephemeral", agentConfig: { cwd: tmpdir() } });
    const state = isRecord(started) ? started.state : undefined;
    const session = isRecord(state) ? state.session : undefined;
    if (!isRecord(session) || typeof session.id !== "string" || !session.id) {
      throw new Error("Vibe returned no session ID");
    }
    return rpc.request("account/read", { sessionId: session.id });
  });
  return parseVibeUsage(result);
}
