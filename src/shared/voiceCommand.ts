/** Main → renderer instruction for the voice WebRTC connection. */
export type VoiceCommand =
  | { type: "connect"; iceServers: RTCIceServer[]; micPaused: boolean }
  | { type: "mic"; paused: boolean }
  | { type: "disconnect" };
