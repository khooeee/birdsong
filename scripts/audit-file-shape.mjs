#!/usr/bin/env node
/**
 * Report source files that break the AGENTS.md file-shape guidelines:
 * files over 300 lines, and files with more than one export.
 *
 * "Export" means a top-level value `export` in TypeScript/JavaScript (types that
 * travel with the main export are fine), and a top-level declaration that is not
 * private in Swift and Kotlin. Prints candidates only.
 *
 * Usage: node scripts/audit-file-shape.mjs
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const MAX_LINES = 300;
const ROOTS = ["src", "scripts", "assets", "ios/Birdsong", "daylight-dc-1/app/src"];

const EXPORT_PATTERNS = {
  js: /^export\s+(?!(?:type|interface|declare)\s)/,
  swift: /^(?:@\w+(?:\([^)]*\))?\s+)*(?:(?:public|internal|open|final)\s+)*(?:class|struct|enum|protocol|actor|func|typealias|let|var)\s/,
  kotlin:
    /^(?:@\w+(?:\([^)]*\))?\s+)*(?:(?:public|internal|data|sealed|enum|abstract|open|inline|value|const|annotation)\s+)*(?:class|object|interface|fun|val|var|typealias)\s/,
};

function languageOf(file) {
  if (/\.(ts|tsx|mjs|js)$/.test(file)) return "js";
  if (file.endsWith(".swift")) return "swift";
  if (file.endsWith(".kt")) return "kotlin";
  return null;
}

function sourceFiles() {
  const out = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...ROOTS], {
    encoding: "utf8",
  });
  return out.split("\0").filter((file) => languageOf(file) && !file.endsWith(".d.ts") && existsSync(file));
}

function printSection(title, rows) {
  console.log(`${title} (${rows.length})`);
  rows.sort((a, b) => b.count - a.count);
  for (const { count, file } of rows) console.log(`  ${String(count).padStart(4)} ${file}`);
}

const longFiles = [];
const multiExportFiles = [];

for (const file of sourceFiles()) {
  const lines = readFileSync(file, "utf8").split("\n");
  if (lines.at(-1) === "") lines.pop();
  if (lines.length > MAX_LINES) longFiles.push({ count: lines.length, file });

  const pattern = EXPORT_PATTERNS[languageOf(file)];
  const exports = lines.filter((line) => pattern.test(line)).length;
  if (exports > 1) multiExportFiles.push({ count: exports, file });
}

printSection(`Files over ${MAX_LINES} lines`, longFiles);
printSection("Files with more than one export", multiExportFiles);
