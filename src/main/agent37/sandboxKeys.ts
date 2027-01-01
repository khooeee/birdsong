import { execFile } from "node:child_process";
import { userInfo } from "node:os";
import { promisify } from "node:util";
import type { Agent37Keys } from "../../shared/agent37Keys";
import { isRecord } from "../../shared/isRecord";
import { encryptedSecretFile } from "../storage/encryptedSecretFile";
import { agent37KeysPath } from "../storage/userDataPaths";

const stored = encryptedSecretFile(agent37KeysPath, "Agent 37", "sandbox keys");
const services = { api: "agent37-api-key", claude: "agent37-claude-token", github: "agent37-github-token" };
const names = Object.keys(services) as (keyof Agent37Keys)[];

// Also recognize entries created by hand. Check presence without reading passwords when showing Settings.
async function keychain(name: keyof Agent37Keys, reveal: boolean) {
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

async function saved(): Promise<Agent37Keys> {
  return JSON.parse(await stored.read() ?? "{}");
}

export const sandboxKeys = {
  async read(name: keyof Agent37Keys) {
    const value = (await saved())[name] ?? await keychain(name, true);
    if (!value && name !== "github") throw new Error("Add your Agent 37 key and Claude token in Settings → Sandbox.");
    return value;
  },

  async info() {
    const keys = await saved();
    const present = async (name: keyof Agent37Keys) => !!(keys[name] ?? await keychain(name, false));
    return { api: await present("api"), claude: await present("claude"), github: await present("github") };
  },

  async update(patch: Agent37Keys) {
    if (!isRecord(patch)) throw new Error("Expected Agent 37 keys.");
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
