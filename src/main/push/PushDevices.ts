import { readFile } from "node:fs/promises";
import { isRecord } from "../../shared/isRecord";
import { SerialQueue } from "../storage/SerialQueue";
import { pushDevicesPath } from "../storage/userDataPaths";
import { writeFileAtomic } from "../storage/writeFileAtomic";
import { parsePushDevice, type PushDevice } from "./PushDevice";

/** Phones and tablets that asked to be alerted when a turn finishes. */
export class PushDevices {
  private devices: PushDevice[] | null = null;
  private readonly changes = new SerialQueue();

  list(): Promise<PushDevice[]> {
    return this.changes.run(() => this.loaded());
  }

  upsert(device: PushDevice): Promise<void> {
    return this.changes.run(async () => {
      const devices = await this.loaded();
      this.devices = [...devices.filter((item) => item.token !== device.token), device];
      await this.write();
    });
  }

  remove(token: string): Promise<void> {
    return this.changes.run(async () => {
      const devices = await this.loaded();
      this.devices = devices.filter((item) => item.token !== token);
      await this.write();
    });
  }

  /** Forget every device; each one registers again when it next pairs. */
  clear(): Promise<void> {
    return this.changes.run(async () => {
      this.devices = [];
      await this.write();
    });
  }

  private async loaded(): Promise<PushDevice[]> {
    if (this.devices) return this.devices;
    try {
      this.devices = parseDevices(JSON.parse(await readFile(pushDevicesPath(), "utf8")));
    } catch {
      this.devices = [];
    }
    return this.devices;
  }

  private write(): Promise<void> {
    return writeFileAtomic(pushDevicesPath(), `${JSON.stringify({ devices: this.devices ?? [] }, null, 2)}\n`, 0o600);
  }
}

function parseDevices(raw: unknown): PushDevice[] {
  if (!isRecord(raw) || !Array.isArray(raw.devices)) return [];
  return raw.devices.flatMap((item) => parsePushDevice(item) ?? []);
}
