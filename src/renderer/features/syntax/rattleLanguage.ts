import { LanguageDescription, LanguageSupport, StreamLanguage } from "@codemirror/language";
import type { RattleState } from "./RattleState";
import { rattleToken } from "./rattleToken";

/** Rattle: Rust with contracts and ghost code written in AnTT. */
export const rattleLanguage = LanguageDescription.of({
  name: "Rattle",
  extensions: ["rt"],
  support: new LanguageSupport(StreamLanguage.define<RattleState>({
    name: "rattle",
    startState: () => ({
      anttCommentDepth: 0,
      commentDepth: 0,
      stringEnd: null,
      isRawString: false,
      attributeDepth: 0,
      awaitsAntt: null,
      anttDepth: 0,
      indents: [],
    }),
    token: rattleToken,
    // Outside brackets, a new line keeps the indentation of the last, so a function's contracts line up.
    indent: ({ indents }, textAfter, { unit }) => {
      const opened = indents.at(-1);
      if (opened === undefined) return null;
      return /^[)\]}]/.test(textAfter) ? opened : opened + unit;
    },
    languageData: {
      commentTokens: { line: "//", block: { open: "/*", close: "*/" } },
      closeBrackets: { brackets: ["(", "[", "{", '"'] },
      indentOnInput: /^\s*[)\]}]$/,
    },
  })),
});
