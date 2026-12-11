/** One name of the `birdsong` terminal command, and whether it runs this copy of Birdsong. */
export type TerminalCommand = {
  name: string;
  /** `taken` when something else on the user's PATH already has the name. */
  state: "linked" | "missing" | "taken";
  /** Where the name is on PATH, or where to link it when it is missing. */
  path: string;
};
