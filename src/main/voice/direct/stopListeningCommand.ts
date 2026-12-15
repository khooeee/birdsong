/**
 * Whole-utterance commands that pause the mic, like the mic button. The agent keeps working and talking.
 * Anything longer ("stop listening on port 3000") is a normal prompt.
 */
const STOP_LISTENING = /^(?:(?:ok(?:ay)?|please)[,\s]+)*stop listening(?:[,\s]+(?:now|please))*[.!?,\s]*$/i;

export function isStopListeningCommand(text: string): boolean {
  return STOP_LISTENING.test(text.trim());
}
