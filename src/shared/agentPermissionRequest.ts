/** A tool call waiting for the user's approval while agent permissions are set to Ask. */
export interface AgentPermissionRequest {
  requestId: string;
  /** What the agent wants to do, such as "git push" or "Edit src/app.ts". */
  title: string;
  /** The command it runs, or the files it changes; absent when the agent sent neither. */
  detail?: string;
  /** The agent's own choices, in its order. `kind` is allow_once, allow_always, reject_once or reject_always. */
  options: Array<{ optionId: string; name: string; kind: string }>;
}
