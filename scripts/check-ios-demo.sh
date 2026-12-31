#!/bin/bash
# Compile the production client and demo on macOS. No UI, pairing or network required.
set -eu
cd "$(dirname "$0")/../ios/Birdsong"
mkdir -p ../build
xcrun swiftc -swift-version 6 -module-cache-path ../build/DemoModuleCache \
  Demo/*.swift Models/*.swift Sessions/GitHub{Issue,PullRequest}.swift Transcript/ComposerDraftSync.swift \
  Network/{BirdsongClient,HTTPConnection,PinnedCertificate,RemoteEvent,ServerConfig,ServerError,ServerSentEventParser,WrongMacError}.swift \
  Network/BirdsongClient+{Bookmarks,Diagrams,Diff,Drafts,Files,NewSessionConfig}.swift \
  ../../scripts/check-ios-demo.swift -o ../build/check-ios-demo
../build/check-ios-demo
