import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerDeb } from '@electron-forge/maker-deb';
import { MakerDMG } from '@electron-forge/maker-dmg';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';
import { join } from 'node:path';
import { adHocSignApp } from './scripts/ad-hoc-sign-app.mjs';
import { startAsOwnApp } from './scripts/start-as-own-app.mjs';

/**
 * Runtime packages Vite leaves external (ACP adapters spawned via `node <bin>`).
 * Forge's Vite plugin ignores all of `node_modules` by default, so these must be
 * allowlisted or adapter spawns fail in the packaged app.
 */
const runtimeNodeModules = [
  '@agentclientprotocol',
  '@anthropic-ai',
  '@openai',
  'pi-acp',
  'diff',
  'zod',
  'open',
  'vscode-jsonrpc',
  'cross-spawn',
  'isexe',
  'path-key',
  'shebang-command',
  'shebang-regex',
  'which',
  'default-browser',
  'default-browser-id',
  'bundle-name',
  'run-applescript',
  'is-docker',
  'is-wsl',
  'is-inside-container',
  'define-lazy-prop',
  'wsl-utils',
];

// Use the user's installed CLIs. npm can also nest these binaries under an adapter's pinned SDK.
const cliPackagePrefixes = [
  '/node_modules/@anthropic-ai/claude-agent-sdk-',
  '/node_modules/@openai/codex-',
];

function keepPackagedPath(file: string): boolean {
  if (!file || file === '/package.json') return true;
  if (cliPackagePrefixes.some((prefix) => file.includes(prefix))) return false;
  if (file.startsWith('/.vite')) return true;
  if (file === '/node_modules') return true;
  return runtimeNodeModules.some((name) => {
    const base = `/node_modules/${name}`;
    return file === base || file.startsWith(`${base}/`);
  });
}

const signingIdentity = process.env.BIRDSONG_SIGNING_IDENTITY;

const config: ForgeConfig = {
  packagerConfig: {
    asar: {
      // System `node` cannot read asar; adapters are spawned as child processes.
      unpack: `**/node_modules/{${runtimeNodeModules.join(',')}}/**`,
    },
    // Override Vite plugin's ".vite only" ignore so externalized deps ship too.
    ignore: (file) => !keepPackagedPath(file),
    name: "Birdsong",
    icon: "./assets/icon",
    // `pi-mcp` runs outside the asar: pi-acp spawns its wrapper and Pi loads its extension.
    // `cli` is the `birdsong` command, which Settings links onto the user's `PATH`.
    extraResource: ["./assets/icon.png", "./assets/pi-mcp", "./assets/cli"],
    extendInfo: {
      NSMicrophoneUsageDescription: "Speak to the agent in your Birdsong session.",
      NSBluetoothAlwaysUsageDescription: "Talk to your sessions through your CoreS3.",
      // Lists Birdsong under Finder's Open With for any file, and accepts drops on the Dock icon.
      // `Alternate` never makes Birdsong a file's default app.
      CFBundleDocumentTypes: [{
        CFBundleTypeName: "File",
        CFBundleTypeRole: "Editor",
        LSHandlerRank: "Alternate",
        LSItemContentTypes: ["public.data"],
      }],
    },
    // Electron signs after applying fuses and enables the hardened runtime and audio input by default.
    osxSign: signingIdentity ? {
      identity: signingIdentity,
      keychain: process.env.BIRDSONG_SIGNING_KEYCHAIN,
      continueOnError: false,
    } : undefined,
  },
  rebuildConfig: {},
  hooks: {
    postPackage: async (_config, { platform, outputPaths }) => {
      if (platform !== 'darwin' || signingIdentity) return;
      // No custom Finder icon here: its `Icon\r` file and FinderInfo xattr can't be
      // code-signed, and an unsigned bundle opens as "damaged" once downloaded.
      for (const outputPath of outputPaths) {
        adHocSignApp(join(outputPath, 'Birdsong.app'));
      }
    },
  },
  makers: [
    new MakerDMG({
      icon: './assets/icon.icns',
    }, ['darwin']),
    new MakerDeb({
      options: {
        // Matches `packagerConfig.name`; the maker defaults to the lowercase package name.
        bin: 'Birdsong',
        icon: './assets/icon.png',
      },
    }, ['linux']),
  ],
  plugins: [
    new VitePlugin({
      // `build` can specify multiple entry builds, which can be Main process, Preload scripts, Worker process, etc.
      // If you are familiar with Vite configuration, it will look really familiar.
      build: [
        {
          // `entry` is just an alias for `build.lib.entry` in the corresponding file of `config`.
          entry: 'src/main.ts',
          config: 'vite.main.config.ts',
          target: 'main',
        },
        {
          entry: 'src/main/find/searchIndex/searchIndexWorker.ts',
          config: 'vite.worker.config.ts',
          target: 'main',
        },
        {
          entry: 'src/main/history/historyWorker.ts',
          config: 'vite.worker.config.ts',
          target: 'main',
        },
        {
          entry: 'src/preload.ts',
          config: 'vite.preload.config.ts',
          target: 'preload',
        },
      ],
      renderer: [
        {
          name: 'main_window',
          config: 'vite.renderer.config.ts',
        },
      ],
    }),
    startAsOwnApp,
    // Fuses are used to enable/disable various Electron functionality
    // at package time, before code signing the application
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};

export default config;
