# Contributing

## Checks

Run `npm run check` to check the apps your branch changed: a typecheck and a run of `birdsong-server` for desktop, a Simulator build for iOS and a Kotlin compile for Daylight. Pass `desktop`, `ios`, `daylight` or `all` to choose. `npm run typecheck` checks desktop types and unused locals and parameters on their own.

`scripts/shot-ios.sh` builds the iOS app, launches it in the Simulator and saves one screenshot once the screen settles. Arguments after the options go to the app as launch arguments.

## Releasing

Pushing a `v*` tag runs `.github/workflows/release.yml`, which builds an Apple Silicon DMG, an x64 Ubuntu `.deb` and `birdsong-server.tgz` for both systems, then publishes them to a GitHub Release. `npm run server:make` builds the last one locally, in `out/make/server/`.

```bash
# Keep package.json version in sync with the tag when you can
npm version patch   # or minor / major — creates commit + tag
git push origin main --follow-tags
```

Or tag manually after updating `version` in `package.json`:

```bash
git tag v1.0.1
git push origin v1.0.1
```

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
