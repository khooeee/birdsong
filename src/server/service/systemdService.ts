import { existsSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { homedir, userInfo } from "node:os";
import { dirname, join } from "node:path";
import { runTool } from "./runTool";
import type { Service } from "./Service";

const UNIT = "birdsong-server.service";
const file = join(process.env.XDG_CONFIG_HOME || join(homedir(), ".config"), "systemd", "user", UNIT);
const systemctl = (...args: string[]) => runTool("systemctl", "--user", ...args);

/** Linux: a systemd service of this account. */
export const systemdService: Service = {
  startsWhen: "with this computer",
  logCommand: `journalctl --user -u ${UNIT} -f`,
  installed: () => existsSync(file),

  async install(command) {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, unit(command));
    const { username } = userInfo();
    // Without this, it would start when the user logs in and stop when they log out.
    await runTool("loginctl", "enable-linger", username).catch(() => {
      console.warn(`To start before you log in, it needs this once:\n  sudo loginctl enable-linger ${username}`);
    });
    await systemctl("daemon-reload");
    await systemctl("enable", UNIT);
    await systemctl("restart", UNIT);
  },

  start: () => systemctl("start", UNIT),

  async remove() {
    await systemctl("disable", "--now", UNIT);
    await rm(file, { force: true });
    await systemctl("daemon-reload");
  },
};

/** `mixed` lets the server save its sessions before their agents are stopped. */
function unit(command: string[]): string {
  const configHome = process.env.XDG_CONFIG_HOME;
  return `[Unit]
Description=Birdsong server

[Service]
ExecStart=${command.map(quoted).join(" ")}
${configHome ? `Environment=${quoted(`XDG_CONFIG_HOME=${configHome}`)}\n` : ""}Restart=on-failure
RestartSec=10
KillMode=mixed
TimeoutStopSec=60

[Install]
WantedBy=default.target
`;
}

/** systemd expands `%` and `$` even inside quotes. */
function quoted(text: string): string {
  return `"${text.replace(/[\\"]/g, "\\$&").replaceAll("%", "%%").replaceAll("$", "$$$$")}"`;
}
