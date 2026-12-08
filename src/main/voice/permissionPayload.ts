import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";

/** Enough of a long command or file list to say what it does. */
const SPOKEN_DETAIL = 600;

/** A tool call waiting for approval, with the ids `answer_permission` needs. */
export function permissionPayload(request: AgentPermissionRequest) {
  return {
    request_id: request.requestId,
    action: request.title,
    ...(request.detail ? { detail: request.detail.slice(0, SPOKEN_DETAIL) } : {}),
    options: request.options.map((option) => ({ option_id: option.optionId, name: option.name })),
  };
}
