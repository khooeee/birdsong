/**
 * The card's answers while the user fills it in, by form key: the picked value or values of a choice ("true" or
 * "false" for a yes/no), and typed text for text, number and Other fields.
 */
export type QuestionDraft = Record<string, string | string[] | undefined>;
