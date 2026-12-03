#!/bin/sh
# Regenerates ios/Birdsong.xcodeproj when ios/project.yml differs between two commits.
# The git hooks in scripts/git-hooks call this after a merge, pull, rebase or branch switch.
# Added, renamed or deleted Swift files need no regeneration: the project syncs its source folder.
old=$1
new=$2

cd "$(git rev-parse --show-toplevel)" || exit 0
# Only a checkout that has already generated the project builds iOS.
[ -d ios/Birdsong.xcodeproj ] || exit 0
git diff --quiet "$old" "$new" -- ios/project.yml 2>/dev/null && exit 0

# Git GUIs and agents may run hooks without Homebrew on PATH.
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"
if ! command -v xcodegen >/dev/null; then
  echo "ios/project.yml changed: brew install xcodegen, then npm run ios" >&2
  exit 0
fi
echo "ios/project.yml changed: regenerating ios/Birdsong.xcodeproj"
xcodegen generate --quiet --spec ios/project.yml || echo "xcodegen failed: run npm run ios" >&2
exit 0
