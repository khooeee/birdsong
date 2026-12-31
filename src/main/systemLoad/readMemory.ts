import type { SystemLoad } from "../../shared/systemLoad";
import { readLinuxMemory } from "./readLinuxMemory";
import { readMacMemory } from "./readMacMemory";

/** Memory in use, without the file cache, which the system gives back when apps need it. */
export function readMemory(): Promise<SystemLoad["memory"]> {
  if (process.platform === "darwin") return readMacMemory();
  if (process.platform === "linux") return readLinuxMemory();
  return Promise.reject(new Error(`Can't read memory use on ${process.platform}.`));
}
