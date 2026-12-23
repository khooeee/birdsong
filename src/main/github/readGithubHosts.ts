import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { cliEnv } from "../shellEnv/cliEnv";

const HOST = /^[a-z\d](?:[a-z\d.-]*[a-z\d])?$/;

/**
 * The GitHub servers `gh` is signed in to, read from its own `hosts.yml`, where each server is a top-level key.
 * `gh auth status` lists them too, but it contacts every server, which is slow when one needs a VPN that is off.
 */
export async function readGithubHosts(): Promise<string[]> {
  const env = await cliEnv();
  const config = env.GH_CONFIG_DIR || path.join(env.XDG_CONFIG_HOME || path.join(env.HOME || homedir(), ".config"), "gh");
  const text = await readFile(path.join(config, "hosts.yml"), "utf8").catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") return "";
    throw error;
  });
  const saved = [...text.matchAll(/^["']?([^\s#"':]+)["']?:/gm)].map((match) => match[1]!);
  // `gh` also works with a server and token given only in the environment.
  const hosts = [...saved, env.GH_HOST ?? ""].map((host) => host.toLowerCase());
  return hosts.filter((host) => HOST.test(host));
}
