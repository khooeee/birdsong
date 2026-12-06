const DATED_BUILD = /^\d{4}\.\d{2}\.\d{2}-[0-9a-f]+$/;
const VERSION = /^(\d+(?:\.\d+)+)(?:-([\w.-]+))?$/;
const PACKAGE_REVISION = /^R\d+(?:\.\d+)*$/;

function compareNumericParts(left: string, right: string): number {
  const a = left.split(".").map(Number);
  const b = right.split(".").map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

/** Negative when installed is older, undefined when the versions cannot be ordered. */
export function compareVersions(installed: string, latest: string): number | undefined {
  const [, left, leftSuffix] = VERSION.exec(installed) ?? [];
  const [, right, rightSuffix] = VERSION.exec(latest) ?? [];
  if (left === undefined || right === undefined) return undefined;
  const release = compareNumericParts(left, right);
  if (release !== 0 || leftSuffix === rightSuffix) return release;

  // A Cursor build hash doesn't tell us which build from the same date came first.
  if (DATED_BUILD.test(installed) || DATED_BUILD.test(latest)) return undefined;
  if (PACKAGE_REVISION.test(leftSuffix ?? "") || PACKAGE_REVISION.test(rightSuffix ?? "")) {
    if (!leftSuffix || !rightSuffix) return undefined;
    if (!PACKAGE_REVISION.test(leftSuffix) || !PACKAGE_REVISION.test(rightSuffix)) return undefined;
    return compareNumericParts(leftSuffix.slice(1), rightSuffix.slice(1));
  }

  if (!leftSuffix || !rightSuffix) return leftSuffix ? -1 : 1;
  const a = leftSuffix.split(".");
  const b = rightSuffix.split(".");
  for (const [i, x] of a.entries()) {
    const y = b[i];
    if (y === undefined) return 1;
    if (x === y) continue;
    const xNumeric = /^\d+$/.test(x);
    const yNumeric = /^\d+$/.test(y);
    if (xNumeric && yNumeric) return Number(x) - Number(y);
    if (xNumeric !== yNumeric) return xNumeric ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return a.length - b.length;
}
