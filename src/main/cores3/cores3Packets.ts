/** First byte of every Bluetooth packet; `cores3/src/VoiceLink.cpp` has the same ones. */
const MORE_JSON = 0;
const LAST_JSON = 1;
const AUDIO = 2;

function packet(kind: number, body: Uint8Array): Uint8Array {
  const bytes = new Uint8Array(1 + body.byteLength);
  bytes[0] = kind;
  bytes.set(body, 1);
  return bytes;
}

/** Bluetooth carries small packets, so long JSON is split. One audio block always fits in one packet. */
export const cores3Packets = {
  json(message: object, packetSize: number): Uint8Array[] {
    const bytes = new TextEncoder().encode(JSON.stringify(message));
    const room = packetSize - 1;
    const packets: Uint8Array[] = [];
    for (let at = 0; at < bytes.byteLength; at += room) {
      const last = at + room >= bytes.byteLength;
      packets.push(packet(last ? LAST_JSON : MORE_JSON, bytes.subarray(at, at + room)));
    }
    return packets;
  },

  audio: (block: Uint8Array): Uint8Array => packet(AUDIO, block),

  /** Joins split JSON. Packets that make no sense are skipped. */
  reader(on: { json: (message: unknown) => void; audio: (block: Uint8Array) => void }): (bytes: Uint8Array) => void {
    let pending: Uint8Array[] = [];
    return (bytes) => {
      const body = bytes.subarray(1);
      if (bytes[0] === AUDIO) return on.audio(body);
      if (bytes[0] !== MORE_JSON && bytes[0] !== LAST_JSON) return;
      pending.push(body);
      if (bytes[0] === MORE_JSON) return;
      const text = Buffer.concat(pending).toString();
      pending = [];
      let message: unknown;
      try {
        message = JSON.parse(text);
      } catch {
        return;
      }
      on.json(message);
    };
  },
};
