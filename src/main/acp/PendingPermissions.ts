import { randomUUID } from "node:crypto";
import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";
import { permissionRequestFromParams } from "./permissionRequestFromParams";
import { WaitingRequests } from "./WaitingRequests";

/** Permission requests waiting for the user, oldest first. The session shows the oldest until it is answered. */
export class PendingPermissions {
  private readonly waiting: WaitingRequests<AgentPermissionRequest, string>;

  constructor(show: (request: AgentPermissionRequest | null) => void) {
    this.waiting = new WaitingRequests(show);
  }

  /** Resolves with the chosen option id, or null when the request is cancelled. */
  request(params: acp.RequestPermissionRequest, signal?: AbortSignal): Promise<string | null> {
    return this.waiting.add(permissionRequestFromParams(randomUUID(), params), signal);
  }

  /** The user's choice. False when the request is gone or did not offer that option. */
  answer(requestId: string, optionId: string): boolean {
    const request = this.waiting.find(requestId);
    if (!request?.options.some((option) => option.optionId === optionId)) return false;
    this.waiting.settle(requestId, optionId);
    return true;
  }

  /** Stop, a closed session or a lost agent: every waiting request answers cancelled. */
  cancel(): void {
    this.waiting.settleAll(null);
  }
}
