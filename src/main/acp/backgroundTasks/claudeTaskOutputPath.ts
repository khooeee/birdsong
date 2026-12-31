import * as fs from "node:fs/promises";
import * as path from "node:path";

/**
 * Predicts Claude's live output path for a running command monitor before the adapter sends `outputFilePath` at the end.
 * Returns undefined if Claude does not store session data under `/tmp/claude-<uid>/<cwd-slug>`, so callers fall back to end-only output.
 */
export async function claudeTaskOutputPath(cwd: string, sessionId: string, taskId: string): Promise<string | undefined> {
  if (typeof process.getuid !== "function") return undefined;
  if (!/^[a-zA-Z0-9._-]+$/.test(sessionId) || !/^[a-zA-Z0-9._-]+$/.test(taskId)) return undefined;
  const resolved = await fs.realpath(cwd).catch(() => cwd);
  const slug = resolved.replace(/[^a-zA-Z0-9-]/g, "-");
  const projectDir = path.join("/tmp", `claude-${process.getuid()}`, slug);
  const sessionDir = path.join(projectDir, sessionId);
  const file = path.join(sessionDir, "tasks", `${taskId}.output`);
  if (await exists(file) || await exists(path.join(sessionDir, "tasks")) || await exists(sessionDir) || await exists(projectDir)) {
    return file;
  }
  return undefined;
}

async function exists(target: string): Promise<boolean> {
  return fs.stat(target).then(() => true, () => false);
}
