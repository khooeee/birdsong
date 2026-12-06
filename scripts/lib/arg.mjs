/** Read the value following a named command-line flag. */
export function arg(name, fallback) {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx < 0) return fallback;
  const value = process.argv[idx + 1];
  return value == null ? fallback : value;
}
