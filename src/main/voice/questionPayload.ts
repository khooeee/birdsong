import type { AgentQuestion } from "../../shared/agentQuestion";

/** An open agent question with the ids `answer_question` needs. */
export function questionPayload(question: AgentQuestion) {
  return {
    request_id: question.requestId,
    ...(question.kind && { kind: question.kind }),
    message: question.message,
    questions: question.fields.map((field) => ({
      question_id: field.key,
      kind: field.kind,
      ...(field.title ? { title: field.title } : {}),
      ...(field.description ? { description: field.description } : {}),
      ...(field.multiple ? { multiple: true } : {}),
      ...(field.options
        ? { options: field.options.map((option) => ({ option_id: option.value, label: option.label })) }
        : {}),
      ...(field.otherKey ? { accepts_own_words: true } : {}),
      ...(field.required ? { required: true } : {}),
    })),
  };
}
