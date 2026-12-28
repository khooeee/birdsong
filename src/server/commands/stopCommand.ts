import { askServer } from "../requests/askServer";
import { service } from "../service/currentService";
import type { Command } from "./Command";

export const stopCommand: Command = {
  usage: "stop",
  help: "Save everything and stop the server. Sessions that were working go on when it starts again.",
  async run() {
    if (!(await askServer("stop", [], { untilExit: true }))) return console.log("The server isn't running.");
    console.log("Stopped.");
    if (service.installed()) console.log(`It starts again ${service.startsWhen}, or now with:\n  birdsong-server service start`);
  },
};
