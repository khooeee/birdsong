import { currentPlatform } from "./main/platform/currentPlatform";
import { runCommandLine } from "./server/commands/runCommandLine";
import { serverPlatform } from "./server/platform/serverPlatform";

currentPlatform.set(serverPlatform);
void runCommandLine(process.argv.slice(2));
