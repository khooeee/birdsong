import type { AgentQuestion } from "../../shared/agentQuestion";
import type { AgentQuestionReply } from "../../shared/agentQuestionReply";
import type { PendingQuestions } from "./PendingQuestions";
import { questionReplyNote } from "./questionReplyNote";

type Target = {
  questions: PendingQuestions;
  noteSystem: (text: string) => void;
  /** Cron sessions skip questions, so an unattended run never waits on the user. */
  cronRun: () => boolean;
};

/** Wait for the user to answer an agent's question, then note the answer in the session's transcript. */
export async function askUserQuestion(
  target: Target,
  question: AgentQuestion,
  signal?: AbortSignal,
  keepAfterTurn = false,
): Promise<AgentQuestionReply | null> {
  if (target.cronRun()) {
    target.noteSystem("Skipped the agent's question: cron sessions don't ask");
    return { action: "decline" };
  }
  const reply = await target.questions.request(question, signal, keepAfterTurn);
  target.noteSystem(questionReplyNote(question, reply));
  return reply;
}
