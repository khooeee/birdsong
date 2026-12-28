import { askServer } from "../requests/askServer";
import type { Command } from "./Command";

export const stopCommand: Command = {
  usage: "stop",
  help: "Save everything and stop the server. Sessions that were working go on when it starts again.",
  async run() {
    console.log((await askServer("stop", [], { untilExit: true })) ? "Stopped." : "The server isn't running.");
  },
};
