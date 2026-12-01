import { ipcMain, type BrowserWindow } from "electron";
import type { SecretKeyInfo } from "../../shared/secretKeyInfo";
import { windowDialog } from "../dialogs/windowDialog";
import { apnsKeyStore } from "./apnsKeyStore";
import { fcmKeyStore } from "./fcmKeyStore";

type KeyFileStore = {
  info(): Promise<SecretKeyInfo>;
  importFromPath(sourcePath: string): Promise<void>;
  remove(): Promise<void>;
};

/** Registers `keyInfo`, `pickKey` and `removeKey` channels for the APNs and FCM keys, each imported from a picked file. */
export function registerPushKeyIpc(getMainWindow: () => BrowserWindow | null): void {
  register("apns", apnsKeyStore, "APNs Auth Key", { name: "APNs Auth Key", extensions: ["p8"] });
  register("fcm", fcmKeyStore, "Firebase Service Account Key", { name: "Service Account Key", extensions: ["json"] });

  function register(channel: string, store: KeyFileStore, title: string, filter: Electron.FileFilter): void {
    ipcMain.handle(`${channel}:keyInfo`, () => store.info());
    ipcMain.handle(`${channel}:pickKey`, async () => {
      const picked = await windowDialog.pickOne(getMainWindow(), { title, properties: ["openFile"], filters: [filter] });
      if (picked) await store.importFromPath(picked);
      return store.info();
    });
    ipcMain.handle(`${channel}:removeKey`, async () => {
      await store.remove();
      return store.info();
    });
  }
}
