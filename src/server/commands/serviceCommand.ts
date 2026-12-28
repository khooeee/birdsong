import { askServer } from "../requests/askServer";
import { otherBirdsongAnswers } from "../run/otherBirdsongAnswers";
import { service } from "../service/currentService";
import { serviceCommandLine } from "../service/serviceCommandLine";
import { waitForServer } from "../service/waitForServer";
import type { Command } from "./Command";
import { insideSession } from "./insideSession";
import { UsageError } from "./UsageError";

export const serviceCommand: Command = {
  usage: "service install|start|remove",
  help: "Keep the server running in the background, and start it again after a crash or a restart.",
  async run([action, ...rest]) {
    if (rest.length) throw new UsageError("Too many arguments.");
    if (action !== "install" && action !== "start" && action !== "remove") throw new UsageError("Say install, start or remove.");
    insideSession.refuse();
    await { install, start, remove }[action]();
  },
};

async function install(): Promise<void> {
  // One may be running in another terminal.
  await askServer("stop", [], { untilExit: true });
  if (await otherBirdsongAnswers()) throw new Error("Birdsong is open on this computer. Quit it, then try again.");
  await service.install(serviceCommandLine());
  await waitForServer();
  console.log(`The server now runs in the background. It starts ${service.startsWhen}.`);
  console.log(`Connect your devices with:\n  birdsong-server pair\nSee what it prints with:\n  ${service.logCommand}`);
}

async function start(): Promise<void> {
  if (!service.installed()) throw new Error("The background service isn't installed. Install it with birdsong-server service install.");
  if (await otherBirdsongAnswers()) throw new Error("Birdsong is already running on this computer.");
  await service.start();
  await waitForServer();
  console.log("Started.");
}

async function remove(): Promise<void> {
  if (!service.installed()) return console.log("The background service isn't installed.");
  await service.remove();
  console.log("Removed. The server no longer starts by itself. Your sessions and settings are still here.");
}
