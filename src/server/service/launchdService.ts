import { existsSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { runTool } from "./runTool";
import type { Service } from "./Service";

const LABEL = "com.khooeee.birdsong-server";
const file = join(homedir(), "Library", "LaunchAgents", `${LABEL}.plist`);
const log = join(homedir(), "Library", "Logs", "birdsong-server.log");
const domain = `gui/${process.getuid?.()}`;

/** macOS: a LaunchAgent, which runs while this account is logged in. */
export const launchdService: Service = {
  startsWhen: "when you log in to this Mac",
  logCommand: `tail -f ~/Library/Logs/birdsong-server.log`,
  installed: () => existsSync(file),

  async install(command) {
    await unload();
    await mkdir(dirname(file), { recursive: true });
    await mkdir(dirname(log), { recursive: true });
    await writeFile(file, plist(command));
    await runTool("launchctl", "bootstrap", domain, file);
  },

  start: () => runTool("launchctl", "kickstart", `${domain}/${LABEL}`),

  async remove() {
    await unload();
    await rm(file, { force: true });
  },
};

/** Stops it too. Fails when it isn't loaded, which is just as good. */
async function unload(): Promise<void> {
  await runTool("launchctl", "bootout", `${domain}/${LABEL}`).catch(() => undefined);
}

/** `Interactive` keeps macOS from slowing down the agents' work, as it does for background jobs. */
function plist(command: string[]): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
${command.map((part) => `    <string>${escaped(part)}</string>`).join("\n")}
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <dict>
    <key>SuccessfulExit</key>
    <false/>
  </dict>
  <key>ThrottleInterval</key>
  <integer>10</integer>
  <key>ExitTimeOut</key>
  <integer>60</integer>
  <key>ProcessType</key>
  <string>Interactive</string>
  <key>StandardOutPath</key>
  <string>${escaped(log)}</string>
  <key>StandardErrorPath</key>
  <string>${escaped(log)}</string>
</dict>
</plist>
`;
}

function escaped(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
