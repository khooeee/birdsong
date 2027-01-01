import { provisionSandbox } from "../agent37/provisionSandbox";
import { realpath } from "node:fs/promises";
import path from "node:path";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import type { Session } from "../../shared/session";

/** The session a New Session request describes, before any agent connects. The caller adds its id. */
export async function newSessionRecord(
  input: CreateSessionInput,
  choices: Pick<Session, "title" | "status"> & { mcpServersOff: readonly string[] },
): Promise<Omit<Session, "id">> {
  const sandbox = input.sandboxRepo !== undefined ? await provisionSandbox(input.sandboxRepo) : undefined;
  const cwd = sandbox ? "/home/node/workspace" : input.cwd;
  const root = cwd && !sandbox ? await realpath(cwd).catch(() => path.resolve(cwd)) : null;
  return {
    title: choices.title,
    agent: input.agent,
    cwd,
    sandbox,
    workingFolders: root ? [{ id: "session", path: root.split(path.sep).join("/") }] : [],
    agentSessionId: null,
    status: choices.status,
    error: null,
    createdAt: Date.now(),
    cron: input.cron || undefined,
    autoTitle: input.autoTitle || undefined,
    mcpServersOff: choices.mcpServersOff.length ? [...choices.mcpServersOff] : undefined,
    tags: input.tags?.length ? input.tags : undefined,
  };
}
