import type { BrowserWindow } from "electron";
import type { VoiceCommand } from "../../shared/voiceCommand";
import type { VoiceDirectPlay } from "../../shared/voiceDirectPlay";
import type { VoiceStatus } from "../../shared/voiceStatus";

/** Main → renderer voice channels; the renderer owns the WebRTC audio while voice is on the desktop. */
export class VoiceRendererLink {
  constructor(private readonly getWindow: () => BrowserWindow | null) {}

  command(command: VoiceCommand): void {
    this.post("voice:command", command);
  }

  status(status: VoiceStatus): void {
    this.post("voice:status", status);
  }

  play(event: VoiceDirectPlay): void {
    this.post("voice:direct:play", event);
  }

  openSettings(): void {
    this.post("settings:open", "voice");
  }

  private post(channel: string, payload?: unknown): void {
    this.getWindow()?.webContents.send(channel, payload);
  }
}
