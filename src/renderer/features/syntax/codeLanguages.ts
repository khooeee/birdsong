import { languages } from "@codemirror/language-data";
import { anttLanguage } from "./anttLanguage";
import { rattleLanguage } from "./rattleLanguage";

/** Every language that gets syntax colors in the file editor, diffs and Markdown previews. */
export const codeLanguages = [...languages, rattleLanguage, anttLanguage];
