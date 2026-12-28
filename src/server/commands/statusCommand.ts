import { service } from "../service/currentService";
import { askRunning } from "./askRunning";
import type { Command } from "./Command";

export const statusCommand: Command = {
  usage: "status",
  help: "Show how the server is set up.",
  async run() {
    const { version, pid, access, remote, keys } = await askRunning("status");
    const { remoteEnabled, controlPort, lanEnabled, lanPort } = access;
    const tailscale = !remoteEnabled ? "off" : (remote.error ?? remote.servedUrl ?? `on, but not served yet: run ${remote.serveCommand}`);
    const local = !lanEnabled ? "off" : (remote.lanError ?? `on, port ${lanPort}`);
    const saved = (has: boolean) => (has ? "saved" : "none");
    console.log([
      `Birdsong server ${version}, process ${pid}, port ${controlPort} on this computer`,
      `In background:   ${service.installed() ? `yes, starts ${service.startsWhen}` : "no, stops with its terminal"}`,
      `Tailscale:       ${tailscale}`,
      `Local network:   ${local}`,
      `Voice key:       ${saved(keys.voice)}`,
      `iPhone alerts:   ${saved(keys.iphone)}`,
      `Android alerts:  ${saved(keys.android)}`,
    ].join("\n"));
  },
};
