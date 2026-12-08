import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { PendingPermissions } from "./PendingPermissions";

type Target = { permissions: PendingPermissions; noteSystem: (text: string) => void };

const NOTES: Record<string, string> = {
  allow_once: "Approved",
  allow_always: "Always allowed",
  reject_once: "Rejected",
  reject_always: "Always rejected",
};

/** Wait for the user to answer a permission request, then note the answer in the session's transcript. */
export async function askUserPermission(
  target: Target,
  params: acp.RequestPermissionRequest,
  signal?: AbortSignal,
): Promise<acp.RequestPermissionResponse> {
  const optionId = await target.permissions.request(params, signal);
  const option = params.options.find((item) => item.optionId === optionId);
  const title = params.toolCall.title ?? "Permission requested";
  if (!option) {
    target.noteSystem(`Approval cancelled: ${title}`);
    return { outcome: { outcome: "cancelled" } };
  }
  target.noteSystem(`${NOTES[option.kind] ?? option.name}: ${title}`);
  return { outcome: { outcome: "selected", optionId: option.optionId } };
}
