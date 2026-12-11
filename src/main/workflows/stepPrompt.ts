import { orList } from "../../shared/orList";
import type { WorkflowPromptStep } from "../../shared/workflow";
import type { WorkflowRun } from "./WorkflowRun";

/** What a prompt step sends: its prompt filled in, then how the agent ends the step. */
export function stepPrompt(run: WorkflowRun, step: WorkflowPromptStep): string {
  const values: Record<string, string> = { input: run.input, previous: run.previous };
  const filled = step.prompt.replace(/\{\{(input|previous)\}\}/g, (_match, name: string) => values[name]!);
  // A workflow that never mentions the input still starts from it.
  const unused = !run.done.length && run.input && !JSON.stringify(run.workflow.steps).includes("{{input}}");
  const prompt = unused ? `${filled}\n\n${run.input}` : filled;

  const outcome = step.outcomes?.length ? `, the outcome (${orList(step.outcomes.map((name) => `\`${name}\``))})` : "";
  const ok = step.needsOk
    ? "Show me the result and end your turn. Only once I approve it, call"
    : "When this step is done, call";
  return `${prompt}\n\n---\nWorkflow step: ${run.workflow.name}. ${ok} Birdsong's \`finish_step\` tool with a short result${outcome} ` +
    "and any pull request URL, then end your turn. Don't start later steps yourself.";
}
