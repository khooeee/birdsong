/**
 * Paths a recursive `fs.watch` must skip, passed as its `ignore` option.
 *
 * Electron patches `fs.statSync` and `fs.lstatSync` to look inside `.asar`
 * archives. With `throwIfNoEntry: false` they return `null` for a missing or
 * half-written archive, where Node returns `undefined`. Node's recursive
 * watcher on Linux only checks for `undefined`, so creating, changing or
 * deleting an `.asar` file in a watched folder throws an uncaught TypeError
 * from inside Node. Electron matches the extension in any case.
 */
export const asarWatchCrashWorkaround = /\.asar$/i;
