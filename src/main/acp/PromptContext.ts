/** What one prompt takes along to the agent besides the user's message. */
export type PromptContext = {
  /** App context, sent as its own block. */
  text: string;
  /** The user's first message, kept back by Create as Todo: it goes ahead of the prompt as part of it. */
  todo?: string;
  /** Told whether the agent accepted the prompt. */
  settle?: (delivered: boolean) => void;
};
