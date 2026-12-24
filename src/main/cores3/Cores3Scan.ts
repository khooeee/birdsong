import type { WebContents } from "electron";

/** Answers the window's Bluetooth device request, since Electron has no picker of its own. */
export class Cores3Scan {
  private readonly attached = new WeakSet<WebContents>();
  private scanning = false;
  private wanted = "";
  private choose: ((deviceId: string) => void) | null = null;
  /** The CoreS3 the last scan picked. */
  foundId = "";

  attach(contents: WebContents): void {
    if (this.attached.has(contents)) return;
    this.attached.add(contents);
    // Fires again with a new callback whenever the list of nearby CoreS3s changes.
    contents.on("select-bluetooth-device", (event, devices, choose) => {
      event.preventDefault();
      if (!this.scanning) return;
      const device = this.wanted ? devices.find(({ deviceId }) => deviceId === this.wanted) : devices[0];
      if (!device) {
        this.choose = choose;
        return;
      }
      this.scanning = false;
      this.choose = null;
      this.foundId = device.deviceId;
      choose(device.deviceId);
    });
  }

  /** Pick the CoreS3 with this id, or any when it is empty. */
  begin(wanted: string): void {
    this.cancel();
    this.scanning = true;
    this.wanted = wanted;
    this.foundId = "";
  }

  cancel(): void {
    this.scanning = false;
    const choose = this.choose;
    this.choose = null;
    // An empty id ends the request.
    choose?.("");
  }
}
