import type { BrowserWindow } from "electron";
import { keepWindowAwake } from "../lifecycle/keepWindowAwake";
import type { VoiceCommand } from "../../shared/voiceCommand";
import type { VoiceDirectPlay } from "../../shared/voiceDirectPlay";
import type { VoiceStatus } from "../../shared/voiceStatus";

/** Main → renderer voice channels; the renderer owns the desktop microphone and speaker. */
export class VoiceRendererLink {
  constructor(private readonly getWindow: () => BrowserWindow | null) {}

  command(command: VoiceCommand): void {
    this.post("voice:command", command);
  }

  status(status: VoiceStatus): void {
    this.post("voice:status", status);
    // Desktop voice keeps talking and hearing while the window is hidden. Otherwise a hidden page may sleep.
    const desktopCall = status.peer === "desktop" && status.state !== "off";
    const window = this.getWindow();
    if (window) keepWindowAwake(window.webContents, "desktopVoice", desktopCall);
  }

  play(event: VoiceDirectPlay): void {
    this.post("voice:direct:play", event);
  }

  private post(channel: string, payload?: unknown): void {
    this.getWindow()?.webContents.send(channel, payload);
  }
}
