import type { AgentQuestion } from "../../shared/agentQuestion";
import type { WorkflowRun } from "./WorkflowRun";

/** Show the submitted result in the same question card on desktop, mobile and voice. */
export function workflowApprovalQuestion(name: string, approval: NonNullable<WorkflowRun["approval"]>): AgentQuestion {
  return {
    kind: "workflowApproval",
    requestId: approval.requestId,
    message: approval.result,
    fields: [{
      key: "decision",
      kind: "choice",
      title: `Review the result for ${name}`,
      required: true,
      options: [
        { value: "approve", label: "Approve" },
        { value: "requestChanges", label: "Request changes" },
      ],
    }],
  };
}
