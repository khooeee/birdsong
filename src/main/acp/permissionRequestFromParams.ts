import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";

const MAX_DETAIL = 4000;

/** The command a tool runs, else the files it changes, else its text; Codex sends a command as argv. */
function detailOf(tool: acp.ToolCallUpdate): string | undefined {
  const command = (tool.rawInput as { command?: unknown } | undefined)?.command;
  if (typeof command === "string") return command;
  if (Array.isArray(command) && command.every((part) => typeof part === "string")) return command.join(" ");
  const paths = new Set<string>();
  for (const block of tool.content ?? []) if (block.type === "diff") paths.add(block.path);
  for (const location of tool.locations ?? []) paths.add(location.path);
  if (paths.size) return [...paths].join("\n");
  const text = (tool.content ?? []).flatMap((block) =>
    block.type === "content" && block.content.type === "text" ? [block.content.text] : [],
  ).join("\n").trim();
  return text || undefined;
}

/** What the user sees for an ACP permission request. */
export function permissionRequestFromParams(requestId: string, params: acp.RequestPermissionRequest): AgentPermissionRequest {
  // Older Claude adapters wrap a command title in backticks.
  const title = params.toolCall.title?.replace(/^`([^]*)`$/, "$1").trim() || "Permission requested";
  const detail = detailOf(params.toolCall)?.trim().slice(0, MAX_DETAIL);
  return {
    requestId,
    title,
    ...(detail && detail !== title ? { detail } : {}),
    options: params.options.map(({ optionId, name, kind }) => ({ optionId, name, kind })),
  };
}
