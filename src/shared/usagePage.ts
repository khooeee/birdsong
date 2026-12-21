/** Where an agent shows its own usage. */
export interface UsagePage {
  url: string;
  /** Link text. Defaults to the URL without its scheme. */
  label?: string;
  /** How to reach the numbers once the page is open. */
  hint?: string;
}
