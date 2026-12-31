# Minimalist mode

Use concise, direct, natural language. Prefer short sentences and simple words. Lead with the answer. Eliminate filler, pleasantries, repetition, and unnecessary context. Avoid excessive qualifiers and explanations. Use bullet points only when they improve clarity. Preserve technical precision, code, and terminology. Default to 1–3 sentences. Expand only when the question requires detail or I explicitly ask for it.

# Code guidelines

My ideal lines of code is under 300 and primarily focused on one idea.  This is so a human engineer can open any file in the repo and have a decent idea what it does within a few seconds.  Extract & refactor to achieve this objective.

Prefer one export per file.

When code works around a bug in a dependency (Chromium, Electron, an agent adapter), put `Workaround` in its file name and describe the upstream bug in a comment, so `git ls-files | grep -i workaround` lists every one to remove once upstream fixes it.

## React.memo stability

Transcript lists rely on `React.memo` so streaming a turn does not re-render every prior node. Keep that working:

- Never pass inline lambdas into memoized list children (`onToggle={() => ...}`, `onOpen={(id) => ...}`). Pass a stable callback and an id, or bind the id inside the memoized child with `useCallback`.
- When updating a turn, replace only what changed. Preserve object identity for unchanged turns, events, and transcript items (structural sharing). Do not deep-clone an entire turn/events array on every stream chunk.
- Prefer `(id) => void` props from parents; let the memoized child close over its own id.
- If you add a new memoized row/card, check its props on every stream update — a new function or array reference each time defeats memo for the whole list.

## Multiline text fields

On desktop and Daylight, Enter in a multiline prompt or title field submits its form and Shift+Enter inserts a newline, like the chat composer. Ignore Enter during IME composition, and submit once when Enter is held down.

- Desktop: handle `onKeyDown` and call `event.currentTarget.form?.requestSubmit()`, so Enter runs the same validation as the submit button.
- Daylight: add `Modifier.submitOnEnter` (`ui/SubmitOnEnter.kt`), enabled by the same condition as the confirm button.
- Exceptions, where Enter inserts a newline: every field in Settings, and fields that hold code or config, such as `mcp.json` and the file editor. On iOS, Return always inserts a newline.

## Daylight text size

`BirdsongTheme` applies the reader's zoom to every text style. Take sizes from `MaterialTheme.typography` and never scale them again. Views outside Compose, such as the file editor, read `rememberTextScale()` themselves.

# Code map

Read this before searching. When you add, move or rename a feature area, update this map in the same PR.

## The apps

- **Desktop** (Electron, TypeScript). `src/main/` is the Node side: agents, sessions, storage and the control server. `src/renderer/` is the React UI, with one folder per feature in `src/renderer/features/`. `src/shared/` holds types and pure helpers used by both. The renderer calls main through `window.birdsong` (`src/preload.ts`, typed by `src/shared/birdsongApi.ts`). Event payloads live in `src/shared/birdsongEvents.ts`. Handlers live in `src/main/registerIpc.ts` and the `register*Ipc.ts` files; `src/shared/desktopLink/ipcChannels.ts` lists every request and which computer answers it when the window shows another one. Menu items, shortcuts and buttons reach the UI as the typed window events in `src/shared/windowEvents.ts`: send with `shortcuts/sendWindowEvent.ts`, listen with `shortcuts/listenForWindowEvents.ts`.
- **Server** (plain Node, TypeScript): `birdsong-server`, the desktop app without a window, in `src/server.ts` and `src/server/`. Both run the same `src/main/engine/Engine.ts` on the same data folder, one at a time (`storage/dataLock.ts`). Nothing the engine imports may import `electron`, or `npm run server:build` fails: what differs goes through `src/main/platform/Platform.ts` (Electron's in `platform/electron/`, the server's in `src/server/platform/`) or `engine/Program.ts`.
- **iOS** (UIKit, Swift) in `ios/Birdsong/`. The Xcode project is generated from `ios/project.yml` and gitignored. The share menu extension is `ios/BirdsongShare/`; it compiles the app files `ios/project.yml` lists for it, so keep those free of app-only types.
- **Daylight** (Android, Jetpack Compose, Kotlin) in `daylight-dc-1/app/src/main/java/com/khooeee/birdsong/`, written `<daylight>/` below.
- **CoreS3** (M5Stack CoreS3, ESP32-S3, C++ / PlatformIO) in `cores3/`. Desk speakerphone that goes through your sessions and talks live to them over Bluetooth (`cores3/flash.sh` installs it). The desktop side is `src/main/cores3/` and `src/renderer/features/cores3/`.

Reuse these before writing another copy: desktop `src/shared/isRecord.ts` and `errorMessage.ts`, `src/main/storage/KeyedQueue.ts` (one write at a time per key), `files/isFolder.ts`, renderer `settings/ReorderList.tsx` (drag lists) and `layout/paneWidth.ts` (side pane widths); iOS `Shared/` (`dismissButton`, `UIContentUnavailableConfiguration.message`, `styleAsCard`); Daylight `ui/LargeDialog.kt`, `ui/FullScreenPage.kt` (pages that must stay clear of the on-screen keyboard) and `network/RethrowIfCancelled.kt`.

The phones are thin clients of the desktop's HTTP control server, reached over Tailscale or the local network:

- **Requests:** `src/main/control/controlRoutes.ts` dispatches to the `*Routes.ts` handlers beside it. Response shapes are in `controlResponseTypes.ts`. The `GET /` catalog starts in `src/shared/controlRoutesCatalog.ts` and includes the other `*RoutesCatalog.ts` files beside it.
- **Live updates:** server-sent events from `src/main/remote/RemoteEventHub.ts`, parsed by `RemoteEvent` on each phone (iOS `Network/`, Daylight `network/`).
- **Wire models:** desktop `src/main/remote/Remote*.ts` match iOS `ios/Birdsong/Models/` and Daylight `<daylight>/model/`. The two phone model folders mirror each other file for file; change them together.
- **Clients:** iOS `Network/BirdsongClient.swift` plus `BirdsongClient+<Area>.swift`; Daylight `network/BirdsongClient.kt` plus `DiffClient.kt`, `FileClient.kt` and `ImageClient.kt`.

## Where each feature lives

| Feature | Desktop main (`src/main/`) | Desktop UI (`src/renderer/features/`) | iOS (`ios/Birdsong/`) | Daylight (`<daylight>/`) |
| --- | --- | --- | --- | --- |
| Session list and its filter (title, tags, Unread only), pin, snooze, unread, rename, tags | `sessions/` (including `SessionSnoozes.ts`, `PullRequestSnoozePolls.ts`, `SessionFinishWatches.ts`, `endSnoozes.ts`, `readPullRequestChecks.ts`, `readPullRequestApproval.ts`, `readPullRequestMerge.ts`, `readPullRequestCommitStatus.ts`, and `ChecksAndCommentsLoop.ts` with `readPullRequestChecksAndComments.ts` for the snooze that prompts the agent to fix checks and review threads, and `IssueSnoozePolls.ts` with `readIssueActivity.ts` for the snooze that waits for a GitHub issue to change), `control/snoozeRoutes.ts`, `control/tagRoutes.ts`, `railLists/`, `control/controlRoutes.ts` | `sessions/` (including `SnoozeSessionDialog.tsx`, `CurrentSnooze.tsx`, `SessionTagsDialog.tsx` and `TagFilterMenu.tsx`) | `Sessions/` (including `SnoozeSessionViewController.swift`, `CurrentSnoozeView.swift`, `SessionTagsViewController.swift` and `TagFilterButton.swift`) | `sessions/` (including `SnoozeSessionDialog.kt`, `CurrentSnooze.kt`, `SessionTagsDialog.kt` and `TagFilterButton.kt`), `network/TagClient.kt` |
| Manual snooze groups and wake actions in the rail's More menu | `sessions/SessionSnoozes.ts`, `control/snoozeRoutes.ts` | `sessions/SnoozeGroupField.tsx`, `sessions/WakeSnoozeMenuItem.tsx`, `settings/SettingsMenu.tsx` | `Sessions/SnoozeGroupFields.swift`, `Sessions/SessionListBarItems.swift` | `sessions/SnoozeGroupFields.kt`, `sessions/RailMoreMenu.kt` |
| Session PR links | `sessions/SessionPullRequests.ts`, `control/pullRequestRoutes.ts` | `chat/SessionPullRequestLinks.tsx` | `Transcript/SessionPullRequestLinks.swift`, `Transcript/SessionPullRequestsViewController.swift` | `transcript/SessionPullRequestLinks.kt`, `transcript/SessionPullRequestsDialog.kt` |
| Snooze types: the one catalog, their checkboxes and order in Settings → Scheduling → Snoozes, and MCP `list_snooze_types` | `src/shared/snoozeTypes.ts` (catalog), `src/shared/snoozePreferences.ts` and `enabledSnoozeTypes.ts` (settings), `sessions/addRequestedSnooze.ts` (gate for every new snooze), `control/snoozeRoutes.ts` (`GET /snooze-types`), `remote/RemoteEventHub.ts` (`snoozeTypes` event), `mcp/` | `settings/SnoozeTypeList.tsx` | `Models/SnoozeType.swift`, `BirdsongClient.snoozeTypes` | `model/SnoozeType.kt`, `sessions/LocalSnoozeTypes.kt` |
| Snooze from a PR or issue link's menu, under the title (PRs) or in the chat | `contextMenus/linkSnoozeItems.ts` | `sessions/useLinkSnooze.ts`, `copy/onEditContextMenu.ts` | `Transcript/LinkSnoozeMenu.swift`, `Transcript/SelectableTextView.swift` | `sessions/LinkSnoozeMenu.kt`, `transcript/SessionPullRequestLink.kt`, `markdown/SnoozeLinkTarget.kt` |
| GitHub servers (github.com and any Enterprise server `gh` is signed in to) whose PR and issue links are followed | `github/` (`githubHosts.ts` list, `queryGithub.ts` for every query), `src/shared/githubPullRequest.ts` and `githubIssue.ts` (link shape only), `remote/RemoteEventHub.ts` (`githubHosts` event) | — | `BirdsongClient.githubHosts`, `Sessions/GitHubPullRequest.swift`, `Sessions/GitHubIssue.swift` | `sessions/LocalGitHubHosts.kt`, `sessions/GitHubPullRequest.kt`, `sessions/GitHubIssue.kt` |
| Interrupted sessions | `sessions/interruptSessionsForQuit.ts`, `sessions/resumeInterruptedSessions.ts`, `storage/sessionMeta.ts` | `sessions/ResumeInterruptedButton.tsx`, `sessions/SessionRailRow.tsx` | `Sessions/SessionRow.swift`, `Sessions/SessionCell.swift` | `sessions/SessionRow.kt` |
| Transcript and composer | `acp/` builds turns; `remote/toRemoteTurn*.ts`; `sessions/promptSession.ts` sends, `sessions/stopSending.ts` calls off a message whose agent is still starting, and `sessions/recordUnsentTurn.ts` keeps one the agent never got | `chat/` (`useDrawnTurns.ts` draws the messages on screen first, then the rest in batches) | `Transcript/` | `transcript/` |
| Jump to Bottom: the button that shows when scrolled far up, its new-message dot, and the shortcut | — | `chat/JumpToBottomButton.tsx`, `chat/transcriptEndStore.ts`, `sessions/trackScrollPosition.ts` | `Transcript/JumpToBottomButton.swift`, `Transcript/TranscriptScrollPosition.swift` | `transcript/JumpToBottomButton.kt`, `transcript/rememberFarFromEnd.kt` |
| Message bookmarks | `sessions/SessionBookmarks.ts`, `control/bookmarkRoutes.ts` | `bookmarks/`, `chat/` (the jump: `chat/flashEventElement.ts`, `sessions/jumpToMessage.ts`) | `Transcript/`, `Network/BirdsongClient+Bookmarks.swift` | `transcript/`, `network/BookmarkClient.kt` |
| Composer drafts | `sessions/ComposerDrafts.ts`, `control/draftRoutes.ts` | `chat/composerDraftStore.ts` (also empties the composer on send; `chat/useSendingMessage.ts` shows the message until the agent has it) | `Transcript/ComposerDraftSync.swift` | `transcript/Drafts.kt` |
| Unsent New Session prompt, kept on each device | — | `sessions/useNewSessionPrompt.ts` | `Sessions/NewSessionViewController.swift` | `sessions/NewSessionPage.kt` |
| Turn details | `remote/TurnDetail*.ts` | `chat/TurnDetail.tsx` | `TurnDetails/` | `turndetails/` |
| Markdown and tables | — | `markdown/` | `Markdown/` | `markdown/` |
| Files: tree and editor, and opening files from Finder or the `birdsong` command into Home | `files/` (Finder: `installFinderOpen.ts`; both: `FileOpenQueue.ts`), `control/openFilesRoute.ts`, `workingFolders/`; Finder registration in `forge.config.ts`; the command in `assets/cli/`, installed by `terminalCommand/` | `explorer/` (opening into Home: `useHomeFiles.ts`), `editor/`, `files/`, `settings/TerminalCommandFields.tsx` (Settings → Terminal) | `Files/` | `files/` |
| Code colors by language, including Rattle (`.rt`) and AnTT (`.antt`) | — | `syntax/` (`codeLanguages.ts` is the one list for the editor, diffs and Markdown previews) | `Files/EditorLanguages.swift`, `ios/Packages/TreeSitterRattle/` (vendored grammars, see its `NOTICE.md`) | `files/TextMate.kt`, `assets/textmate/` (vendored grammars, see its `NOTICE.md`) |
| Diff | `git/` | `diff/` | `Diff/` | `diff/` |
| Find in History | `sessions/SessionFind.ts` (entry point), `find/searchIndex/` (the `search-index.db` SQLite index and the worker thread that fills and searches it; `forge.config.ts` bundles `searchIndexWorker.ts` on its own, and nothing it imports may import `electron`) | `find/` | `Find/` | `find/` |
| History limits: move old sessions to the Trash past a size or age (Settings → General → History) | `history/` (`HistoryCleanup.ts` entry point, `planHistoryCleanup.ts` which sessions go, `historyKeepIds.ts` which never do, `scanHistory.ts` run by `historyWorker.ts` in its own thread), `src/shared/historyLimits.ts` (the choices and defaults) | `settings/HistorySettingsFields.tsx` | — | — |
| Continue with: switch a session's agent in place | `sessions/continueSession.ts`, `handoff/` (brief, forks from before a switch) | `sessions/ResumeElsewhereItem.tsx`, `chat/HandoffTurn.tsx` | `Sessions/ContinueWithMenu.swift`, `Transcript/TranscriptMoreMenu.swift`, `Transcript/TranscriptHandoffCell.swift` | `sessions/SessionMenu.kt`, `transcript/HandoffDivider.kt` |
| Usage limits: continue a stopped session after the reset, or Auto continue with the next checked agent (Settings → Agent) | `acp/usageLimitResolvers.ts` (which errors are limits), `acp/usageLimitReplyResolvers.ts` (which replies are limits, for agents that end the turn normally), `sessions/UsageLimits.ts` (entry point), `sessions/UsageLimitResumer.ts` (the wait), `sessions/autoContinue.ts` (the switch), `usage/agentHasQuota.ts` | `chat/ComposerResumeNotice.tsx`, `sessions/SessionResumeIndicator.tsx`, `settings/AgentSettingsFields.tsx`, `settings/AgentOrderList.tsx` (checkboxes) | `Models/Session.swift` | `sessions/ContinuationNotice.kt` |
| Images | `images/` | `images/` | `Transcript/*Image*.swift` | `images/` |
| Share from other apps' share menus: a link, text or images to a session or a new one | — (the phones use `POST /sessions`, `/sessions/:id/images` and `/sessions/:id/prompt`) | — | `ios/BirdsongShare/` (the extension; `SharedItems.swift` reads what was shared, `SharePrompt.swift` builds the message, `ShareSender.swift` sends it; it reads the app's pairing through Keychain Sharing) | `share/` (`ShareActivity.kt`, with the same parts as iOS) |
| Direct voice on desktop, iOS and Daylight. Mic transcripts go to the session, and replies, questions and approval requests are spoken back. | `voice/VoiceAgent.ts` and `voice/direct/` (`DirectVoicePeer.ts`, `DirectVoiceCall.ts`, `DirectStt.ts`, `DirectSpeaker.ts`, `SpeakerEcho.ts` (iPhone speaker playback and transcript matching), `DirectObserver.ts`, `questionSpeech.ts`, `permissionSpeech.ts`, `speakableText.ts`, `stopCommand.ts`, `stopListeningCommand.ts`, `ackSound.ts`) | `voice/`, `chat/VoiceTurn.tsx` (older transcripts) | `Voice/` | `voice/` |
| Live audio, mute and reconnect | Desktop IPC in `voice/DesktopVoiceLink.ts`, `voice/MicHolder.ts` (one window talks at a time), WebSocket for phones and other computers' windows at `/voice/phone` in `control/upgradeRoute.ts`, `voice/PhoneVoiceLink.ts`, `voice/PhoneVoiceSocket.ts` (on `voice/webSocketChannel.ts`) and `voice/phoneVoiceMessages.ts` | `voice/DirectVoiceConnection.ts`, `voice/useVoiceConnection.ts` and `voice/ListeningButton.tsx` | `Voice/VoiceController.swift`, `Voice/DirectVoicePeer.swift`, `Voice/DirectVoiceAudio.swift` and `Voice/VoiceAudioTap.swift` (duplex audio), `Voice/VoicePlayback.swift` (speaker volume and peak limiting), `Voice/VoiceEchoFilter.swift` (speaker echo suppression) and `Voice/VoiceCall.swift` (CallKit) | `voice/VoiceController.kt`, `voice/DirectVoicePeer.kt` (socket and mic) and `voice/DirectVoicePlayback.kt` (playback and interruptions) |
| CoreS3 speakerphone: pairing, picking a session and calling it over Bluetooth, in `cores3/src/` on the device | `cores3/` (`Cores3Link.ts` connects and speaks the protocol of `cores3/src/VoiceLink.cpp`, `Cores3Sessions.ts` picks the session it shows, `Cores3Remote.ts` holds and moves the call, `Cores3Speaker.ts` paces speech, `adpcm.ts` compresses it like `cores3/src/Adpcm.cpp`), `voice/VoiceChannel.ts` (what a call needs from a phone or CoreS3) | `cores3/` (`Cores3Bluetooth.ts` owns the Web Bluetooth connection; Settings → Mobile) | — | — |
| Voice settings, previews and recognition vocabulary | `voice/registerVoiceIpc.ts`, `voice/listInworldVoices.ts`, `voice/voicePreviews.ts`, `voice/direct/sttLanguage.ts` and `voice/memory/` | `voice/VoiceSettingsFields.tsx`, `voice/VoiceKeyField.tsx`, `voice/VoiceVocabularyField.tsx` and `voicePicker/VoiceBrowser.tsx` | Uses desktop settings | Uses desktop settings |
| Usage | `usage/<agent>/` | `usage/` | `Usage/` | `usage/` |
| CPU and memory meter above the session list, and which sessions use them | `systemLoad/` (`SystemLoadMonitor.ts` entry point, `systemLoadRows.ts` splits processes between sessions), `remote/SystemLoadStreams.ts` (`systemLoad` event) | `systemLoad/` | `SystemLoad/` | `systemload/` |
| Traces of agent turns (Settings → OpenTelemetry) | `telemetry/` | `settings/OpenTelemetrySettingsFields.tsx` | — | — |
| Agent Health: CLI install, version, sign-in, update | `agentHealth/` (per-agent commands in `agentCliSpecs.ts`; the oldest CLI each bundled adapter supports in `requiredCliVersion.ts`, also added to failed starts by `withOutdatedCliHint.ts`; running updates and results in `agentUpdateStatus.ts`, streamed by `remote/AgentUpdateStreams.ts`) | `agentHealth/` (rail **…** menu, `settings/SettingsMenu.tsx`) | `AgentHealth/` | `agenthealth/` |
| Crons: prompts and saved workflows | `crons/` (`runCron.ts` starts scheduled runs and Run now, and workflows through session creation; Settings IPC in `registerCronIpc.ts`), `src/shared/parseCronExpression.ts`, `cronMatches.ts` and `nextCronRun.ts` (schedules), `notifications/` (Mac alert or toast), `control/scheduleRoutes.ts` | `crons/` (Settings → Crons, `settings/SettingsModal.tsx`; list order in `sortCronsByNextRun.ts`, Run now in `useCronRuns.ts`), `workflows/WorkflowSelect.tsx` for picking a workflow, `sessions/SavedSessionConfig.tsx` for model, effort and speed | `Push/` (failure alerts only) | `notify/` (failure alerts only) |
| Workflows: saved prompts, snoozes, branches, loops and approval gates | `workflows/` (`WorkflowRunner.ts`, import and export in `registerWorkflowIpc.ts` and `workflowJson.ts`, agents end steps with the `finish_step` tool in `mcp/`), `control/workflowRoutes.ts` | `workflows/` (Settings → Workflows list and file actions in `WorkflowsSettingsFields.tsx`, diagram in `WorkflowForm.tsx`, `WorkflowStepList.tsx` and `WorkflowInspector.tsx`, Run Workflow… in the rail menu in `RunWorkflowDialog.tsx`, bar above the composer, approval via the question card) | `Sessions/RunWorkflowViewController.swift` (Run Workflow…), `Transcript/WorkflowBar.swift`, `Transcript/WorkflowDetailsViewController.swift`, `Network/BirdsongClient+Workflows.swift`, approval via the question card | `sessions/RunWorkflowDialog.kt` (Run Workflow…), `transcript/WorkflowBar.kt`, `network/WorkflowClient.kt`, approval via the question card |
| Settings, including desktop search | `appSettings.ts`, `storage/`, `src/shared/agentOrder.ts` and `orderAgents.ts` (saved agent order; `GET /agent-order`) | `settings/` (search in `SettingsSearch.tsx` and `findSettingsMatches.ts`, Scheduling → Snoozes in `SnoozeTypeList.tsx`, Agent order in `AgentOrderList.tsx`, both drag lists on `ReorderList.tsx`, titled groups of fields in `SettingsCard.tsx`) | `Sessions/SessionListBarItems.swift` (menu) | `sessions/RailMoreMenu.kt` |
| Push alerts and badge | `push/` (APNs, FCM), `lifecycle/installDockBadge.ts` (Dock) | `settings/PushSettingsFields.tsx` | `Push/` | `notify/` |
| Automatic restart after a crash while mobile access is on | `lifecycle/CrashRecovery.ts`, `control/ControlServer.ts`, `src/main.ts` | `settings/RemoteSettingsFields.tsx` | `Network/EventSubscription.swift` (reconnect) | — |
| Releases (`npm run release`): version, signed `.dmg` and the GitHub Release | `scripts/release.mjs` and `scripts/release/`, `forge.config.ts` | — | — (`scripts/build-ios-ipa.sh`) | — |
| macOS permissions: Birdsong's own, or those of the terminal that started it | `lifecycle/hasOwnPermissions.ts`; `npm start` gets its own through `scripts/start-as-own-app.mjs` | — | — | — |
| iOS Privacy & AI, Try a Demo and external TestFlight | — | — | `App/AppCoordinator.swift`, `Pairing/AIConsent*` (permission shared with the share extension), `Demo/` (in-memory sessions and files), `scripts/build-ios-ipa.sh`, `docs/ios-testflight.md` and `docs/ios-privacy.md` | — |
| Pairing, over Tailscale or the local network (https with Birdsong's own certificate, whose fingerprint is in the pairing link) | `control/createRemoteToken.ts`, `remote/tailscale*.ts`, `control/LanServer.ts`, `remote/lan*.ts` | `settings/RemoteSettingsFields.tsx` with `TailscaleSettingsFields.tsx` and `LanSettingsFields.tsx` | `Pairing/`, `Network/ServerConfig.swift`, `Network/PinnedCertificate.swift` | `pairing/`, `network/ServerConfig.kt`, `network/PinnedCertificate.kt`, `network/LocalNetworkDns.kt` |
| Windows: this computer's own, which can close while others stay open, and which ones reopen at launch | `windows/` (`AppWindows.ts` entry point, `OwnWindow.ts`, `createAppWindow.ts`), `appMenu/windowMenu.ts`, `lifecycle/installQuitHandler.ts`, `sessions/SessionViews.ts` (the session each window shows) | — | — | — |
| Another computer's sessions in their own window | This computer's side in `desktopClient/` (`RemoteWindow.ts` entry point, `HostLink.ts` connection, `remoteWindowIpc.ts` who answers each request, `RemoteSettings.ts`, `RemoteVoice.ts` and `HostVoiceCall.ts` for its calls, `RemoteCatchUp.ts` after a dropped connection, `Computers.ts` saved links). The other computer's side in `desktopHost/` (`DesktopConnection.ts`), reached at `/desktop` in `control/upgradeRoute.ts`, and `ipc/` (`HostIpc.ts`, requests that either kind of window can make). What they send in `src/shared/desktopLink/` | `computers/` (rail **…** menu, the name above the session list, connecting screen and banner), `pathPrompt/` (typed paths instead of native pickers) | — | — |
| `birdsong-server`: its terminal commands and background service | `engine/`, `platform/`, and `src/server/`: `commands/` (one file each, listed in `commands.ts`), `requests/` (how a command asks the running server, over a socket file), `service/` (systemd and launchd), `run/`. The launcher is `assets/server/`. It runs from a clone and isn't in releases | — | `Pairing/` (the same links) | `pairing/` (the same links) |
| Hide and show the session list on Daylight | — | — | — | `root/MainScreen.kt`, `root/RailSwipe.kt` (text fields on the main screen need `ui/KeepSidewaysDrags.kt`), `sessions/RailExpandNotch.kt` |
| Home session | `home/`, `control/homeRoutes.ts` (`GET /home`, `POST /home/fresh`) | Home tab in `settings/` (`HomeSettingsFields.tsx`), Start Fresh in `sessions/SessionRailMenu.tsx` | `Sessions/StartFreshHomeAction.swift`, `Network/BirdsongClient+Home.swift` | `root/MainShortcut.kt`, `sessions/SessionListPane.kt`, Start Fresh in `sessions/SessionMenu.kt` and `sessions/StopHomeDialog.kt` |
| Keyboard shortcuts | `appMenu/`, `remote/remoteKeybindings.ts` | `shortcuts/` | `Network/IOSShortcut.swift` | `root/MainShortcut*.kt`, `root/matchZoomShortcut.kt` (fixed text size keys) |
| Agents (ACP) | `sessions/SessionConfig.ts` and `sessions/NewSessionDraft.ts` for model, effort and speed pickers (`acp/speedOption.ts` names the speeds and what they cost), `sessions/IdleAgentReaper.ts` to stop agents of sessions idle for 10 minutes, or right away after Ctrl+D, but not while a background command may still run (`acp/startsBackgroundWork.ts`), `acp/WarmSessionPool.ts` for the last-used agent kept warm, `acp/` including `createPromptDelivery.ts` for steering and `piExtensionEnv.ts` for the Pi extensions in `assets/pi-mcp/` (MCP servers and written session titles) | `sessions/NewSessionModal.tsx`, `sessions/AgentRadioGrid.tsx`, `sessions/SavedSessionConfig.tsx` (workflow steps and crons), `chat/ComposerConfigPick.tsx` (model, effort and speed under the composer), `choicePicker/` (their filterable list) | `Sessions/NewSessionViewController.swift`, `Sessions/NewSessionConfigView.swift` | `sessions/NewSessionPage.kt`, `sessions/NewSessionConfig.kt` and `sessions/NewSessionConfigFields.kt` (model, effort and speed) |
| Agent permissions: auto-approve, or ask the user (Ask mode) | `acp/` (`PendingPermissions.ts`, `askUserPermission.ts`, launch flags in `presets.ts`), `sessions/SessionPermissions.ts`, `control/answerRoutes.ts`, `notifications/WaitingAlerts.ts` | `permissions/PermissionBar.tsx`, `sessions/SessionRailRow.tsx`, `settings/AgentSettingsFields.tsx` | `Transcript/PermissionBarView.swift`, `Sessions/SessionRow.swift` | `transcript/PermissionBar.kt`, `sessions/SessionRow.kt` |
| Agent questions: the agent asks the user (Settings → Agent → Let agents use AskUserQuestion tool; Grok always asks) | `acp/` (`PendingQuestions.ts`, `askUserQuestion.ts`, `questionFromElicitation.ts` for Claude, Codex and MCP forms, `questionFromCursor.ts` for Grok), `sessions/SessionQuestions.ts`, `control/answerRoutes.ts`, `notifications/WaitingAlerts.ts` | `questions/`, `sessions/SessionRailRow.tsx`, `settings/AgentSettingsFields.tsx` | `Transcript/QuestionCardView.swift`, `Network/BirdsongClient+Questions.swift` | `transcript/QuestionCard.kt`, `network/QuestionClient.kt` |
| Custom MCP servers, and turning them on or off per session | `mcp/` (per-session choices in `sessionMcpServers.ts`, New Session's list and last choices in `sessionMcpChoices.ts`), `control/controlRoutes.ts` | `mcp/`, `sessions/NewSessionMcpServers.tsx` | `Sessions/McpServerChecks.swift`, `Network/BirdsongClient+Mcp.swift` | `sessions/NewSessionMcpServers.kt` |

Permissions and questions share reply handling in `chat/useAgentReply.ts` on desktop, `Transcript/AgentRequestView.swift` on iOS and `transcript/AgentRequestCard.kt` on Daylight.

Desktop dialogs use `src/renderer/features/modals/Modal.tsx` for outside-click dismissal. Pass `dismissDisabled` when a dialog needs to stay open during an operation. Date and time fields use `src/renderer/features/dateTimePicker/DateTimeField.tsx`. Dropdowns use `src/renderer/features/modals/ModalSelect.tsx`, never a bare `<select>`; model, effort and speed use `choicePicker/ChoiceSelect.tsx`, which looks the same and adds a filter box.

## Recipes

**Add an ACP agent** (see #94):
1. `src/shared/agentKind.ts` (the default order, alphabetical by display name; a saved order shows a new agent at the end until Reset to Defaults) and `src/shared/agentLabels.ts`. Keep that default order in iOS `SessionAgent` and Daylight `SessionAgent`.
2. The launch command in `src/main/acp/presets.ts`. Touch `SessionConfigOptions.ts` or `sessionPipeline.ts` only if the agent needs special config handling.
3. `src/shared/generatesSessionTitles.ts` if the agent titles its own sessions.
4. The agent pickers: desktop `NewSessionModal.tsx`; iOS `Models/SessionAgent.swift` and `Sessions/NewSessionViewController.swift`; Daylight `model/SessionAgent.kt` and `sessions/NewSessionPage.kt`.
5. The agent lists in `README.md`, `docs/pi-mcp-servers.md` and `scripts/seed-find-history.mjs`.
6. Usage, if the agent reports it: a reader in `src/main/usage/<agent>/`, registered in `usageReaders.ts` (see #95).
7. Automatic retry after quota resets and Auto continue, if the adapter can identify the exhausted limit: register a resolver in `src/main/acp/usageLimitResolvers.ts`, or in `usageLimitReplyResolvers.ts` when the agent ends the turn normally with the limit as its reply, with a null reset when the agent doesn't give one. In its usage reader, mark limits on single models or extras `partial`.
8. Its CLI's sign-in status, login and self-update commands for Agent Health in `src/main/agentHealth/agentCliSpecs.ts`. If Birdsong bundles its ACP adapter, add the package to `src/main/acp/acpAdapterPackages.ts`, and the package.json field with its oldest supported CLI, if it has one, to `src/main/agentHealth/requiredCliVersion.ts`.

**Add a phone-facing feature** (see #171):
1. A handler in `src/main/control/<area>Routes.ts`, dispatched from `controlRoutes.ts`, with shapes in `controlResponseTypes.ts` and an entry in `src/shared/controlRoutesCatalog.ts`.
2. An event in `RemoteEventHub.ts` if the phones must update without refetching.
3. The same model in iOS `Models/` and Daylight `model/`, and the client call in iOS `BirdsongClient+<Area>.swift` and Daylight `network/`.
4. The UI in each app's folder from the table.

**Add a desktop request:** list its channel in `src/shared/desktopLink/ipcChannels.ts`; `preload.ts` compiles only with listed ones. `host` ones are registered with `HostIpc.handle`, whose first argument is the window that asks: use its `view`, `send` and `confirm`, never `BrowserWindow`, since it may be on another computer. A new event needs nothing extra unless it is large, sent often, or about this computer only.

**Add a `birdsong-server` command:** a `Command` in `src/server/commands/`, listed in `commands.ts`. What it needs from the running server goes in `requests/ServerRequests.ts` and `answerRequests.ts`. Cover it in `scripts/check-server.mjs`, and add it to the table in `README.md`.

**Add or change a keyboard shortcut** (see #178): `src/shared/keybindings/keybindings.ts` is the one list for all three apps. Each entry's `desktop`, `daylight` and `ios` scope says where it applies. Handle it in desktop `shortcuts/useAppShortcuts.ts` or `src/main/appMenu/`, Daylight `root/MainShortcut*.kt`, or iOS `Network/IOSShortcut.swift`. Update the Shortcuts section of `README.md`.

**Add a snooze type:** add an entry to `src/shared/snoozeTypes.ts`. Leave it out of `onByDefault` in `snoozePreferences.ts`, so it starts off, unless the user asks for it on. Reusing a `kind` the phones know (`manual`, `time`, `session`, `pullRequest`, `issue`) needs no phone change; phones hide kinds they don't know. A GitHub condition also needs its reader in `sessions/PullRequestSnoozePolls.ts` and its wording in `snoozeEndedNotice.ts`; give it `workflow` outcomes to offer it in workflows. A new `kind` needs a case in `addRequestedSnooze.ts` and a form in each app's Snooze dialog.

**Add a desktop setting.** Add the field in `src/shared/appSettings.ts` and its default in `defaultAppSettings.ts`, then update `settings/SettingsDraft.ts`, `draftFromSettings.ts`, `patchFromDraft.ts` and a `*SettingsFields.tsx` form. Map the field to its tab in `unsavedSettingsSections.ts` for the sidebar dot and Save button.

## Checks

Run `npm run check` before you open or update a PR. It checks only the apps the branch touched: a typecheck and `scripts/check-server.mjs` for desktop, a Simulator build for iOS and a Kotlin compile for Daylight. On a fresh worktree it also installs packages, generates the Xcode project and copies Daylight's `local.properties`. Pass `desktop`, `ios`, `daylight` or `all` to choose.

For desktop crash recovery, run `node --experimental-strip-types scripts/check-crash-recovery.mjs`.

For speakerphone echo matching, run `node --experimental-strip-types scripts/check-speaker-echo.mjs`.

For the CoreS3's compressed audio, whose two halves must match, run `node --experimental-strip-types scripts/check-cores3-audio.mjs`.

For the offline iOS demo, run `bash scripts/check-ios-demo.sh` on macOS to check the client, event streams, drafts, bookmarks and file edits.

For iOS voice playback, check speaker gain, peak limiting and route changes offline on macOS with `mkdir -p ios/build && xcrun swiftc ios/Birdsong/Voice/VoicePlayback.swift scripts/check-voice-playback.swift -o ios/build/check-voice-playback && ios/build/check-voice-playback`.

Don't launch the apps, drive a Simulator or take screenshots unless the user asks or you are reproducing a reported bug. The user tries every change after checkout. When a picture is needed, take one with `scripts/shot-ios.sh`, which passes launch arguments to the app. Never build a throwaway UI-test project, harness or fake server to drive an app.

When you report the work, say which checks ran and that the change was not tried in a running app.

## Cleanup

When asked to clean up or DRY the codebase, start from `npm run audit:code` instead of writing your own checks. It reports:

- unused files, exports and dependencies in TypeScript (knip),
- duplicated and near-duplicate code within TypeScript, Swift and Kotlin (jscpd),
- files over 300 lines or with more than one export.

Treat the report as candidates. Confirm each one before removing or merging it, since the tools miss runtime-only uses. jscpd does not compare across languages, so compare each feature's desktop, iOS and Daylight folders from the table above yourself. When a finding is deliberate, record it with a reason in `knip.jsonc` or `.jscpd.json` so later cleanups skip it.
