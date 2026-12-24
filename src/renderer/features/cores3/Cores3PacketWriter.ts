/**
 * macOS drops packets sent without a reply once its queue is full, and Chromium doesn't say so. Asking
 * for a reply to every fourth packet, and to the last one, keeps the queue short at little cost in speed.
 */
const REPLY_EVERY = 4;

/** Sends packets to the CoreS3 in order, for one connection. */
export class Cores3PacketWriter {
  private queue: BufferSource[] = [];
  private sending = false;
  private stopped = false;

  constructor(
    private readonly characteristic: BluetoothRemoteGATTCharacteristic,
    private readonly onError: (error: unknown) => void,
  ) {}

  write(packet: BufferSource): void {
    if (this.stopped) return;
    this.queue.push(packet);
    if (!this.sending) void this.send();
  }

  stop(): void {
    this.stopped = true;
    this.queue = [];
  }

  private async send(): Promise<void> {
    this.sending = true;
    let withoutReply = 0;
    try {
      while (this.queue.length) {
        const packet = this.queue.shift()!;
        if (this.queue.length && withoutReply < REPLY_EVERY - 1) {
          await this.characteristic.writeValueWithoutResponse(packet);
          withoutReply += 1;
        } else {
          await this.characteristic.writeValueWithResponse(packet);
          withoutReply = 0;
        }
      }
    } catch (error) {
      if (!this.stopped) this.onError(error);
    } finally {
      this.sending = false;
    }
  }
}
