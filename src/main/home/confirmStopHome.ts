import type { IpcCaller } from "../ipc/IpcCaller";

/** Ask before replacing a Home chat mid-turn; true to go ahead and stop it. */
export function confirmStopHome(caller: Pick<IpcCaller, "confirm">, action: string): Promise<boolean> {
  return caller.confirm({
    type: "warning",
    action,
    defaultCancel: true,
    message: "Home is working.",
    detail: "This stops its turn and starts a new Home chat. Find in History still has the old one.",
  });
}
