import type { AppSettings } from "../../shared/appSettings";
import type { ServerStatus } from "./ServerStatus";

export type AccessSettings = Pick<AppSettings, "remoteEnabled" | "controlPort" | "tailscaleServePort" | "lanEnabled" | "lanPort">;

/** A key to save, or to remove when `value` or `path` is null. */
export type KeyChange =
  | { key: "voice"; value: string | null }
  /** Ids left out keep their saved values. */
  | { key: "iphone"; path: string | null; ids: Partial<Pick<AppSettings, "apnsKeyId" | "apnsTeamId">> }
  | { key: "android"; path: string | null };

/** What the `birdsong-server` commands ask of the running server. Only this account can ask, through a socket file. */
export interface ServerRequests {
  status(): Promise<ServerStatus>;
  setAccess(patch: Partial<AccessSettings>): Promise<ServerStatus>;
  /** Replace the pairing links, which disconnects every paired device. */
  newLink(): Promise<ServerStatus>;
  setKey(change: KeyChange): Promise<ServerStatus>;
  /** Save and exit. The connection closes when the server is gone. */
  stop(): Promise<void>;
}
