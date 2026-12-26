import { randomUUID } from "node:crypto";
import type { TranscriptItem } from "../../shared/transcript";
import { recordTurn } from "./recordTurn";
import type { SessionDeps } from "./SessionDeps";
import { setSessionUnread } from "./setSessionUnread";

/**
 * Adds a Birdsong notice to a session as its own turn, then reports it the way a finished turn is reported:
 * the unread dot, the completion sound (or voice), and a phone alert with the notice as its body.
 * `link` makes its label in the text a link in the chat; sounds and alerts keep the plain text.
 * `report: "unread"` only adds the unread dot; `"none"` only records it, for when a turn that follows reports itself.
 */
export async function addSessionNotice(
  { state, persistence, hydration }: Pick<SessionDeps, "state" | "persistence" | "hydration">,
  sessionId: string,
  text: string,
  { report = "finished", link }: { report?: "finished" | "unread" | "none"; link?: TranscriptItem["link"] } = {},
): Promise<void> {
  if (!(await hydration.ensure(sessionId))) return;
  const at = Date.now();
  const assistant: TranscriptItem = { id: randomUUID(), role: "notice", text, at, link };
  recordTurn(state, sessionId, { id: randomUUID(), at, user: null, assistant, events: [], fileChanges: [], status: "complete" });
  if (report !== "none" && sessionId !== state.activeTabId) setSessionUnread({ state, persistence }, sessionId, true);
  persistence.queuePersist();
  if (report !== "finished") return;
  const announced = state.observer?.promptComplete(sessionId, text) ?? false;
  state.send("prompt:complete", { sessionId, announced, notice: text });
}
