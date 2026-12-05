import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentKind } from "../../shared/agentKind";
import { isRecord } from "../../shared/isRecord";

/** Agent-specific reviews and the standard ACP mode-switch request while planning. */
export function planReviewPermission(agent: AgentKind, planning: boolean, params: acp.RequestPermissionRequest) {
  const { toolCall, options } = params;
  const claude = agent === "claude" && (toolCall.title === "Approve Plan" ||
    options.some(({ optionId }) => optionId.startsWith("exit-plan-")));
  const codex = agent === "codex" && toolCall.toolCallId.startsWith("plan-review:");
  const devin = agent === "devin" && options.some(({ optionId }) => optionId === "plan_accept_edits");
  if (!claude && !codex && !devin && !(planning && toolCall.kind === "switch_mode")) return null;

  const input = toolCall.rawInput;
  const content = toolCall.content?.flatMap((block) =>
    block.type === "content" && block.content.type === "text" ? [block.content.text] : [],
  ).join("\n");
  const text = isRecord(input) && typeof input.plan === "string" ? input.plan.trim() : content?.trim() ?? "";
  const decline = options.find(({ kind }) => kind === "reject_once");
  const response: acp.RequestPermissionResponse = {
    outcome: decline ? { outcome: "selected", optionId: decline.optionId } : { outcome: "cancelled" },
  };
  return { text, response };
}
