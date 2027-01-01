import { enabledSnoozeTypes } from "../../shared/enabledSnoozeTypes";
import { errorMessage } from "../../shared/errorMessage";
import { isRecord } from "../../shared/isRecord";
import { getAppSettings } from "../appSettings";
import { BIRDSONG_TOOLS } from "../mcp/birdsongTools";

const tools = BIRDSONG_TOOLS.filter(({ name }) => name === "list_snooze_types" || name === "snooze_session")
  .map((tool) => tool.name === "list_snooze_types" ? tool : {
    ...tool,
    description: "Snooze this sandbox session until a time, with type time and inputs {inMinutes} or {at}.",
    inputSchema: { ...tool.inputSchema, properties: { type: { const: "time" }, inputs: tool.inputSchema.properties.inputs } },
  });

/** Never forward an arbitrary request, URL, session id or bearer token across the sandbox boundary. */
export async function sandboxMcp(message: unknown, snooze?: (inputs: Record<string, unknown>) => Promise<unknown>) {
  if (!isRecord(message)) throw new Error("Invalid MCP request");
  const { id, method } = message;
  const params = isRecord(message.params) ? message.params : {};
  const result = (value: unknown) => ({ jsonrpc: "2.0", id, result: value });
  const content = (text: string, isError = false) => result({ content: [{ type: "text", text }], isError });
  switch (method) {
    case "initialize":
      return result({
        protocolVersion: params.protocolVersion, capabilities: { tools: {} },
        serverInfo: { name: "birdsong", version: "1.0.0" },
      });
    case "ping": return result({});
    case "tools/list": return result({ tools });
    case "tools/call": {
      const types = enabledSnoozeTypes(getAppSettings().snoozeTypes).filter(({ type }) => type === "time");
      if (params.name === "list_snooze_types") return content(JSON.stringify(types));
      const args = params.arguments;
      if (params.name !== "snooze_session" || !types.length || !snooze || !isRecord(args)
        || args.sessionId !== undefined || args.type !== "time" || !isRecord(args.inputs)) {
        return content("Only a time snooze for this sandbox session is available.", true);
      }
      try {
        return content(JSON.stringify(await snooze(args.inputs)));
      } catch (error) {
        return content(errorMessage(error), true);
      }
    }
    default: return { jsonrpc: "2.0", id, error: { code: -32601, message: "Unknown method" } };
  }
}
