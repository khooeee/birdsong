/** Main → renderer instruction for the voice WebRTC connection. */
export type VoiceCommand =
  | { type: "connect"; iceServers: RTCIceServer[]; micPaused: boolean }
  /** Desktop voice without the realtime agent: the renderer streams mic PCM to main. */
  | { type: "direct"; micPaused: boolean }
  | { type: "mic"; paused: boolean }
  | { type: "disconnect" };
