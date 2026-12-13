/**
 * Whole-utterance stop commands for direct voice. Anything longer or ambiguous ("stop using the cache")
 * is a normal prompt for the coding agent instead.
 */
const STOP = new RegExp(
  "^(?:please\\s+)?(?:" +
    [
      "stop",
      "stop it",
      "stop now",
      "stop working",
      "cancel",
      "cancel that",
      "cancel it",
      "abort",
      "halt",
      "enough",
      "enough said",
      "never ?mind",
      "that's all",
      "thats all",
      "that's it",
      "thats it",
      "that's enough",
      "we're done",
      "were done",
      "call it off",
      "wrap it up",
      "let's stop",
      "lets stop",
    ].join("|") +
    ")[.!?,\\s]*$",
  "i",
);

export function isStopCommand(text: string): boolean {
  return STOP.test(text.trim());
}
