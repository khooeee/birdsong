import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    // Lazy grammars and the editor must share CodeMirror facets and Lezer syntax tags.
    dedupe: ["@codemirror/state", "@codemirror/view", "@codemirror/language", "@lezer/common", "@lezer/highlight"],
  },
  // No live reload: renderer HMR off, and no websocket so preload rebuilds can't trigger a full reload.
  server: { hmr: false, ws: false },
});
