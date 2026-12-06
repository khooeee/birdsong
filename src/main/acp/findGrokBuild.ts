import { runCli } from "../shellEnv/runCli";
import { stripAnsi } from "../../shared/stripAnsi";
import { findOnPath } from "./findOnPath";
import { resolvePathCommand } from "./resolvePathCommand";

/** Find the unified Grok Build CLI that provides the `grok acp` command. */
export async function findGrokBuild(searchPath: string): Promise<string | undefined> {
  const path = findOnPath(resolvePathCommand("grok"), searchPath) ?? findOnPath("grok", searchPath);
  if (!path) return undefined;
  try {
    const { code, stdout, stderr } = await runCli(path, ["--version"], 2_000);
    const version = /^grok\s+(\d+)\./mi.exec(stripAnsi(`${stdout}\n${stderr}`));
    return code === 0 && version && Number(version[1]) >= 2 ? path : undefined;
  } catch {
    return undefined;
  }
}
