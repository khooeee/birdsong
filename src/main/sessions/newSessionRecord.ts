import { realpath } from "node:fs/promises";
import path from "node:path";
import type { CreateSessionInput } from "../../shared/createSessionInput";
import { sandboxRepository } from "../../shared/sandboxRepository";
import type { Session } from "../../shared/session";

/** The session a New Session request describes, before any agent connects. The caller adds its id. */
export async function newSessionRecord(
  input: CreateSessionInput,
  choices: Pick<Session, "title" | "status"> & { mcpServersOff: readonly string[] },
): Promise<Omit<Session, "id">> {
  const repo = input.sandboxRepo === undefined ? undefined : sandboxRepository(input.sandboxRepo);
  if (repo === null) throw new Error("Enter a GitHub repository as owner/repo.");
  const provider = input.sandboxProvider ?? "agent37";
  if (repo && provider !== "agent37" && provider !== "daytona") throw new Error("Unknown sandbox provider.");
  const cwd = repo ? "/home/node/workspace" : input.cwd;
  const root = cwd && !repo ? await realpath(cwd).catch(() => path.resolve(cwd)) : null;
  return {
    title: choices.title,
    agent: input.agent,
    cwd,
    sandbox: repo ? { provider, repo, setup: "creating" } : undefined,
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
