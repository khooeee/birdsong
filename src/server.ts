import { currentPlatform } from "./main/platform/currentPlatform";
import { runServer } from "./server/run/runServer";
import { serverPlatform } from "./server/platform/serverPlatform";

currentPlatform.set(serverPlatform);
void runServer();
