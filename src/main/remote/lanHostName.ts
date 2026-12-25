import { hostname } from "node:os";
import { scutilName } from "./scutilName";

/**
 * This computer's name on the local network, e.g. `chriss-macbook-pro.local`. Devices there look it up over
 * multicast DNS, so it keeps working when the router hands out a new address.
 */
export async function lanHostName(): Promise<string> {
  const name = (await scutilName("LocalHostName")) ?? hostname().split(".")[0]!;
  return `${name.toLowerCase()}.local`;
}
