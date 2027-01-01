import type { AppSettings } from "../../shared/appSettings";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { Session } from "../../shared/session";
import { checkWorkflowInput } from "../workflows/checkWorkflowInput";
import type { WorkflowRunner } from "../workflows/WorkflowRunner";
import { createSandboxSession } from "./createSandboxSession";
import { createSession } from "./createSession";
import { createTodoSession } from "./createTodoSession";
import { promptSession } from "./promptSession";
import { rememberRecentFolder } from "./rememberRecentFolder";
import type { SessionDeps } from "./SessionDeps";
import type { SessionRail } from "./SessionRail";
import type { SessionShell } from "./SessionShell";
import type { SessionView } from "./SessionView";

type Host = {
  deps: SessionDeps;
  rail: SessionRail;
  workflows: WorkflowRunner;
  shell: SessionShell;
  updateSettings: (patch: Partial<AppSettings>) => Promise<unknown>;
};

/** Creates the kind of session `input` asks for and sends its first message, workflow or command; `view` switches to it. */
export async function startNewSession(
  { deps, rail, workflows, shell, updateSettings }: Host,
  input: CreateSessionInput,
  view: SessionView | null,
): Promise<Session> {
  const workflow = await checkWorkflowInput(input);
  // Remember the phone's MCP choices only after validating the selected workflow.
  if (input.rememberConfig && input.mcpServersOff) {
    await updateSettings({ lastMcpServersOff: input.mcpServersOff });
  }
  // Cron runs repeat a saved folder; they aren't a pick worth suggesting again.
  if (!input.cron && input.sandboxRepo === undefined) rememberRecentFolder(input.cwd);
  const create = input.sandboxRepo !== undefined ? createSandboxSession : input.todo ? createTodoSession : createSession;
  const session = await create(deps, input, view ? [view] : []);
  await rail.trim(session.id);
  if (input.todo || session.sandbox) return session;
  if (session.status !== "error") {
    if (workflow) await workflows.start(session.id, workflow, input.prompt ?? "");
    else if (input.prompt) await promptSession(deps, session.id, input.prompt, {});
  }
  // Commands don't need the agent, so they run even if it failed to start.
  if (input.shell) await shell.run(session.id, input.shell);
  return session;
}
