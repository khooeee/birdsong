import { fencedCode } from "../../shared/fencedCode";
import type { TranscriptTurn } from "../../shared/transcript";

/** A `!` command's output as a phone reply: fenced, with how it ended unless it simply succeeded. */
export function shellReplyMarkdown(turn: TranscriptTurn): string {
  const output = turn.assistant?.text ?? "";
  const exitCode = turn.assistant?.exitCode;
  const ending = turn.status === "stopped" ? "Stopped" : exitCode ? `Exit code ${exitCode}` : "";
  if (!output) return ending || (turn.status === "running" ? "" : "No output");
  return ending ? `${fencedCode(output)}\n\n${ending}` : fencedCode(output);
}
