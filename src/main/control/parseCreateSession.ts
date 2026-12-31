import { AGENT_KINDS, isAgentKind } from "../../shared/agentKind";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import { orList } from "../../shared/orList";
import { readNameList } from "../../shared/readNameList";
import { parseModelChoices } from "../sessions/parseModelChoices";
import { parseSessionTags } from "../sessions/parseSessionTags";

/** Validate a POST /sessions body. */
export function parseCreateSession(body: Record<string, unknown>): CreateSessionInput {
  const agent = body.agent;
  if (!isAgentKind(agent)) {
    throw new Error(`agent must be ${orList(AGENT_KINDS)}`);
  }
  const cwd = body.cwd;
  if (typeof cwd !== "string" || !cwd.trim()) throw new Error("cwd is required");
  const title = typeof body.title === "string" ? body.title : undefined;
  const pin = body.pin === true;
  const prompt = typeof body.prompt === "string" && body.prompt.trim() ? body.prompt : undefined;
  const shell = typeof body.shell === "string" && body.shell.trim() ? body.shell.trim() : undefined;
  const workflow = typeof body.workflow === "string" ? body.workflow.trim() : undefined;
  if (body.workflow !== undefined && !workflow) throw new Error("workflow must be a saved workflow name");
  if (workflow && shell) throw new Error("A workflow takes a prompt as input. Leave out shell.");
  const todo = body.todo === true || undefined;
  if (todo && (!prompt || workflow || shell)) throw new Error("A todo needs a prompt, without a workflow or shell.");
  const autoTitle = body.autoTitle === true || undefined;
  const mcpServersOff = Array.isArray(body.mcpServersOff) ? readNameList(body.mcpServersOff) ?? [] : undefined;
  const tags = body.tags === undefined ? undefined : parseSessionTags(body.tags);
  return {
    agent, cwd, title, pin, prompt, todo, shell, workflow, autoTitle, mcpServersOff, tags, ...parseModelChoices(body),
  };
}
