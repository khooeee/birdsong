import { mkdirSync } from "node:fs";
import { Engine } from "../../main/engine/Engine";
import { currentPlatform } from "../../main/platform/currentPlatform";
import { shellEnv } from "../../main/shellEnv/shellEnv";
import { dataLock } from "../../main/storage/dataLock";
import { settingsDir } from "../../main/storage/userDataPaths";
import { insideSession } from "../commands/insideSession";
import { printPairing } from "../commands/printPairing";
import { fail } from "../fail";
import { answerRequests } from "../requests/answerRequests";
import { listenForRequests } from "../requests/listenForRequests";
import { otherBirdsongAnswers } from "./otherBirdsongAnswers";
import { stopOnSignals } from "./stopOnSignals";

/** Run Birdsong without a window until it is told to stop. */
export async function runServer(): Promise<void> {
  const { dataDir, version } = currentPlatform.get();
  if (!dataLock.take(dataDir) || (await otherBirdsongAnswers())) {
    fail("Birdsong is already running on this computer, as the desktop app or a server. Quit it first: they share the same sessions.");
  }
  mkdirSync(settingsDir(), { recursive: true, mode: 0o700 });
  insideSession.mark();
  // Agents start from the user's shell environment.
  void shellEnv.get();
  const engine = new Engine({ cronsMayRun: () => true });
  const { sessions } = engine;
  const stop = stopOnSignals(() => engine.stop(sessions.runningSessionIds()));
  engine.register();
  await sessions.init();
  // The desktop app waits for its window here.
  sessions.snoozes.startWatches();
  // Nobody is there to click Resume.
  await engine.start({ alwaysResume: true });
  const answers = answerRequests(engine, stop);
  await listenForRequests(answers);
  console.log(`Birdsong server ${version} is running.`);
  // A background service's output goes to a log, which must not hold the links.
  if (process.stdout.isTTY) printPairing(await answers.status());
}
