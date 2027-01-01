import { randomInt } from "node:crypto";
import type { McpServer } from "@agentclientprotocol/sdk/unstable";
import type { Session } from "../../shared/session";
import { BIRDSONG_SERVER_NAME } from "../mcp/birdsongServerName";
import { Agent37 } from "./Agent37";
import { connectSandbox } from "./connectSandbox";
import { sandboxKeys } from "./sandboxKeys";

/** A sandbox gets its own loopback MCP endpoint. Never send the host's MCP URLs, commands or keys. */
export function sandboxAgent(
  sandbox: NonNullable<Session["sandbox"]>,
  snooze: (inputs: Record<string, unknown>) => Promise<unknown>,
) {
  const port = randomInt(10000, 20000);
  const servers: McpServer[] = [{
    type: "http", name: BIRDSONG_SERVER_NAME, url: `http://127.0.0.1:${port}/mcp`, headers: [],
  }];
  return {
    servers,
    connect: async () => {
      if (sandbox.deleted) throw new Error("This sandbox was deleted. Only the transcript remains.");
      return connectSandbox(new Agent37(await sandboxKeys.read("api")), sandbox.id, snooze, port);
    },
  };
}
