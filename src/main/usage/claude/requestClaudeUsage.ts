import { tmpdir } from "node:os";
import type { SDKControlGetUsageResponse } from "@anthropic-ai/claude-agent-sdk";
import { findOnPath } from "../../acp/findOnPath";
import { cliEnv } from "../../shellEnv/cliEnv";
import { agentCli } from "../agentCli";

/** Read Claude Code's account usage without sending a model prompt or creating a saved session. */
export async function requestClaudeUsage(): Promise<SDKControlGetUsageResponse | null> {
  try {
    const env = await cliEnv();
    const pathToClaudeCodeExecutable = findOnPath(agentCli("claude"), env.PATH ?? "");
    if (!pathToClaudeCodeExecutable) return null;

    const { query } = await import("@anthropic-ai/claude-agent-sdk");
    const abortController = new AbortController();
    const timeout = setTimeout(() => abortController.abort(), 8_000);
    try {
      const session = query({
        prompt: noMessages(),
        options: { cwd: tmpdir(), env, pathToClaudeCodeExecutable, persistSession: false, abortController },
      });
      try {
        return await session.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true });
      } finally {
        session.close();
      }
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    // Older Claude Code installations may lack the structured usage request.
    return null;
  }
}

async function* noMessages(): AsyncGenerator<never> {}
