import type { PromptHost } from "./PromptHost";
import type { PromptQueueHooks } from "./PromptQueue";

/** Shows a prompt waiting behind a running turn as a queued turn, and removes it if it is discarded. */
export function queuedPromptTurns(host: Pick<PromptHost, "turns" | "callbacks">): PromptQueueHooks {
  const { turns } = host;
  return {
    onWaiting: (id) => turns.setQueued(id, true),
    onReleased: (id) => turns.activate(id),
    onDiscarded: (id) => {
      const removed = turns.discard(id);
      if (removed) host.callbacks().onTurnRemoved?.(removed.id);
    },
  };
}
