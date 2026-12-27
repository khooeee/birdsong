import type { ComputersApi } from "../shared/computersApi";
import { REMOTE_COMPUTER_ARG } from "../shared/remoteComputerArg";
import { invoke } from "./invoke";
import { subscribe } from "./subscribe";

const arg = process.argv.find((value) => value.startsWith(REMOTE_COMPUTER_ARG));

export const computersApi: ComputersApi = {
  remoteComputer: arg ? decodeURIComponent(arg.slice(REMOTE_COMPUTER_ARG.length)) : null,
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
