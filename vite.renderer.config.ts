import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // No live reload, and no file watching: restart `npm start` to pick up code changes.
  server: { hmr: false, ws: false, watch: null },
});
