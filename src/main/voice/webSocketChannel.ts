import type { WebSocket } from "ws";
import type { PhoneVoiceServerMessage } from "./phoneVoiceMessages";
import type { VoiceChannel } from "./VoiceChannel";

/** Either end of a `/voice/phone` socket: binary frames are audio, text frames are JSON. */
export function webSocketChannel<Sent = PhoneVoiceServerMessage>(ws: WebSocket): VoiceChannel<Sent> {
  const send = (data: string | Buffer) => {
    if (ws.readyState === ws.OPEN) ws.send(data, { binary: typeof data !== "string" });
  };
  return {
    listen(handlers) {
      ws.on("message", (data: WebSocket.RawData, isBinary: boolean) => {
        const bytes = Buffer.isBuffer(data) ? data : Array.isArray(data) ? Buffer.concat(data) : Buffer.from(data);
        if (isBinary) return handlers.audio(new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength));
        let message: unknown;
        try {
          message = JSON.parse(bytes.toString());
        } catch {
          return; // Not JSON: ignore.
        }
        handlers.message(message);
      });
      ws.on("close", () => handlers.closed());
      // 'close' always follows; swallow so it can't crash the process.
      ws.on("error", () => {});
    },
    send: (message) => send(JSON.stringify(message)),
    sendAudio: (pcm) => send(Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)),
    close: () => ws.close(),
  };
}
