import { randomUUID } from "node:crypto";
import type { TranscriptItem } from "../../shared/transcript";

/** The "Stopped" marker that ends a cancelled turn. */
export function stoppedItem(): TranscriptItem {
  return { id: randomUUID(), role: "stopped", text: "Stopped", at: Date.now() };
}
