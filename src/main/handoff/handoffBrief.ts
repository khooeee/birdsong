import type { AgentKind } from "../../shared/agentKind";
import { AGENT_LABELS } from "../../shared/agentLabels";
import type { Session } from "../../shared/session";
import type { TranscriptTurn } from "../../shared/transcript";
import { briefTurn } from "./briefTurn";

/** Recent turns keep every message and tool call up to this many characters (about 15k tokens)… */
const FULL_CHARS = 60_000;
/** …and older turns keep their prompt and reply until the brief reaches this many (about 30k tokens). */
const TOTAL_CHARS = 120_000;
const GOAL_CHARS = 4_000;

/**
 * What the next agent needs to pick up a session another agent worked on. Birdsong builds it from its saved
 * transcript without asking any agent, since the previous one may be out of quota.
 */
export function handoffBrief(
  session: Pick<Session, "cwd" | "workingFolders">,
  from: AgentKind,
  turns: TranscriptTurn[],
): string {
  const sections: string[] = [];
  let used = 0;
  let omitted = 0;
  for (let index = turns.length - 1; index >= 0; index -= 1) {
    const text = briefTurn(turns[index]!, used < FULL_CHARS);
    if (!text) continue;
    if (used + text.length > TOTAL_CHARS && sections.length) {
      omitted = index + 1;
      break;
    }
    sections.push(text.slice(0, TOTAL_CHARS));
    used += text.length;
  }
  const folders = session.workingFolders.map((folder) => folder.path).filter((path) => path !== session.cwd);
  const goal = omitted ? turns.find((turn) => turn.user?.role === "user")?.user?.text.trim() : undefined;
  return [
    `You are taking over this session from ${AGENT_LABELS[from]}. Below is its transcript as Birdsong saved it, oldest first. ` +
      "Recent turns list every message and tool call; older ones keep only the prompt and the final reply. " +
      "Use it as the history behind the user's message.",
    `Folder: ${session.cwd}`,
    folders.length ? `Other working folders: ${folders.join(", ")}` : "",
    goal ? `First prompt:\n${goal.slice(0, GOAL_CHARS)}` : "",
    omitted ? `(${omitted} older turns are left out.)` : "",
    sections.reverse().join("\n\n"),
  ].filter(Boolean).join("\n\n");
}
