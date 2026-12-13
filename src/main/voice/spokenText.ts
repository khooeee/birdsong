const DIRECTION = /^\[speak [^\]\r\n]+\]\s*/i;

/** A direction is still arriving until its closing bracket, or while the text could still become one. */
function directionPending(text: string): boolean {
  return /^\[speak /i.test(text) ? !/[\]\r\n]/.test(text) : "[speak".startsWith(text.toLowerCase());
}

/**
 * A reply's text without its leading TTS direction, which is silent. Keep the direction out of chat, reconnect history
 * and the playback estimate. While the reply is `streaming`, hide a direction that may not be complete yet.
 */
export function spokenText(transcript: string, streaming: boolean): string {
  const text = transcript.trim();
  if (streaming && directionPending(text)) return "";
  return text.replace(DIRECTION, "");
}
