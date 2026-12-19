import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Keep real function names in the shipped bundle so traces name the code that ran, not `a.b`.
  build: { rollupOptions: { output: { keepNames: true } } },
  // No live reload, and no file watching: restart `npm start` to pick up code changes.
  // `npm start` loads the bundled renderer, not this server.
  server: { hmr: false, ws: false, watch: null },
});
