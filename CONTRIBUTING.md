# Contributing

## Checks

Run `npm run check` to check the apps your branch changed: a typecheck and a run of `birdsong-server` for desktop, a Simulator build for iOS and a Kotlin compile for Daylight. Pass `desktop`, `ios`, `daylight` or `all` to choose. `npm run typecheck` checks desktop types and unused locals and parameters on their own.

`scripts/shot-ios.sh` builds the iOS app, launches it in the Simulator and saves one screenshot once the screen settles. Arguments after the options go to the app as launch arguments.

## Releasing

```bash
npm run release              # 0.0.34 → 0.0.35
npm run release -- minor     # or major
npm run release -- --dry-run # build both files, publish nothing
```

This releases what is on GitHub's `main` from your Mac. It bumps the version, builds and signs the Apple Silicon `.dmg` and has Apple notarize it, and builds the x64 Ubuntu `.deb` on another computer over SSH. Then it pushes the version commit and tag and creates the GitHub Release with both files. Nothing is public until both are ready. The files and build logs stay in `out/release/`. `birdsong-server` isn't in a release: people run that from a clone.

Set these up once:

- A **Developer ID Application** certificate in your keychain.
- Your Apple login, with an app-specific password from [account.apple.com](https://account.apple.com): `xcrun notarytool store-credentials notarytool --apple-id <Apple ID> --team-id <team>`. Set `BIRDSONG_NOTARY_PROFILE` if you saved it under another name.
- The Ubuntu computer: `git config birdsong.ubuntuHost <host>`. It needs SSH without a password, Node.js, `dpkg` and `fakeroot`.

As a backup, GitHub can build a version that is already tagged and publish it: `gh workflow run release.yml --ref v0.0.35`. With a branch instead of a tag it only builds.

## Find in History test data

To stress-test **Find in History** (Cmd/Ctrl+Shift+F) without a large real archive, seed fake sessions:

```bash
node scripts/seed-find-history.mjs
node scripts/seed-find-history.mjs --sessions 80 --messages 300
```

Defaults are 5000 sessions × 200 messages. Files are written to:

```text
~/Library/Application Support/Birdsong/sessions/
```

Each seeded transcript includes the marker `seed-find-token` on some messages. Open Find in History and search for that string. The first search after seeding indexes the new sessions. Use **Show results now** meanwhile to search the ones indexed so far.
