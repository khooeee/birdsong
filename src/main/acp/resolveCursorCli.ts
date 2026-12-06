import { runCli } from "../shellEnv/runCli";
import { stripAnsi } from "../../shared/stripAnsi";
import { findOnPath } from "./findOnPath";
import { resolvePathCommand } from "./resolvePathCommand";

type CursorCli = { path: string; grokBuild: boolean };

async function versionText(path: string): Promise<string> {
  try {
    const { code, stdout, stderr } = await runCli(path, ["--version"], 2_000);
    return code === 0 ? stripAnsi(`${stdout}\n${stderr}`) : "";
  } catch {
    return "";
  }
}

/** Prefer the unified CLI. The older Grok CLI can also install an unrelated `agent` alias. */
export async function resolveCursorCli(searchPath: string): Promise<CursorCli | undefined> {
  for (const name of ["grok", "cursor-agent", "agent"]) {
    const path = findOnPath(resolvePathCommand(name), searchPath) ?? findOnPath(name, searchPath);
    if (!path) continue;
    const version = await versionText(path);
    const grokMajor = /^grok\s+(\d+)\./mi.exec(version)?.[1];
    if (grokMajor !== undefined && Number(grokMajor) >= 2) return { path, grokBuild: true };
    if (grokMajor === undefined && name !== "grok") return { path, grokBuild: false };
  }
  return undefined;
}
