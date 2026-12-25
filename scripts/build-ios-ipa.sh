#!/bin/bash
# Build a signed Birdsong IPA or upload a build to App Store Connect.
# Prereqs (once in Xcode): Xcode-managed provisioning profile for
# com.khooeee.birdsong, and ios/Config/Local.xcconfig with DEVELOPMENT_TEAM.
# Usage: scripts/build-ios-ipa.sh [--method METHOD | --testflight BUILD [--upload]] [--archive-path PATH] [--export-dir DIR]
#   --method development      (default) the phone needs Developer Mode
#   --method release-testing  shareable: installs on any registered phone without Developer Mode
#   --testflight BUILD        App Store Connect export with the same build number for both targets
#   --upload                  upload the TestFlight build instead of exporting a local IPA
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
METHOD=""
BUILD=""
DESTINATION=export
ARCHIVE_PATH="$ROOT/ios/build/Birdsong.xcarchive"
EXPORT_DIR=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --method) METHOD="$2"; shift 2 ;;
    --upload) DESTINATION=upload; shift ;;
    --testflight)
      if [[ ! ${2:-} =~ ^[1-9][0-9]*$ ]]; then
        echo "Pass a positive build number after --testflight." >&2; exit 1
      fi
      BUILD="$2"; shift 2 ;;
    --archive-path) ARCHIVE_PATH="$2"; shift 2 ;;
    --export-dir) EXPORT_DIR="$2"; shift 2 ;;
    *) echo "Unknown arg: $1" >&2; exit 1 ;;
  esac
done

if [[ -n "$BUILD" ]]; then
  if [[ -n "$METHOD" ]]; then
    echo "Choose --method or --testflight, not both." >&2; exit 1
  fi
  METHOD=app-store-connect
  EXPORT_DIR="${EXPORT_DIR:-$ROOT/ios/build/testflight-$BUILD}"
elif [[ "$DESTINATION" == upload ]]; then
  echo "--upload requires --testflight BUILD." >&2; exit 1
fi
METHOD="${METHOD:-development}"
EXPORT_DIR="${EXPORT_DIR:-$ROOT/ios/build/ipa}"

if [[ "$(uname)" != "Darwin" ]]; then
  echo "iOS builds require macOS with Xcode." >&2; exit 1
fi
command -v xcodegen >/dev/null || { echo "Missing xcodegen: brew install xcodegen" >&2; exit 1; }
command -v xcodebuild >/dev/null || { echo "Missing xcodebuild (install Xcode)." >&2; exit 1; }

TEAM_ID="${DEVELOPMENT_TEAM:-}"
if [[ -z "$TEAM_ID" && -f "$ROOT/ios/Config/Local.xcconfig" ]]; then
  TEAM_ID="$(grep -E '^\s*DEVELOPMENT_TEAM\s*=' "$ROOT/ios/Config/Local.xcconfig" | sed 's/.*=\s*//' | tr -d '[:space:]' || true)"
fi
if [[ -z "$TEAM_ID" ]]; then
  echo "Missing DEVELOPMENT_TEAM. Put 'DEVELOPMENT_TEAM = <team id>' in ios/Config/Local.xcconfig" >&2
  exit 1
fi

# Regenerate the gitignored .xcodeproj from ios/project.yml.
(cd "$ROOT" && npm run ios --silent)

# Archive for a real device (generic/platform=iOS, Release).
xcodebuild archive \
  -project "$ROOT/ios/Birdsong.xcodeproj" \
  -scheme Birdsong \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE_PATH" \
  -allowProvisioningUpdates \
  CODE_SIGN_STYLE=Automatic \
  DEVELOPMENT_TEAM="$TEAM_ID" \
  ${BUILD:+"CURRENT_PROJECT_VERSION=$BUILD"}

# Keep the supplied build number when uploading. Local IPA exports stay local.
EXPORT_PLIST="$(mktemp -t BirdsongExportOptions)"
trap 'rm -f "$EXPORT_PLIST"' EXIT
cat >"$EXPORT_PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key>
  <string>${METHOD}</string>
  <key>destination</key>
  <string>${DESTINATION}</string>
  <key>manageAppVersionAndBuildNumber</key>
  <false/>
  <key>testFlightInternalTestingOnly</key>
  <false/>
  <key>teamID</key>
  <string>${TEAM_ID}</string>
  <key>signingStyle</key>
  <string>automatic</string>
</dict>
</plist>
EOF

mkdir -p "$EXPORT_DIR"
xcodebuild -exportArchive \
  -archivePath "$ARCHIVE_PATH" \
  -exportPath "$EXPORT_DIR" \
  -exportOptionsPlist "$EXPORT_PLIST" \
  -allowProvisioningUpdates

if [[ "$DESTINATION" == upload ]]; then
  echo "Uploaded build $BUILD. Check processing in App Store Connect → TestFlight."
else
  echo "IPA: $(echo "$EXPORT_DIR"/*.ipa)"
fi
