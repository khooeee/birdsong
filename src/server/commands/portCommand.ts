import { askRunning } from "./askRunning";
import type { Command } from "./Command";
import { parsePort } from "./parsePort";
import { UsageError } from "./UsageError";

export const portCommand: Command = {
  usage: "port <port>",
  help: "Change the port on this computer that Tailscale points at.",
  async run([port, ...rest]) {
    if (!port || rest.length) throw new UsageError("Say which port.");
    const { remote } = await askRunning("setAccess", { controlPort: parsePort(port) });
    console.log(remote.error ?? `The server now uses port ${port}.`);
    if (remote.serveCommand && !remote.servedUrl) console.log(`Point Tailscale at it:\n  ${remote.serveCommand}`);
  },
};
