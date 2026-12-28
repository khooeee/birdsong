#!/usr/bin/env node
/**
 * The `birdsong-server` command: Birdsong without a window. It starts the bundle that `npm run server:build` makes, so
 * an old Node gets a clear message instead of a syntax error.
 */
import { createRequire } from "node:module";

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.error(`birdsong-server: needs Node.js 22.13 or later, and this is ${process.versions.node}.`);
  process.exit(1);
}
createRequire(import.meta.url)("../../dist/server/server.cjs");
