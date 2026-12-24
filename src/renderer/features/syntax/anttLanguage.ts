import { LanguageDescription, LanguageSupport, StreamLanguage } from "@codemirror/language";
import { anttToken, type AnttState } from "./anttToken";

/** AnTT, the proof language Rattle's contracts are written in. New lines keep the indentation its layout goes by. */
export const anttLanguage = LanguageDescription.of({
  name: "AnTT",
  extensions: ["antt"],
  support: new LanguageSupport(StreamLanguage.define<AnttState>({
    name: "antt",
    startState: () => ({ anttCommentDepth: 0 }),
    token: anttToken,
    languageData: {
      commentTokens: { line: "--", block: { open: "{-", close: "-}" } },
      closeBrackets: { brackets: ["(", "[", "{", '"'] },
    },
  })),
});
