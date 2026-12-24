import { cores3Uuids } from "../../../shared/cores3Uuids";
import { errorMessage } from "../../../shared/errorMessage";
import { Cores3PacketWriter } from "./Cores3PacketWriter";

/** The Bluetooth connection to a CoreS3. Main says when to connect, picks the device and knows what the packets mean. */
export class Cores3Bluetooth {
  /** 0 while disconnected. */
  private attempt = 0;
  private gatt: BluetoothRemoteGATTServer | null = null;
  private writer: Cores3PacketWriter | null = null;

  async connect(attempt: number): Promise<void> {
    this.disconnect();
    this.attempt = attempt;
    const current = () => this.attempt === attempt;
    const close = (error?: unknown) => {
      if (!current()) return;
      this.disconnect();
      window.birdsong.cores3Event({ type: "closed", attempt, error: error === undefined ? undefined : errorMessage(error) });
    };
    try {
      const device = await navigator.bluetooth.requestDevice({ filters: [{ services: [cores3Uuids.service] }] });
      if (!current()) return;
      if (!device.gatt) throw new Error("This device can’t be connected to.");
      device.addEventListener("gattserverdisconnected", () => close(), { once: true });
      this.gatt = device.gatt;
      const service = await (await device.gatt.connect()).getPrimaryService(cores3Uuids.service);
      const fromDevice = await service.getCharacteristic(cores3Uuids.fromDevice);
      const toDevice = await service.getCharacteristic(cores3Uuids.toDevice);
      fromDevice.addEventListener("characteristicvaluechanged", () => {
        const { value } = fromDevice;
        if (!value || !current()) return;
        const packet = new Uint8Array(value.buffer, value.byteOffset, value.byteLength).slice();
        window.birdsong.cores3Event({ type: "packet", attempt, packet });
      });
      await fromDevice.startNotifications();
      if (!current()) return;
      this.writer = new Cores3PacketWriter(toDevice, close);
      window.birdsong.cores3Event({ type: "open", attempt });
    } catch (error) {
      close(error);
    }
  }

  write(attempt: number, packet: Uint8Array): void {
    if (attempt === this.attempt) this.writer?.write(new Uint8Array(packet));
  }

  /** Also gives up on a connection that is still being made. */
  disconnect(): void {
    this.attempt = 0;
    this.writer?.stop();
    this.writer = null;
    this.gatt?.disconnect();
    this.gatt = null;
  }
}
