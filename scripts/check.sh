#!/bin/sh
# Checks the apps this branch touched: a typecheck for desktop, with a run of
# birdsong-server in a throwaway folder, a Simulator build for iOS, a Kotlin
# compile for Daylight and a PlatformIO build for CoreS3. It never launches an app.
#
#   scripts/check.sh                   apps changed since origin/main, plus uncommitted files
#   scripts/check.sh desktop ios ...   just these (desktop, ios, daylight, cores3 or all)
#
# It also prepares a fresh worktree: npm ci, the generated Xcode project and
# Daylight's gitignored local.properties.
set -u
cd "$(git rev-parse --show-toplevel)" || exit 1
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
logs=$(mktemp -d "${TMPDIR:-/tmp}/birdsong-check.XXXXXX")
failed=0

changedFiles() {
  base=$(git merge-base HEAD origin/main 2>/dev/null || echo HEAD)
  { git diff --name-only "$base"; git ls-files --others --exclude-standard; } | sort -u
}

touched() {
  changedFiles | grep -Eq "$1"
}

# Runs one step quietly. On failure, prints the error lines and keeps the full log.
step() {
  name=$1
  shift
  log="$logs/$(echo "$name" | tr ' ' '-').log"
  started=$(date +%s)
  if "$@" >"$log" 2>&1; then
    echo "ok    $name ($(($(date +%s) - started))s)"
  else
    echo "FAIL  $name, full log: $log"
    grep -E "error|Error|ERROR|e: " "$log" | head -30 | grep . || tail -20 "$log"
    failed=1
  fi
}

installNodeModules() {
  [ -f node_modules/.package-lock.json ] && [ ! package-lock.json -nt node_modules/.package-lock.json ] && return 0
  npm ci --ignore-scripts --no-audit --no-fund --loglevel=error
}

checkDesktop() {
  installNodeModules && npm run -s typecheck
}

buildIos() {
  if [ ! -d ios/Birdsong.xcodeproj ] || [ ios/project.yml -nt ios/Birdsong.xcodeproj ]; then
    xcodegen generate --quiet --spec ios/project.yml || return 1
  fi
  xcodebuild -project ios/Birdsong.xcodeproj -scheme Birdsong -configuration Debug \
    -destination 'generic/platform=iOS Simulator' -derivedDataPath ios/build/DerivedData \
    CODE_SIGNING_ALLOWED=NO -quiet build
}

# A fresh worktree lacks local.properties, which tells Gradle where the Android SDK is.
findAndroidSdk() {
  props=daylight-dc-1/local.properties
  [ -f "$props" ] && return 0
  main=$(git worktree list --porcelain | sed -n '1s/^worktree //p')
  if [ -f "$main/$props" ]; then
    cp "$main/$props" "$props"
  elif [ -d "${ANDROID_HOME:-$HOME/Library/Android/sdk}" ]; then
    echo "sdk.dir=${ANDROID_HOME:-$HOME/Library/Android/sdk}" >"$props"
  else
    echo "No Android SDK: set ANDROID_HOME or open daylight-dc-1 in Android Studio once" >&2
    return 1
  fi
}

compileDaylight() {
  findAndroidSdk && (cd daylight-dc-1 && ./gradlew -q :app:compileDebugKotlin)
}

buildCores3() {
  command -v pio >/dev/null 2>&1 || { echo "PlatformIO is not installed: run brew install platformio" >&2; return 1; }
  (cd cores3 && pio run)
}

desktop=no ios=no daylight=no cores3=no
if [ $# -eq 0 ]; then
  touched '^(src/|assets/server/|package(-lock)?\.json|tsconfig\.json|vite\..*|forge\.config\.ts|index\.html)' && desktop=yes
  touched '^ios/' && ios=yes
  touched '^daylight-dc-1/' && daylight=yes
  touched '^cores3/' && cores3=yes
fi
for app in "$@"; do
  case $app in
    desktop) desktop=yes ;;
    ios) ios=yes ;;
    daylight) daylight=yes ;;
    cores3) cores3=yes ;;
    all) desktop=yes ios=yes daylight=yes cores3=yes ;;
    *) echo "Unknown app: $app (use desktop, ios, daylight, cores3 or all)" >&2; exit 2 ;;
  esac
done

if [ $desktop$ios$daylight$cores3 = nononono ]; then
  echo "No app code changed, so there is nothing to check."
  exit 0
fi
[ $desktop = yes ] && step "desktop typecheck" checkDesktop && step "server build" npm run -s server:build && step "server check" node scripts/check-server.mjs
[ $ios = yes ] && step "iOS Simulator build" buildIos
[ $daylight = yes ] && step "Daylight Kotlin compile" compileDaylight
[ $cores3 = yes ] && step "CoreS3 PlatformIO build" buildCores3
[ $failed = 0 ] && rm -rf "$logs"
exit $failed
