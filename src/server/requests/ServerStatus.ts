import type { RemoteStatus } from "../../shared/remoteStatus";
import type { AccessSettings } from "./ServerRequests";

export interface ServerStatus {
  version: string;
  pid: number;
  access: AccessSettings;
  remote: RemoteStatus;
  /** Which keys are saved. */
  keys: { voice: boolean; iphone: boolean; android: boolean };
}
