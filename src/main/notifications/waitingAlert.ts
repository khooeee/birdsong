import { clipText } from "../../shared/clipText";
import type { Session } from "../../shared/session";
import type { SessionEvent } from "../sessions/SessionEventListener";

/** The alert for an event that leaves a session waiting on the user, for a tool call's approval or an agent's question; else null. */
export function waitingAlert(
  event: SessionEvent, findSession: (id: string) => Session | undefined,
): { sessionId: string; title: string; body: string } | null {
  const [channel, payload] = event;
  let text: string;
  if (channel === "permission:requested") text = `Needs approval: ${payload.request.title}`;
  else if (channel === "question:asked") {
    const { kind, message } = payload.question;
    text = `${kind === "workflowApproval" ? "Workflow needs approval" : "Question"}: ${message}`;
  } else return null;
  const session = findSession(payload.sessionId);
  if (!session) return null;
  const title = clipText(session.title.split("\n").find((line) => line.trim()) ?? "Birdsong", 120);
  return { sessionId: session.id, title, body: clipText(text, 120) };
}
