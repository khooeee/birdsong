import { runCli } from "../shellEnv/runCli";
import { parseVersion } from "./parseVersion";

/** The CLI's own `--version`; undefined when it prints none or does not answer. */
export async function readCliVersion(cliPath: string): Promise<string | undefined> {
  try {
    const { stdout, stderr } = await runCli(cliPath, ["--version"], 15_000);
    return parseVersion(stdout) ?? parseVersion(stderr);
  } catch {
    return undefined;
  }
}
