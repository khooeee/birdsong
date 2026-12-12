import type { AgentKind } from "../../../shared/agentKind";
import type { Workflow } from "../../../shared/workflow";

/** "Ship feature": plan, build, get checks green, review until approved, merge. `reviewer` does the reviews. */
export function exampleWorkflow(reviewer: AgentKind): Workflow {
  const id = () => crypto.randomUUID();
  return {
    name: "Ship feature",
    steps: [
      { id: id(), kind: "prompt", prompt: "Plan this. Don't write code yet.\n\n{{input}}", needsOk: true },
      { id: id(), kind: "prompt", prompt: "Implement the plan and open a pull request." },
      {
        id: id(), kind: "repeat", until: "passed", max: 5, steps: [
          { id: id(), kind: "wait", until: "checks" },
          { id: id(), kind: "prompt", prompt: "Fix the failing checks and push.\n\n{{previous}}" },
        ],
      },
      {
        id: id(), kind: "repeat", until: "approved", max: 3, steps: [
          {
            id: id(), kind: "prompt", agent: reviewer, outcomes: ["approved", "changes_needed"],
            prompt: "Review this pull request for bugs. Don't change any code.\n\n{{previous}}",
          },
          { id: id(), kind: "prompt", prompt: "Fix these review findings and push.\n\n{{previous}}" },
          { id: id(), kind: "wait", until: "checks" },
        ],
      },
      { id: id(), kind: "prompt", prompt: "Tell me the pull request is ready, and merge it once I approve.", needsOk: true },
    ],
  };
}
