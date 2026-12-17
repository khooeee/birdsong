import { defineConfig } from "vite";
import { noBuildWatch } from "./scripts/no-build-watch.mjs";

/** Keep adapters on disk for `node <bin>` spawns — do not bundle them into main. */
const agentAdapters = [
  "@agentclientprotocol/claude-agent-acp",
  "@agentclientprotocol/codex-acp",
  "pi-acp",
];

export default defineConfig({
  plugins: [noBuildWatch()],
  build: {
    rollupOptions: {
      external: ["electron", "@anthropic-ai/claude-agent-sdk", ...agentAdapters],
    },
  },
});
