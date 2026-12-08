import { randomUUID } from "node:crypto";
import type * as acp from "@agentclientprotocol/sdk/unstable";
import type { AgentPermissionRequest } from "../../shared/agentPermissionRequest";
import { permissionRequestFromParams } from "./permissionRequestFromParams";

type Waiting = { request: AgentPermissionRequest; resolve: (optionId: string | null) => void };

/** Permission requests waiting for the user, oldest first. The session shows the oldest until it is answered. */
export class PendingPermissions {
  private waiting: Waiting[] = [];

  constructor(private readonly show: (request: AgentPermissionRequest | null) => void) {}

  /** Resolves with the chosen option id, or null when the request is cancelled. */
  request(params: acp.RequestPermissionRequest, signal?: AbortSignal): Promise<string | null> {
    if (signal?.aborted) return Promise.resolve(null);
    const request = permissionRequestFromParams(randomUUID(), params);
    return new Promise((resolve) => {
      const cancel = () => this.settle(request.requestId, null);
      signal?.addEventListener("abort", cancel, { once: true });
      this.waiting.push({
        request,
        resolve: (optionId) => {
          signal?.removeEventListener("abort", cancel);
          resolve(optionId);
        },
      });
      if (this.waiting.length === 1) this.show(request);
    });
  }

  /** The user's choice. False when the request is gone or did not offer that option. */
  answer(requestId: string, optionId: string): boolean {
    const entry = this.waiting.find(({ request }) => request.requestId === requestId);
    if (!entry?.request.options.some((option) => option.optionId === optionId)) return false;
    this.settle(requestId, optionId);
    return true;
  }

  /** Stop, a closed session or a lost agent: every waiting request answers cancelled. */
  cancel(): void {
    const waiting = this.waiting;
    if (!waiting.length) return;
    this.waiting = [];
    for (const entry of waiting) entry.resolve(null);
    this.show(null);
  }

  private settle(requestId: string, optionId: string | null): void {
    const index = this.waiting.findIndex(({ request }) => request.requestId === requestId);
    if (index < 0) return;
    const [entry] = this.waiting.splice(index, 1);
    entry.resolve(optionId);
    if (index === 0) this.show(this.waiting[0]?.request ?? null);
  }
}
