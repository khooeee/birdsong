#!/bin/sh
# Build and flash the CoreS3 Talk live firmware over USB-C.
set -eu
cd "$(dirname "$0")"
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"

if ! command -v pio >/dev/null 2>&1; then
  echo "PlatformIO is not installed. Run: brew install platformio" >&2
  exit 1
fi

pio run -t upload "$@"
