import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { isRecord } from "../../../shared/isRecord";
import { shellEnv } from "../../shellEnv/shellEnv";

/** `pi auth check` needs a provider: check the default one from Pi's settings (not its credentials). */
export async function piAuthCheckArgs(): Promise<string[] | undefined> {
  const dir = (await shellEnv.get()).PI_CODING_AGENT_DIR || join(homedir(), ".pi", "agent");
  try {
    const settings: unknown = JSON.parse(await readFile(join(dir, "settings.json"), "utf8"));
    const provider = isRecord(settings) ? settings.defaultProvider : undefined;
    return typeof provider === "string" ? ["auth", "check", "--provider", provider, "--json"] : undefined;
  } catch {
    return undefined;
  }
}
