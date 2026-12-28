import { parseArgs } from "node:util";
import type { AccessSettings } from "../requests/ServerRequests";
import { askRunning } from "./askRunning";
import type { Command } from "./Command";
import { parsePort } from "./parsePort";
import { printPairing } from "./printPairing";
import { UsageError } from "./UsageError";

type Way = {
  name: string;
  help: string;
  enabled: "remoteEnabled" | "lanEnabled";
  port: "tailscaleServePort" | "lanPort";
};

/** A command that turns one way to reach the server on or off. */
export function accessCommand({ name, help, enabled, port }: Way): Command {
  return {
    usage: `${name} on|off [--port <port>]`,
    help,
    async run(args) {
      const { values, positionals } = parseArgs({ args, allowPositionals: true, options: { port: { type: "string" } } });
      const [state, ...rest] = positionals;
      if ((state !== "on" && state !== "off") || rest.length) throw new UsageError("Say on or off.");
      const patch: Partial<AccessSettings> = { [enabled]: state === "on" };
      if (values.port !== undefined) patch[port] = parsePort(values.port);
      const status = await askRunning("setAccess", patch);
      if (state === "on") return printPairing(status);
      console.log("Off. Devices that used it can't connect any more.");
      if (enabled === "remoteEnabled" && status.remote.unserveCommand) {
        console.log(`Tailscale still points at the server. To stop that too:\n  ${status.remote.unserveCommand}`);
      }
    },
  };
}
