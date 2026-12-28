import { askRunning } from "./askRunning";
import type { Command } from "./Command";
import { printPairing } from "./printPairing";

export const pairCommand: Command = {
  usage: "pair",
  help: "Show the links and QR codes that connect other devices.",
  async run() {
    printPairing(await askRunning("status"));
  },
};
