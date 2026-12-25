// Runs a program that asks macOS for its own permissions, as if it was opened from Finder:
//   start-as-own-app <program> [arguments]
//
// macOS holds the app that starts a program responsible for it, all the way down. For Birdsong under
// `npm start` that is the terminal, and a terminal that doesn't declare Bluetooth use gets Birdsong killed
// for using it. The program takes over this process, so signals, output and the exit code work as usual.
#include <spawn.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

extern char **environ;
// Not in Apple's headers. Chromium and LLDB start programs with it too.
int responsibility_spawnattrs_setdisclaim(posix_spawnattr_t *attributes, int disclaim);

int main(int argc, char **argv) {
  if (argc < 2) return 64;
  // Names the app that started us, which no longer matters. See src/main/lifecycle/hasOwnPermissions.ts.
  unsetenv("__CFBundleIdentifier");
  posix_spawnattr_t attributes;
  posix_spawnattr_init(&attributes);
  posix_spawnattr_setflags(&attributes, POSIX_SPAWN_SETEXEC);
  int error = responsibility_spawnattrs_setdisclaim(&attributes, 1);
  if (!error) error = posix_spawn(NULL, argv[1], NULL, &attributes, argv + 1, environ);
  // Only reached when that failed.
  fprintf(stderr, "Couldn't start %s: %s\n", argv[1], strerror(error));
  return 127;
}
