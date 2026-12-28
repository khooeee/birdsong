import { accessCommand } from "./accessCommand";
import type { Command } from "./Command";
import { keyCommand } from "./keyCommand";
import { newLinkCommand } from "./newLinkCommand";
import { pairCommand } from "./pairCommand";
import { portCommand } from "./portCommand";
import { runCommand } from "./runCommand";
import { serviceCommand } from "./serviceCommand";
import { statusCommand } from "./statusCommand";
import { stopCommand } from "./stopCommand";
import { updateCommand } from "./updateCommand";

/** Every `birdsong-server` command, in the order the help lists them. */
export const commands: Record<string, Command> = {
  run: runCommand,
  status: statusCommand,
  pair: pairCommand,
  tailscale: accessCommand({
    name: "tailscale",
    help: "Let your devices connect from anywhere over Tailscale.",
    enabled: "remoteEnabled",
    port: "tailscaleServePort",
  }),
  local: accessCommand({
    name: "local",
    help: "Let your devices connect on the same network.",
    enabled: "lanEnabled",
    port: "lanPort",
  }),
  "new-link": newLinkCommand,
  key: keyCommand,
  port: portCommand,
  service: serviceCommand,
  update: updateCommand,
  stop: stopCommand,
};
