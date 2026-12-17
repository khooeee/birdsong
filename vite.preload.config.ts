import { defineConfig } from 'vite';
import { noBuildWatch } from './scripts/no-build-watch.mjs';

// https://vitejs.dev/config
export default defineConfig({
  plugins: [noBuildWatch()],
});
