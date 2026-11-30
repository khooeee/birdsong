import { indentWithTab } from "@codemirror/commands";
import { syntaxHighlighting } from "@codemirror/language";
import { EditorState, Prec, type Extension } from "@codemirror/state";
import { EditorView, keymap } from "@codemirror/view";
import { basicSetup } from "codemirror";
import { editorHighlightStyle } from "./editorHighlightStyle";
import { editorLanguage } from "./editorLanguage";
import { editorTheme } from "./editorTheme";
import { editorWordWrap } from "./editorWordWrap";
import { wordWrapPreference } from "./wordWrapPreference";

/** Everything one file's editor state carries, including the workspace-owned Find shortcuts. */
export function editorExtensions(language: Extension, crlf: boolean): Extension[] {
  return [
    basicSetup,
    keymap.of([indentWithTab]),
    // Birdsong dispatches Find/Next/Previous above the editor. Suppress the built-in aliases
    // in both scopes so a cleared or reassigned binding cannot still run the old command.
    Prec.highest(keymap.of(["Mod-f", "Mod-g", "Shift-Mod-g", "F3", "Shift-F3"].map((key) => ({
      key, run: () => true, scope: "editor search-panel",
    })))),
    editorLanguage.of(language),
    editorTheme,
    editorWordWrap.of(wordWrapPreference.getSnapshot() ? EditorView.lineWrapping : []),
    syntaxHighlighting(editorHighlightStyle),
    // Saves join lines with this, so Windows line endings survive an edit.
    crlf ? EditorState.lineSeparator.of("\r\n") : [],
  ];
}
