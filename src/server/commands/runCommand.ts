import { runServer } from "../run/runServer";
import type { Command } from "./Command";

export const runCommand: Command = {
  usage: "run",
  help: "Run the server here until Ctrl+C. Also what birdsong-server does on its own.",
  run: () => runServer(),
};
