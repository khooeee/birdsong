import { askRunning } from "./askRunning";
import type { Command } from "./Command";
import { printPairing } from "./printPairing";

export const newLinkCommand: Command = {
  usage: "new-link",
  help: "Replace the pairing links. Every paired device is cut off, alerts included, until it pairs again.",
  async run() {
    printPairing(await askRunning("newLink"));
  },
};
