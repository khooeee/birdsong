import { randomInt } from "node:crypto";
import type { McpServer } from "@agentclientprotocol/sdk/unstable";
import type { Session } from "../../shared/session";
import { BIRDSONG_SERVER_NAME } from "../mcp/birdsongServerName";
import { connectSandbox } from "./connectSandbox";
import { openSandboxClient } from "./openSandboxClient";
import { setUpSandbox } from "./setUpSandbox";

/**
 * How an agent session reaches Claude in its sandbox, which the first connection sets up; `changed` reports its steps.
 * A sandbox gets its own loopback MCP endpoint. Never send the host's MCP URLs, commands or keys.
 */
export function sandboxAgent(
  sandbox: NonNullable<Session["sandbox"]>,
  snooze: (inputs: Record<string, unknown>) => Promise<unknown>,
  changed: () => void,
) {
  const setup = new AbortController();
  const port = randomInt(10000, 20000);
  const servers: McpServer[] = [{
    type: "http", name: BIRDSONG_SERVER_NAME, url: `http://127.0.0.1:${port}/mcp`, headers: [],
  }];
  return {
    servers,
    connect: async () => {
      if (sandbox.deleted) throw new Error("This sandbox was deleted. Only the transcript remains.");
      if (sandbox.setup) await setUpSandbox(sandbox, setup.signal, changed);
      if (!sandbox.id) throw new Error("This session has no sandbox.");
      return connectSandbox(await openSandboxClient(sandbox, setup.signal), sandbox.id, snooze, port, setup.signal);
    },
    /** Ends a setup or reconnect still in progress, which deletes an unfinished sandbox. */
    stop: () => setup.abort(),
  };
}
