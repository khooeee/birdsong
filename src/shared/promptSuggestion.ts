/** The agent's predicted next prompt; each prediction gets a fresh id so clients fill a composer once per prediction. */
export interface PromptSuggestion {
  id: string;
  text: string;
}
