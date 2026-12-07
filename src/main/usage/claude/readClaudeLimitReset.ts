import { tmpdir } from "node:os";
import { findOnPath } from "../../acp/findOnPath";
import { agentCli } from "../agentCli";
import { cliEnv } from "../../shellEnv/cliEnv";

type ClaudeLimitWindow = "five_hour" | "seven_day" | "seven_day_opus" | "seven_day_sonnet";

/** Read one of Claude Code's account usage resets without sending a model prompt or creating a saved session. */
export async function readClaudeLimitReset(window: ClaudeLimitWindow): Promise<number | null> {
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
        const usage = await session.usage_EXPERIMENTAL_MAY_CHANGE_DO_NOT_RELY_ON_THIS_API_YET({ skipBehaviors: true });
        const resetAt = Date.parse(usage.rate_limits?.[window]?.resets_at ?? "");
        return resetAt > Date.now() ? resetAt : null;
      } finally {
        session.close();
      }
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    // An unavailable usage reading leaves the original prompt error in place.
    return null;
  }
}

async function* noMessages(): AsyncGenerator<never> {}
