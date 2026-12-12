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
  const autoTitle = body.autoTitle === true || undefined;
  const mcpServersOff = Array.isArray(body.mcpServersOff) ? readNameList(body.mcpServersOff) ?? [] : undefined;
  const tags = body.tags === undefined ? undefined : parseSessionTags(body.tags);
  return { agent, cwd, title, pin, prompt, shell, autoTitle, mcpServersOff, tags, ...parseModelChoices(body) };
}
