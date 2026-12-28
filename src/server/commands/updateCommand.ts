import { spawn } from "node:child_process";
import { once } from "node:events";
import { accessSync, constants, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { packageRoot } from "../platform/packageRoot";
import { askServer } from "../requests/askServer";
import { service } from "../service/currentService";
import { serviceCommandLine } from "../service/serviceCommandLine";
import type { Command } from "./Command";
import { insideSession } from "./insideSession";
import { UsageError } from "./UsageError";

const RELEASES = "https://github.com/khooeee/birdsong/releases";

export const updateCommand: Command = {
  usage: "update [<version>]",
  help: "Install the latest version, or the one you name to match Birdsong on another computer.",
  async run([wanted, ...rest]) {
    if (rest.length || (wanted && !/^v?\d+\.\d+\.\d+$/.test(wanted))) throw new UsageError("Name a version like 0.0.34, or none for the latest.");
    insideSession.refuse();
    const root = packageRoot();
    if (existsSync(join(root, "src"))) {
      throw new Error("This server runs from its source code. Update that with git pull, then run npm run server again.");
    }
    const version = wanted?.replace(/^v/, "") ?? (await latestVersion());
    if (version === BIRDSONG_VERSION) return console.log(`Birdsong server ${version} is already installed.`);
    await install(root, version);
  },
};

/** The server is stopped meanwhile, since it loads parts of itself as they are needed. */
async function install(root: string, version: string): Promise<void> {
  const url = `${RELEASES}/download/v${version}/birdsong-server.tgz`;
  const { ok } = await fetch(url, { method: "HEAD" });
  if (!ok) throw new Error(`There is no birdsong-server ${version} to download from ${RELEASES}.`);
  if (!canReplace(root)) {
    throw new Error(`Another account installed this copy. Update it with:\n  sudo npm install -g ${url}\n  birdsong-server service install`);
  }
  const wasRunning = !!(await askServer("stop", [], { untilExit: true }));
  // `<prefix>/lib/node_modules/@khooeee/birdsong-server`: update this copy, wherever npm's default is.
  const prefix = dirname(dirname(dirname(dirname(root))));
  const installed = await succeeds("npm", ["install", "--global", "--prefix", prefix, "--no-audit", "--no-fund", url]);
  if (service.installed()) {
    // The new version's own command, or the old one's if npm failed. It also updates the service's settings.
    const [node, launcher] = serviceCommandLine();
    await succeeds(node!, [launcher!, "service", "install"]);
  } else if (wasRunning) {
    console.log("The server was stopped. Start it again with birdsong-server.");
  }
  if (!installed) throw new Error(`Could not install version ${version}, so ${BIRDSONG_VERSION} is still here.`);
  console.log(`Updated from ${BIRDSONG_VERSION} to ${version}.`);
}

function canReplace(root: string): boolean {
  try {
    accessSync(dirname(root), constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/** GitHub answers with a redirect to the latest release's page, which ends in its tag. */
async function latestVersion(): Promise<string> {
  const response = await fetch(`${RELEASES}/latest`, { method: "HEAD", redirect: "manual" });
  const version = /\/v(\d+\.\d+\.\d+)$/.exec(response.headers.get("location") ?? "")?.[1];
  if (!version) throw new Error("Could not find the latest version on GitHub. Try again later.");
  return version;
}

/** Run a command in this terminal; whether it worked. */
async function succeeds(command: string, args: string[]): Promise<boolean> {
  const child = spawn(command, args, { stdio: "inherit" });
  const [code] = (await once(child, "exit").catch(() => [1])) as [number | null];
  return code === 0;
}
