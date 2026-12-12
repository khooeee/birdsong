type Waiting<Request, Answer> = { request: Request; resolve: (answer: Answer | null) => void };

/**
 * Requests an agent waits on the user for, oldest first: permission requests or questions. `show` gets the oldest
 * whenever it changes, and null when none is left.
 */
export class WaitingRequests<Request extends { requestId: string }, Answer> {
  private waiting: Waiting<Request, Answer>[] = [];

  constructor(private readonly show: (request: Request | null) => void) {}

  /** Resolves with the user's answer, or null when the request is cancelled. */
  add(request: Request, signal?: AbortSignal): Promise<Answer | null> {
    if (signal?.aborted) return Promise.resolve(null);
    return new Promise((resolve) => {
      const cancel = () => this.settle(request.requestId, null);
      signal?.addEventListener("abort", cancel, { once: true });
      this.waiting.push({
        request,
        resolve: (answer) => {
          signal?.removeEventListener("abort", cancel);
          resolve(answer);
        },
      });
      if (this.waiting.length === 1) this.show(request);
    });
  }

  find(requestId: string): Request | undefined {
    return this.waiting.find(({ request }) => request.requestId === requestId)?.request;
  }

  settle(requestId: string, answer: Answer | null): void {
    const index = this.waiting.findIndex(({ request }) => request.requestId === requestId);
    if (index < 0) return;
    const [entry] = this.waiting.splice(index, 1);
    entry.resolve(answer);
    if (index === 0) this.show(this.waiting[0]?.request ?? null);
  }

  /** Answer every waiting request the same way, such as cancelled on Stop. */
  settleAll(answer: Answer | null): void {
    const waiting = this.waiting;
    if (!waiting.length) return;
    this.waiting = [];
    for (const entry of waiting) entry.resolve(answer);
    this.show(null);
  }
}
