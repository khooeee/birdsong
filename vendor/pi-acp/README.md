# Bundled Pi ACP steering patch

Birdsong bundles `pi-acp` 0.0.35 with native steering from [upstream PR #176](https://github.com/svkozak/pi-acp/pull/176) (commit `9a73250788abc7e36a7dde01dc7b7aa913ba8ab1`). The patch also preserves Pi's error detail, routes adapter slash commands through the normal prompt path, and clears queued Pi steers on Stop. Unmodified `pi-acp` 0.0.35 omits the ACP steering request, and Pi can accept a native steer after its run has ended and leave it queued.

To rebuild, extract the [v0.0.35 source archive](https://github.com/svkozak/pi-acp/archive/refs/tags/v0.0.35.tar.gz) into a temporary directory. From the extracted source root, apply [steering.patch](steering.patch) and then [PiSteeringWorkaround.patch](PiSteeringWorkaround.patch) with `git apply`. Build and pack the adapter:

```sh
npm ci --ignore-scripts
npm run build
npm pack --ignore-scripts
```

Copy the resulting tarball into this directory. If it changed, refresh Birdsong's lockfile with `npm install --package-lock-only --ignore-scripts`. Once a released adapter provides the steering contract, update Birdsong's `pi-acp` dependency and remove this directory after checking late sends and Stop.
