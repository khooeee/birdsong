import { useEffect } from "react";
import { VoiceConnection } from "./VoiceConnection";
import { DirectVoiceConnection } from "./DirectVoiceConnection";

/** Own the window's voice audio for its lifetime and obey main's commands. */
export function useVoiceConnection(): void {
  useEffect(() => {
    const connection = new VoiceConnection();
    const direct = new DirectVoiceConnection();
    const offCommand = window.birdsong.onVoiceCommand((command) => {
      if (command.type === "connect") return connection.handle(command);
      if (command.type === "direct") return void direct.connect(command.micPaused);
      if (command.type === "disconnect") {
        connection.disconnect();
        direct.disconnect();
        return;
      }
      connection.handle(command);
      direct.setPaused(command.paused);
    });
    const offPlay = window.birdsong.onVoiceDirectPlay((event) => direct.handlePlay(event));
    // After a reload main may think voice is still connected; this lets it reconnect.
    window.birdsong.voiceConnection({ type: "ready" });
    return () => {
      offCommand();
      offPlay();
      connection.disconnect();
      direct.disconnect();
    };
  }, []);
}
