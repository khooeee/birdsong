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

- Desktop: handle `onKeyDown` and call `event.currentTarget.form?.requestSubmit()`, so Enter runs the same validation as the submit button (see `sessions/SnoozeSessionDialog.tsx`).
- Daylight: add `Modifier.submitOnEnter` (`ui/SubmitOnEnter.kt`), enabled by the same condition as the confirm button.
- Exceptions, where Enter inserts a newline: every field in Settings, and fields that hold code or config, such as `mcp.json` and the file editor. On iOS, Return always inserts a newline.

# Code map

Read this before searching. When you add, move or rename a feature area, update this map in the same PR.

## The apps

- **Desktop** (Electron, TypeScript). `src/main/` is the Node side: agents, sessions, storage and the control server. `src/renderer/` is the React UI, with one folder per feature in `src/renderer/features/`. `src/shared/` holds types and pure helpers used by both. The renderer calls main through `window.birdsong` (`src/preload.ts`, typed by `src/shared/birdsongApi.ts`). Event payloads live in `src/shared/birdsongEvents.ts`. Handlers live in `src/main/registerIpc.ts` and the `register*Ipc.ts` files.
- **iOS** (UIKit, Swift) in `ios/Birdsong/`. The Xcode project is generated from `ios/project.yml` and gitignored.
- **Apple Watch** (SwiftUI) in `ios/BirdsongWatch/`. It uses Watch Connectivity with the iPhone relay in `ios/Birdsong/Watch/`, with shared messages in `ios/WatchShared/`. The Watch target is embedded in the iOS app.
- **Daylight** (Android, Jetpack Compose, Kotlin) in `daylight-dc-1/app/src/main/java/com/khooeee/birdsong/`, written `<daylight>/` below.

The phones are thin clients of the desktop's HTTP control server, reached over Tailscale:

- **Requests:** `src/main/control/controlRoutes.ts` dispatches to the `*Routes.ts` handlers beside it. Response shapes are in `controlResponseTypes.ts`. The `GET /` catalog starts in `src/shared/controlRoutesCatalog.ts` and includes the other `*RoutesCatalog.ts` files beside it.
- **Live updates:** server-sent events from `src/main/remote/RemoteEventHub.ts`, parsed by `RemoteEvent` on each phone (iOS `Network/`, Daylight `network/`).
- **Wire models:** desktop `src/main/remote/Remote*.ts` match iOS `ios/Birdsong/Models/` and Daylight `<daylight>/model/`. The two phone model folders mirror each other file for file; change them together.
- **Clients:** iOS `Network/BirdsongClient.swift` plus `BirdsongClient+<Area>.swift`; Daylight `network/BirdsongClient.kt` plus `DiffClient.kt`, `FileClient.kt` and `ImageClient.kt`.

## Where each feature lives

| Feature | Desktop main (`src/main/`) | Desktop UI (`src/renderer/features/`) | iOS (`ios/Birdsong/`) | Daylight (`<daylight>/`) |
| --- | --- | --- | --- | --- |
| Session list and its filter (title, tags, Unread only), pin, snooze, unread, rename, tags | `sessions/` (including `SessionSnoozes.ts`, `PullRequestSnoozePolls.ts`, `SessionFinishWatches.ts`, `endSnoozes.ts`, `readPullRequestChecks.ts`, `readPullRequestApproval.ts`, `readPullRequestMerge.ts` and `readPullRequestCommitStatus.ts`), `control/snoozeRoutes.ts`, `control/tagRoutes.ts`, `railLists/`, `control/controlRoutes.ts` | `sessions/` (including `SnoozeSessionDialog.tsx`, `CurrentSnooze.tsx`, `SessionTagsDialog.tsx` and `TagFilterMenu.tsx`) | `Sessions/` (including `SnoozeSessionViewController.swift`, `CurrentSnoozeView.swift`, `SessionTagsViewController.swift` and `TagFilterButton.swift`) | `sessions/` (including `SnoozeSessionDialog.kt`, `CurrentSnooze.kt`, `SessionTagsDialog.kt` and `TagFilterButton.kt`), `network/TagClient.kt` |
| Manual snooze groups and wake actions in the rail's More menu | `sessions/SessionSnoozes.ts`, `control/snoozeRoutes.ts` | `sessions/SnoozeGroupField.tsx`, `sessions/WakeSnoozeMenuItem.tsx`, `settings/SettingsMenu.tsx` | `Sessions/SnoozeGroupFields.swift`, `Sessions/SessionListBarItems.swift` | `sessions/SnoozeGroupFields.kt`, `sessions/RailMoreMenu.kt` |
| Session PR links | `sessions/SessionPullRequests.ts`, `control/pullRequestRoutes.ts` | `chat/SessionPullRequestLinks.tsx` | `Transcript/SessionPullRequestLinks.swift`, `Transcript/SessionPullRequestsViewController.swift` | `transcript/SessionPullRequestLinks.kt`, `transcript/SessionPullRequestsDialog.kt` |
| Snooze types: the one catalog, their checkboxes and order in Settings → Scheduling → Snoozes, and MCP `list_snooze_types` | `src/shared/snoozeTypes.ts` (catalog), `src/shared/snoozePreferences.ts` and `enabledSnoozeTypes.ts` (settings), `sessions/addRequestedSnooze.ts` (gate for every new snooze), `control/snoozeRoutes.ts` (`GET /snooze-types`), `remote/RemoteEventHub.ts` (`snoozeTypes` event), `mcp/` | `settings/SnoozeTypeList.tsx` | `Models/SnoozeType.swift`, `BirdsongClient.snoozeTypes` | `model/SnoozeType.kt`, `sessions/LocalSnoozeTypes.kt` |
| Snooze from a PR link's menu, under the title or in the chat | `contextMenus/pullRequestSnoozeItems.ts` | `sessions/useSnoozeDialog.ts`, `copy/onEditContextMenu.ts` | `Transcript/PullRequestSnoozeMenu.swift`, `Transcript/SelectableTextView.swift` | `sessions/PullRequestSnoozeMenu.kt`, `transcript/SessionPullRequestLink.kt`, `markdown/PullRequestLinkTarget.kt` |
| Interrupted sessions | `sessions/interruptSessionsForQuit.ts`, `sessions/resumeInterruptedSessions.ts`, `storage/sessionMeta.ts` | `sessions/ResumeInterruptedButton.tsx`, `sessions/SessionRailRow.tsx` | `Sessions/SessionRow.swift`, `Sessions/SessionCell.swift` | `sessions/SessionRow.kt` |
| Transcript and composer | `acp/` builds turns; `remote/toRemoteTurn*.ts` | `chat/` | `Transcript/` | `transcript/` |
| Message bookmarks | `sessions/SessionBookmarks.ts`, `control/bookmarkRoutes.ts` | `bookmarks/`, `chat/` | `Transcript/`, `Network/BirdsongClient+Bookmarks.swift` | `transcript/`, `network/BookmarkClient.kt` |
| Composer drafts | `sessions/ComposerDrafts.ts`, `control/draftRoutes.ts` | `chat/composerDraftStore.ts` | `Transcript/ComposerDraftSync.swift` | `transcript/Drafts.kt` |
| Turn details | `remote/TurnDetail*.ts` | `chat/TurnDetail.tsx` | `TurnDetails/` | `turndetails/` |
| Markdown and tables | — | `markdown/` | `Markdown/` | `markdown/` |
| Files: tree and editor, and opening files from Finder or the `birdsong` command into Home | `files/` (Finder: `installFinderOpen.ts`; both: `FileOpenQueue.ts`), `control/openFilesRoute.ts`, `workingFolders/`; Finder registration in `forge.config.ts`; the command in `assets/cli/`, installed by `terminalCommand/` | `explorer/` (opening into Home: `useHomeFiles.ts`), `editor/`, `files/`, `settings/TerminalCommandFields.tsx` (Settings → Terminal) | `Files/` | `files/` |
| Diff | `git/` | `diff/` | `Diff/` | `diff/` |
| Find in History | `find/` | `find/` | `Find/` | `find/` |
| Continue with: switch a session's agent in place | `sessions/continueSession.ts`, `handoff/` (brief, forks from before a switch) | `sessions/ResumeElsewhereItem.tsx`, `chat/HandoffTurn.tsx` | `Sessions/ContinueWithMenu.swift`, `Transcript/TranscriptMoreMenu.swift`, `Transcript/TranscriptHandoffCell.swift` | `sessions/SessionMenu.kt`, `transcript/HandoffDivider.kt` |
| Images | `images/` | `images/` | `Transcript/*Image*.swift` | `images/` |
| Voice (its conversation is recorded as voice turns in the chat, with replies streamed as they play) | `voice/` (`VoiceChat.ts`, `VoiceReplyText.ts`, `listInworldModels.ts` and `listInworldVoices.ts`), `sessions/noteVoice.ts` and `noteVoiceReply.ts` | `voice/`, `voicePicker/` (language model dropdown and filterable voice browser in `VoiceBrowser.tsx`), `chat/VoiceTurn.tsx` | `Voice/` | `voice/` |
| Direct voice: mic transcripts become session prompts, replies and agent questions are spoken back (no realtime agent; the agent's own turns are the chat record) | `voice/direct/` (`DirectVoicePeer.ts`, `DirectVoiceCall.ts`, `DirectStt.ts`, `DirectSpeaker.ts`, `DirectObserver.ts`, `questionSpeech.ts`, `permissionSpeech.ts`, `speakableText.ts`, `stopCommand.ts`, `ackSound.ts`, `sttLanguage.ts`); phones use the same pipeline over the `/voice/phone` WebSocket (`control/voiceUpgradeRoute.ts`, `voice/PhoneVoiceLink.ts`, `voice/PhoneVoiceSocket.ts`, `voice/phoneVoiceMessages.ts`), desktop over renderer IPC (`DesktopVoiceLink.ts`); older apps keep the realtime agent (`PhoneRealtimeLink.ts`, `VoiceTurnTaking.ts`) | `voice/DirectVoiceConnection.ts`, `voice/useVoiceConnection.ts` | `Voice/DirectVoicePeer.swift` (socket and CallKit coordination), `Voice/DirectVoiceAudio.swift` (mic, playback and echo cancellation), `Voice/VoicePeer.swift` (legacy realtime) | `voice/DirectVoicePeer.kt` (socket and mic), `voice/DirectVoicePlayback.kt` (playback and interruptions), `voice/VoicePeer.kt` (legacy realtime) |
| Stop and resume listening during live voice | `voice/VoiceAgent.ts`, `voice/VoiceTurnTaking.ts`, `voice/PhoneMic.ts`, `control/voiceRoutes.ts` | `voice/ListeningButton.tsx`, `voice/VoiceConnection.ts` | `Voice/VoiceBarButtonItem.swift`, `Voice/VoiceController.swift`, `Voice/VoicePeerLink.swift` | `voice/VoiceButton.kt`, `voice/VoiceController.kt`, `voice/VoicePeerLink.kt` |
| Live voice as an iOS call (CallKit: end, mute, audio session) | — | — | `Voice/VoiceCall.swift`, `Voice/VoiceAudioSession.swift` | — |
| Voice pauses, interruptions and acknowledgments | `voice/voiceSessionConfig.ts`, `voice/VoiceTurnTaking.ts` | `voice/VoiceBackchannel.ts` | `Voice/VoiceBackchannel.swift` | `voice/VoiceBackchannel.kt` |
| Spoken coding results | `voice/VoiceAnnouncer.ts`, `voice/VoiceNotices.ts`, `voice/VoiceServerEvents.ts` | Uses desktop voice agent | Uses desktop voice agent | Uses desktop voice agent |
| Thinking aloud and asking for voice feedback | `voice/ThinkingAloud.ts`, `voice/VoiceTurnTaking.ts`, `voice/VoiceConversation.ts`, `voice/voiceInstructions.md` | Uses desktop voice agent | Uses desktop voice agent | Uses desktop voice agent |
| Voice web search and progress notices | `voice/voiceInstructions.md`, `voice/createVoiceTools.ts`, `voice/webSearch.ts`, `voice/VoiceConversation.ts`, `voice/VoiceNotices.ts` | Uses desktop voice agent | Uses desktop voice agent | Uses desktop voice agent |
| Voice memory and recognition vocabulary | `voice/memory/`, `voice/VoiceCallMessages.ts`, `voice/tools/recallVoiceTool.ts`, `voice/tools/voicePreferencesTool.ts` | `voice/VoiceMemoryFields.tsx` | Uses desktop call settings | Uses desktop call settings |
| Watch voice replies | `control/voiceMessageRoute.ts` and `voice/transcribeVoiceMessage.ts` | — | `Watch/` relays the clip and result | — |
| Usage | `usage/<agent>/` | `usage/` | `Usage/` | `usage/` |
| Traces of agent turns (Settings → OpenTelemetry) | `telemetry/` | `settings/OpenTelemetrySettingsFields.tsx` | — | — |
| Agent Health: CLI install, version, sign-in, update | `agentHealth/` (per-agent commands in `agentCliSpecs.ts`; running updates and results in `agentUpdateStatus.ts`, streamed by `remote/AgentUpdateStreams.ts`) | `agentHealth/` (rail **…** menu, `settings/SettingsMenu.tsx`) | `AgentHealth/` | `agenthealth/` |
| Crons: prompts and saved workflows | `crons/` (`runCron.ts` starts workflows through session creation), `notifications/` (Mac alert or toast), `control/scheduleRoutes.ts` | `crons/` (Settings → Crons, `settings/SettingsModal.tsx`), `workflows/WorkflowSelect.tsx` shared with New Session | `Push/` (failure alerts only) | `notify/` (failure alerts only) |
| Workflows: saved prompts, snoozes, branches, loops and approval gates | `workflows/` (`WorkflowRunner.ts`, import and export in `registerWorkflowIpc.ts` and `workflowJson.ts`, agents end steps with the `finish_step` tool in `mcp/`), `control/workflowRoutes.ts` | `workflows/` (Settings → Workflows list and file actions in `WorkflowsSettingsFields.tsx`, diagram in `WorkflowForm.tsx`, `WorkflowStepList.tsx` and `WorkflowInspector.tsx`, New Session picker, bar above the composer, approval via the question card) | `Sessions/NewSessionWorkflowPicker.swift`, `Transcript/WorkflowBar.swift`, `Transcript/WorkflowDetailsViewController.swift`, `Network/BirdsongClient+Workflows.swift`, approval via the question card | `sessions/NewSessionDialog.kt`, `transcript/WorkflowBar.kt`, `network/WorkflowClient.kt`, approval via the question card |
| Settings, including desktop search | `appSettings.ts`, `storage/`, `src/shared/agentOrder.ts` and `orderAgents.ts` (saved agent order; `GET /agent-order`) | `settings/` (search in `SettingsSearch.tsx` and `findSettingsMatches.ts`, Scheduling → Snoozes in `SnoozeSettingsFields.tsx`, Agent order in `AgentOrderList.tsx`) | `Sessions/SessionListBarItems.swift` (menu) | `sessions/RailMoreMenu.kt` |
| Push alerts and badge | `push/` (APNs, FCM), `lifecycle/installDockBadge.ts` (Dock) | `settings/PushSettingsFields.tsx` | `Push/` | `notify/` |
| Pairing | `control/createRemoteToken.ts`, `remote/tailscale*.ts` | `settings/RemoteSettingsFields.tsx` | `Pairing/` | `pairing/` |
| Home session | `home/` | Home tab in `settings/` (`HomeSettingsFields.tsx`) | — | `root/MainShortcut.kt`, `sessions/SessionListPane.kt` |
| Keyboard shortcuts | `appMenu/`, `remote/remoteKeybindings.ts` | `shortcuts/` | `Network/IOSShortcut.swift` | `root/MainShortcut*.kt` |
| Agents (ACP) | `sessions/SessionConfig.ts` and `sessions/NewSessionDraft.ts` for model and effort pickers, `acp/` including `createPromptDelivery.ts` for steering and `piMcpEnv.ts` for Pi MCP setup | `sessions/NewSessionModal.tsx`, `sessions/AgentRadioGrid.tsx`, `workflows/WorkflowSessionConfig.tsx` | `Sessions/NewSessionViewController.swift`, `Sessions/NewSessionConfigView.swift` | `sessions/NewSessionDialog.kt` |
| Agent permissions: auto-approve, or ask the user (Ask mode) | `acp/` (`PendingPermissions.ts`, `askUserPermission.ts`, launch flags in `presets.ts`), `sessions/SessionPermissions.ts`, `control/answerRoutes.ts`, `notifications/WaitingAlerts.ts` | `permissions/PermissionBar.tsx`, `sessions/SessionRailRow.tsx`, `settings/AgentSettingsFields.tsx` | `Transcript/PermissionBarView.swift`, `Sessions/SessionRow.swift` | `transcript/PermissionBar.kt`, `sessions/SessionRow.kt` |
| Agent questions: the agent asks the user (Settings → Agent → Let agents use AskUserQuestion tool; Grok always asks) | `acp/` (`PendingQuestions.ts`, `askUserQuestion.ts`, `questionFromElicitation.ts` for Claude, Codex and MCP forms, `questionFromCursor.ts` for Grok), `sessions/SessionQuestions.ts`, `control/answerRoutes.ts`, `notifications/WaitingAlerts.ts` | `questions/`, `sessions/SessionRailRow.tsx`, `settings/AgentSettingsFields.tsx` | `Transcript/QuestionCardView.swift`, `Network/BirdsongClient+Questions.swift` | `transcript/QuestionCard.kt`, `network/QuestionClient.kt` |
| Custom MCP servers, and turning them on or off per session | `mcp/` (per-session choices in `sessionMcpServers.ts`, New Session's list and last choices in `sessionMcpChoices.ts`), `control/controlRoutes.ts` | `mcp/`, `sessions/NewSessionMcpServers.tsx` | `Sessions/McpServerChecks.swift`, `Network/BirdsongClient+Mcp.swift` | `sessions/NewSessionMcpServers.kt` |

Permissions and questions share reply handling in `chat/useAgentReply.ts` on desktop, `Transcript/AgentRequestView.swift` on iOS and `transcript/AgentRequestCard.kt` on Daylight.

Desktop dialogs use `src/renderer/features/modals/Modal.tsx` for outside-click dismissal. Pass `dismissDisabled` when a dialog needs to stay open during an operation. Date and time fields use `src/renderer/features/dateTimePicker/DateTimeField.tsx`.

## Recipes

**Add an ACP agent** (see #94):
1. `src/shared/agentKind.ts` (the default order, alphabetical by display name; a saved order shows a new agent at the end until Reset to Defaults) and `src/shared/agentLabels.ts`. Keep that default order in iOS `SessionAgent` and Daylight `SessionAgent`.
2. The launch command in `src/main/acp/presets.ts`. Touch `SessionConfigOptions.ts` or `sessionPipeline.ts` only if the agent needs special config handling.
3. `src/shared/generatesSessionTitles.ts` if the agent titles its own sessions.
4. The agent pickers: desktop `NewSessionModal.tsx`; iOS `Models/SessionAgent.swift` and `Sessions/NewSessionViewController.swift`; Daylight `model/SessionAgent.kt` and `sessions/NewSessionDialog.kt`.
5. The agent lists in `README.md`, `docs/pi-mcp-servers.md` and `scripts/seed-find-history.mjs`.
6. Usage, if the agent reports it: a reader in `src/main/usage/<agent>/`, registered in `usageReaders.ts` (see #95).
7. Automatic retry after quota resets, if the adapter can identify the exhausted limit and its reset: register a resolver in `src/main/acp/usageLimitResolvers.ts`.
8. Its CLI's sign-in status, login and self-update commands for Agent Health in `src/main/agentHealth/agentCliSpecs.ts`. If Birdsong bundles its ACP adapter, add the package to `src/main/acp/acpAdapterPackages.ts`.

**Add a phone-facing feature** (see #171):
1. A handler in `src/main/control/<area>Routes.ts`, dispatched from `controlRoutes.ts`, with shapes in `controlResponseTypes.ts` and an entry in `src/shared/controlRoutesCatalog.ts`.
2. An event in `RemoteEventHub.ts` if the phones must update without refetching.
3. The same model in iOS `Models/` and Daylight `model/`, and the client call in iOS `BirdsongClient+<Area>.swift` and Daylight `network/`.
4. The UI in each app's folder from the table.

**Add or change a keyboard shortcut** (see #178): `src/shared/keybindings/keybindings.ts` is the one list for all three apps. Each entry's `desktop`, `daylight` and `ios` scope says where it applies. Handle it in desktop `shortcuts/useAppShortcuts.ts` or `src/main/appMenu/`, Daylight `root/MainShortcut*.kt`, or iOS `Network/IOSShortcut.swift`. Update the Shortcuts section of `README.md`.

**Add a snooze type:** add an entry to `src/shared/snoozeTypes.ts`. Leave it out of the fixed list in `snoozePreferences.ts`, so it starts off. Reusing a `kind` the phones know (`manual`, `time`, `session`, `pullRequest`) needs no phone change; phones hide kinds they don't know. A GitHub condition also needs its reader in `sessions/PullRequestSnoozePolls.ts` and its wording in `snoozeEndedNotice.ts` and `pullRequestWakePrompt.ts`; give it `workflow` outcomes to offer it in workflows. A new `kind` needs a case in `addRequestedSnooze.ts` and a form in each app's Snooze dialog.

**Add a desktop setting:** the field in `src/shared/appSettings.ts` and its default in `defaultAppSettings.ts`, then `settings/SettingsDraft.ts`, `draftFromSettings.ts`, `patchFromDraft.ts` and a `*SettingsFields.tsx` form.

## Checks

There are no unit test suites. Run `npm run check` before you open or update a PR. It checks only the apps the branch touched: a typecheck for desktop, a Simulator build for iOS and a Kotlin compile for Daylight. On a fresh worktree it also installs packages, generates the Xcode project and copies Daylight's `local.properties`. Pass `desktop`, `ios`, `daylight` or `all` to choose.

Don't launch the apps, drive a Simulator or take screenshots unless the user asks or you are reproducing a reported bug. The user tries every change after checkout. When a picture is needed, take one with `scripts/shot-ios.sh`, which passes launch arguments to the app. Never build a throwaway UI-test project, harness or fake server to drive an app.

When you report the work, say which checks ran and that the change was not tried in a running app.

## Cleanup

When asked to clean up or DRY the codebase, start from `npm run audit:code` instead of writing your own checks. It reports:

- unused files, exports and dependencies in TypeScript (knip),
- duplicated and near-duplicate code within TypeScript, Swift and Kotlin (jscpd),
- files over 300 lines or with more than one export.

Treat the report as candidates. Confirm each one before removing or merging it, since the tools miss runtime-only uses. jscpd does not compare across languages, so compare each feature's desktop, iOS and Daylight folders from the table above yourself. When a finding is deliberate, record it with a reason in `knip.jsonc` or `.jscpd.json` so later cleanups skip it.
