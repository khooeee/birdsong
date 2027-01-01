import { execFile } from "node:child_process";
import { userInfo } from "node:os";
import { promisify } from "node:util";
import type { SandboxKeyInfo, SandboxKeys } from "../../shared/sandboxKeys";
import { isRecord } from "../../shared/isRecord";
import { encryptedSecretFile } from "../storage/encryptedSecretFile";
import { sandboxKeysPath } from "../storage/userDataPaths";

const stored = encryptedSecretFile(sandboxKeysPath, "Sandbox", "sandbox keys");
const services: Record<keyof SandboxKeys, string> = {
  api: "agent37-api-key",
  daytona: "daytona-api-key",
  claude: "agent37-claude-token",
  github: "agent37-github-token",
};
const missingMessages: Record<keyof SandboxKeys, string> = {
  api: "Add your Agent 37 key in Settings → Sandbox.",
  daytona: "Add your Daytona API key in Settings → Sandbox.",
  claude: "Add your Claude Code token in Settings → Sandbox.",
  github: "",
};
const names = Object.keys(services) as (keyof SandboxKeys)[];

// Also recognize entries created by hand. Check presence without reading passwords when showing Settings.
async function keychain(name: keyof SandboxKeys, reveal: boolean) {
  if (process.platform !== "darwin") return "";
  const args = ["find-generic-password", "-a", userInfo().username, "-s", services[name]];
  if (reveal) args.push("-w");
  try {
    const { stdout } = await promisify(execFile)("/usr/bin/security", args);
    return reveal ? stdout.trim() : "present";
  } catch {
    return "";
  }
}

async function saved(): Promise<SandboxKeys> {
  return JSON.parse(await stored.read() ?? "{}");
}

export const sandboxKeys = {
  async read(name: keyof SandboxKeys) {
    const value = (await saved())[name] ?? await keychain(name, true);
    if (!value && name !== "github") throw new Error(missingMessages[name]);
    return value;
  },

  async info(): Promise<SandboxKeyInfo> {
    const keys = await saved();
    const present = async (name: keyof SandboxKeys) => !!(keys[name] ?? await keychain(name, false));
    return {
      api: await present("api"),
      daytona: await present("daytona"),
      claude: await present("claude"),
      github: await present("github"),
    };
  },

  async update(patch: SandboxKeys): Promise<SandboxKeyInfo> {
    if (!isRecord(patch)) throw new Error("Expected sandbox keys.");
    if (!(await stored.info()).secure) throw new Error("Secure key storage is unavailable.");
    const keys = await saved();
    for (const name of names) {
      const raw = patch[name];
      if (raw === undefined) continue;
      if (typeof raw !== "string" || /\s/.test(raw.trim())) throw new Error("Check the pasted token for spaces or newlines.");
      // A cleared value also disables the fallback without removing the user's Keychain item.
      keys[name] = raw.trim();
    }
    await stored.write(JSON.stringify(keys));
    return this.info();
  },
};
