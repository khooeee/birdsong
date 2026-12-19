import { useEffect } from "react";
import { DirectVoiceConnection } from "./DirectVoiceConnection";

/** Own the window's voice audio for its lifetime and obey main's commands. */
export function useVoiceConnection(): void {
  useEffect(() => {
    let stop = () => undefined;
    const frame = requestAnimationFrame(() => {
      const direct = new DirectVoiceConnection();
      const offCommand = window.birdsong.onVoiceCommand((command) => {
        if (command.type === "direct") return void direct.connect(command.micPaused);
        if (command.type === "disconnect") return direct.disconnect();
        direct.setPaused(command.paused);
      });
      const offPlay = window.birdsong.onVoiceDirectPlay((event) => direct.handlePlay(event));
      // After a reload main may think voice is still connected; this lets it reconnect.
      window.birdsong.voiceConnection({ type: "ready" });
      stop = () => {
        offCommand();
        offPlay();
        direct.disconnect();
      };
    });
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, []);
}
