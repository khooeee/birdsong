import { runCli } from "../shellEnv/runCli";
import { parseVersion } from "./parseVersion";

/** The CLI's own `--version`; undefined when it prints none or does not answer. */
export async function readCliVersion(cliPath: string): Promise<string | undefined> {
  try {
    const { code, stdout, stderr } = await runCli(cliPath, ["--version"], 15_000);
    return code === 0 ? parseVersion(stdout) ?? parseVersion(stderr) : undefined;
  } catch {
    return undefined;
  }
}
