import type { ComputersApi } from "../shared/computersApi";
import { REMOTE_COMPUTER_ARG } from "../shared/remoteComputerArg";
import { REMOTE_COMPUTER_ID_ARG } from "../shared/remoteComputerIdArg";
import { invoke } from "./invoke";
import { subscribe } from "./subscribe";

/** A renderer process argument's value; null when main didn't pass it. */
function argValue(prefix: string): string | null {
  const arg = process.argv.find((value) => value.startsWith(prefix));
  return arg ? decodeURIComponent(arg.slice(prefix.length)) : null;
}

export const computersApi: ComputersApi = {
  remoteComputer: argValue(REMOTE_COMPUTER_ARG),
  remoteComputerId: argValue(REMOTE_COMPUTER_ID_ARG),
  listComputers: () => invoke("computers:list"),
  onComputersChanged: (cb) => subscribe("computers:changed", cb),
  addComputer: (link, name) => invoke("computers:add", link, name),
  renameComputer: (id, name) => invoke("computers:rename", id, name),
  removeComputer: (id) => invoke("computers:remove", id),
  openComputer: (id) => invoke("computers:open", id),
  openOwnWindow: () => invoke("computers:openOwn"),
  getHostLinkStatus: () => invoke("hostLink:status"),
  onHostLinkStatus: (cb) => subscribe("hostLink:status", cb),
  retryHostLink: () => invoke("hostLink:retry"),
};
