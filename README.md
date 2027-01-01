# Birdsong

**The early bird gets the merge.**

Birdsong keeps a dozen coding agents busy, so you ship before lunch. Run Claude Code, Codex, Grok Build, Pi, Antigravity, Devin, Copilot, OpenCode, Mistral Vibe, Kilo and Muse Code side by side on your Mac, and keep them moving from your iPhone, Daylight DC-1 or by voice.

- **Snooze until it's ready.** Set a session aside until PR checks pass, a PR is approved or merged, a GitHub issue changes, or another session finishes. It wakes up at the top of your list, ready for your next prompt.
- **Continue with another agent.** When Claude Code hits its usage limit, switch the session to Codex in place, with its title and history.
- **Let sessions drive each other.** One agent can start, prompt and wait on others, such as working a batch of GitHub issues in parallel.
- **Answer from anywhere.** Reply, approve and steer from your phone or by voice.

[Download the latest release](../../releases/latest) for macOS (Apple Silicon), or [run it from a clone on Ubuntu](#install-ubuntu). Then see [Prerequisites](#prerequisites). MIT licensed.

## How it works

I built Birdsong to spark joy in my own coding with a dozen agents at once. It starts by showing only what needs you:
- The user message & final assistant message are the only messages shown in the main content area.  Most of the time, seeing the tool calls & other events are unnecessary.  You can always open them by right clicking on the message and selecting turn details.
- Each session on the left sidebar shows the title, nothing else.  Details such as coding agent, directory you're in, date/time, etc. add clutter and are not useful most of the time.  Renaming the title is very easy to do and it can be multiline as well.  If you supply URLs, they will be linked as well so you can stuff things into it like issue/PR URLs, etc.
- Pinning sessions will put them at the top of the list, and once you're done, unpin and they will eventually float down.  You can find them later on through find in history.
- Turn on **Settings → General → Pin a session when I send it a message** to pin a session when you send a message from the Mac, iPhone, Daylight or voice. This cancels any snooze without a wake-up alert. Prompts from crons, workflows, resumes and agents don't pin sessions or cancel snoozes.
- Quitting while agents are working stops them and marks their sessions **Interrupted**. Click **Resume interrupted sessions** above the session list to send each one `resume`. Turn on **Settings → General → Resume interrupted sessions when Birdsong opens** to do that by itself the next time Birdsong opens; the quit warning then says they will resume. It's off by default.
- Choose **Snooze…** from a session's right-click menu on desktop or long-press menu on iOS and Daylight. The time picker starts 24 hours ahead. **1 day**, **1 week** and **1 month** set it that far from today, keeping its time. On desktop, click the day or time already selected to accept it. Snoozed sessions stay in **Snoozed**, between **Pinned** and **Recent**, and are protected from automatic archival. When a snooze ends, Birdsong moves the session to **Pinned**, adds a "⏰ Back from snooze" notice with a link to the PR or issue it waited for, marks it unread, and plays the finished sound and sends the phone alert a finished turn would. The agent isn't prompted; use a [workflow](#workflows) to carry on by itself after a wait. An expired timer wakes the next time the desktop app opens if it was closed. To bring it back early, choose **Pin**. Agents can use `snooze_session`.
- A session has one snooze. A snoozed row shows what it waits for. **Edit Snooze…** shows it: **×** cancels it and pins the session, and snoozing again replaces it. **Pin** also cancels it. Agents can use `cancel_snooze`, and `list_sessions` shows each session's snooze.
- Choose which snooze types appear in **Settings → Scheduling → Snoozes**. Each type has a checkbox, and you drag to reorder. The first enabled type is the default in the Snooze dialog, the PR link menus and the workflow editor. Turning a type off removes it from all three apps and from MCP, but existing snoozes and workflows that use it keep working. **I wake it** and **another session finishes** are marked as unavailable in workflows. Every type is on by default. **Reset to Defaults** restores the default order and checkboxes. Agents call `list_snooze_types`, then pass `type` and `inputs` to `snooze_session`, such as `{ "type": "github.approval", "inputs": { "url": "…" } }`. The older `at`, `inMinutes`, `pullRequestUrl` and similar arguments still work for enabled types.
- **Snooze until** defaults to **a specific time** unless you reorder the types. **Group Name** starts with **Review** and remembers the last group you used on that device. The rail's **…** menu shows **Wake snoozed group** when there is one group, or **Wake snoozed groups** with a choice of groups when there are several. Waking a group pins its sessions. Agents snooze in a group with type `manual` and call `wake_snooze_group` to wake it.
- On desktop, iOS, and Daylight, the same **Snooze…** dialog can wait until **GitHub PR checks finish**. Choose a GitHub PR linked in the session or paste its URL. Use **Open URL** to check the PR in your browser before snoozing. Or right-click (desktop) or long-press (iOS and Daylight) a PR link under the session title or in the chat, and pick from **Snooze until** to snooze the session on that PR right away, replacing any snooze it has. Birdsong uses the signed-in GitHub CLI to check the latest commit about once a minute. The notice reports the result, including when the PR closes or no checks appear after five minutes. Its type is `github.checks`.
- The GitHub snoozes also work with GitHub Enterprise, both `yourco.ghe.com` and your own server. Run `gh auth login --hostname <server>` once in a terminal. Birdsong then finds that server's PR links in the chat and offers **Snooze until** on its PR and issue links, on desktop, iOS and Daylight. A link from a server you aren't signed in to shows that command instead. If the server can't be reached, such as when a VPN is off, the snooze keeps trying.
- Choose **GitHub PR is approved** to wait for review approval. The desktop checks when you set the snooze, when Birdsong opens or the Mac wakes, and about every five minutes while running. A PR that closes or merges also ends the snooze. Its type is `github.approval`.
- Choose **GitHub PR is merged/closed** to wait until a PR merges or closes, such as to clean up or start dependent work. The desktop checks about once a minute. The notice reads "✅ Back from snooze: PR merged owner/repo#12" or "⏰ Back from snooze: PR closed owner/repo#12". Its type is `github.merge`.
- Choose **GitHub PR checks & comments resolved** to hand a PR back to its agent until it is clean. Birdsong waits for checks on the latest commit, then looks for unresolved review threads. If checks failed or threads are open, it adds a "🔁 Round 1 of 5" line and prompts the session to fix the failed checks, fix or answer each thread, resolve it and push. When that turn ends, it waits for checks again. The session stays in **Snoozed** the whole time, and its row reads "Fixing checks & comments on owner/repo#12 · round 1 of 5" while the agent works. Fix turns don't mark the session unread, play the sound or send an alert; questions and approval requests still do. It wakes with "✅ Back from snooze: checks & comments resolved on owner/repo#12" once checks pass with no open threads, or earlier when the PR merges or closes, you stop a fix turn, it fails, or five rounds leave something open. Plain PR comments can't be resolved, so they don't count. It isn't offered in workflows. Its type is `github.checksAndComments`.
- Choose **GitHub commit status changes** to wait until the combined commit status on a PR's merge commit leaves pending, such as when a stage deploy finishes. Check runs stay out of it. The desktop checks about once a minute. The notice reads "✅ Back from snooze: commit status succeeded on owner/repo#12" or "❌ Back from snooze: commit status failed on owner/repo#12". A merge commit with no commit statuses ends the snooze after five minutes. Its type is `github.commitStatus`.
- Choose **GitHub issue changes** and paste an issue's URL, or right-click (desktop) or long-press (iOS and Daylight) an issue link in the chat and pick it from **Snooze until**, to come back when anything on it changes: a comment, an edit, a label, an assignee, a mention from a commit, issue or PR, or closing or reopening. Reactions and new subscribers don't count. The desktop checks about once a minute, and changes made while Birdsong was closed wake the session when it opens. The notice says what changed, such as "✅ Back from snooze: owner/repo#12 changed: comment by alice, labeled bug". It isn't offered in workflows. Its type is `github.issue`.
- Choose **another session finishes** to come back to one session when another is done: pick a running session to wait for. The snooze ends once that session has finished its running and queued turns, with no usage-limit resume pending and no turn interrupted by quitting. The notice says how it ended, such as "✅ Back from snooze: Fix login finished". If that session stops, fails or is closed, the snooze still ends and says so. If that session is already idle when the snooze is set, it ends at once. Its type is `session`.
- Choose **Continue with** from a session's right-click menu on desktop, long-press menu on iOS and Daylight, or the chat's **…** menu on iOS to move it to another agent, e.g. when Claude Code hits its usage limit. The session stays where it is with its title, pin, draft and history. The old agent stops and a "Continued with …" line marks the switch. Your next prompt brings the new agent a brief of the work so far, built from Birdsong's saved transcript (click **Brief** on the line to read it). Forking from a message before the switch forks the agent that wrote it.
- When Antigravity, Claude Code, Codex or Muse Code hits its usage limit, Birdsong continues the session once the limit resets. The composer says when, with **Cancel** beside it.
- Turn on **Settings → Agent → Auto continue** to switch agents instead of waiting. It's off by default. The session moves to the first agent checked in **Agent order** that is signed in and has quota left, gets the same brief as **Continue with**, and keeps working. A message the limit refused is sent again. The line in the chat says why, such as "Continued with Codex: Claude Code hit its usage limit". If that agent hits its limit too, the session moves on to the next. It waits for the reset instead when no checked agent is free or the limit resets within 10 minutes, and it doesn't switch back afterwards. OpenCode's free limit also triggers it. Crons and workflows switch too; Home always waits, since its chat follows the agent in Settings.
- [Home](#home) is one session that stays above the pinned ones, pointed at a folder you choose in Settings. I use it for a personal repo: todos, notes, and the rest of life that isn't a coding project. Command/Control + 1 opens Home's chat and Command/Control + 2 opens Home's file explorer. Press the same shortcut again to go back to the session you were on.
- Send a message while an agent is working to steer the running turn. Antigravity, Claude Code, Codex, Copilot (CLI 1.0.125 or later), Devin, Grok Build, OpenCode and Pi support steering. Pi picks up steering after the current tool calls finish. Grok Build queues its slash commands for the next turn. Kilo, Mistral Vibe and Muse Code queue follow-ups until the current turn finishes.
- Type `!` as the first character in the composer (on the Mac, iOS and Daylight) to switch it to shell mode: Send runs the rest as a shell command on the Mac in the session's folder, with no terminal or input, and shows the output as its own turn. It runs alongside the agent instead of steering it, and the agent sees the command and its output with your next prompt. Stop ends running commands first; press it again to stop the agent.
- Unsent composer drafts are saved per session and sync between desktop, iPhone, and Daylight. The last save the desktop receives wins. Mobile edits made offline sync when the client reconnects.
- Leave yourself a todo with **Create as Todo** in **New Session** (on the Mac, iOS and Daylight): click the arrow on **Create**, or hold **Create** on iOS and Daylight. Your message becomes the session's title and stays in its chat marked **Not sent**, and no agent starts. When you want an agent on it, send any message: the agent gets the todo along with it.
- Closing **New Session** without creating a session keeps its prompt for the next time you open it, even after a restart. Each device keeps its own.
- After a turn, Claude Code and Codex predict your next prompt, and Birdsong puts it in the empty composer (on the Mac, iOS and Daylight). Send it as is, edit it, or type over it. Turn it off in **Settings**.
- By default Birdsong approves every tool call agents ask permission for (YOLO mode). In **Settings** → **Agent**, set **When an agent asks to run a tool or edit a file** to **Ask me** to answer each one yourself: the session shows a **Needs approval** bar above the composer with the command or files and the agent's own choices (such as **Allow once**, **Always allow** and **Reject**) on the Mac, iOS and Daylight, its row in the session list gets a **!** mark, and a Mac notification and phone alert say it is waiting. When voice is on that session, it reads the request out and takes your spoken choice. The answer is noted in the transcript; Stop cancels the request. Agents also follow their own settings, so Claude Code in its default **auto** mode asks rarely.
- Agents can stop and ask you a question when **Settings** → **Agent** → **Let agents use AskUserQuestion tool** is on (off by default). Claude then uses its question tool. Grok asks even with the setting off. Codex’s async questions stay open after its turn ends. Answer or skip in the card above the composer on the Mac, iOS and Daylight. The card shows one question per step and offers **Other…** when the agent takes your own words. On the Mac, Up and Down move between options and **Other…**, Enter picks the focused option, and 1–9 pick numbered options directly. Enter in **Other…** accepts a typed answer. Its row in the session list gets a **?** mark, and a Mac notification and phone alert say it is waiting. Sending a message instead skips the question, and cron sessions skip questions on their own. The answer is noted in the transcript; Stop cancels the question. When voice is on that session, it reads the question out and takes your spoken answer. Open sessions pick up a change to the setting when their agent restarts.
- Zen mode hides the message type & timestamps.  It's on by default.  You can always turn it off to see those details as needed with Command/Control + /.
- You can control your sessions through an iOS app, or an Android app built for the Daylight DC-1 tablet.
- Best paired with [beaver](https://github.com/khooeee/beaver/)

There are also orchestration features:
- Sessions can drive each other: create other sessions, rename them, send prompts to them, and wait for & read their replies.  In other words, pretty much everything session-specific aside from forking.  This can lead to very useful parallelization strategies (e.g. reading GitHub issues & implementing them in parallel).  Every session gets these as tools from Birdsong's own MCP server, so it works the same for Claude Code, Codex, Grok Build, Pi, Antigravity, Devin, Copilot, OpenCode, Mistral Vibe, Kilo & Muse Code.
- Drag installed agents in **Settings → Agent** to set their order. Usage, Agent Health, New Session and Continue with follow it on the Mac, iPhone and Daylight, and so does the Home agent menu on the Mac. The order is edited on the Mac. Agents that are not installed stay at the end, and a new agent shows there until you move it. While **Auto continue** is on, each agent has a checkbox for whether sessions may switch to it. All start checked. **Reset to Defaults** restores the original order and checkboxes.
- Talk to the agent in a session by clicking the waveform at the top right. On Mac, iPhone and Daylight, Birdsong sends your transcribed prompts to that session and reads its replies, questions, approval requests and errors aloud. Other sessions still play the usual completion sound. Voice follows the session you open: switch to another one and voice moves there, with the mic still muted if it was. Voice on your iPhone, Daylight or [another computer](#another-computer) follows the session open there, not the one on the Mac.
  - Add your Inworld API key in **Settings → Voice** on the Mac. Birdsong uses Inworld for transcription and speech synthesis. Click **Browse voices** to search Inworld’s voices and any you cloned or designed.
  - Filter by gender, language, age, or tags. Click a tag on a voice to filter by it. Use the play button to hear a sample without changing your selection. Choose a row and click **Select voice**, or use the arrow keys and Enter. **Save** applies the voice immediately, even mid-call.
  - Set the transcription language and add up to 20 names and terms under **Vocabulary** to help with recognition on the next call.
  - Say “stop” to interrupt the current task. Say “stop listening” or press the mic beside the waveform to mute. The agent keeps working and you’ll still hear replies. Press the mic again to resume listening. Press the waveform again to end the call.

## Install (macOS)

Download `Birdsong-*-arm64.dmg` from the latest [GitHub Release](../../releases). Apple Silicon (M1 onwards) only.

Open the `.dmg`, drag **Birdsong** into Applications, then launch it.

Notarized releases use the standard macOS first-open confirmation. If macOS blocks an older, ad-hoc-signed release, open **System Settings** → **Privacy & Security** and click **Open Anyway**.

## Install (Ubuntu)

Releases are for macOS only. On Ubuntu, run Birdsong from a clone:

```bash
git clone https://github.com/khooeee/birdsong.git
cd birdsong
npm install
npm start
```

## Prerequisites

At least one agent CLI installed and authenticated. The Claude Code, Codex, and Pi ACP adapters ship with the app, but every agent runs on your own installed CLI. Those bundled adapters need **Node.js 22.12+** on `PATH` (Pi needs 22.19+); Grok Build, Antigravity, Devin, Copilot, OpenCode, Mistral Vibe, Kilo and Muse Code do not.

- **Antigravity**: Antigravity CLI `agy` on `PATH` and a Google sign-in, from running `agy` once or `agy acp --login`
- **Claude Code**: `claude` on `PATH` (e.g. `brew install --cask claude-code`) and Claude login or `ANTHROPIC_API_KEY`
- **Codex**: `codex` on `PATH` (e.g. `brew install --cask codex`) and Codex/ChatGPT login or `OPENAI_API_KEY` / `CODEX_API_KEY`
- **Copilot**: GitHub Copilot CLI `copilot` on `PATH` (e.g. `brew install --cask copilot-cli`) and `copilot login`
- **Devin**: Devin CLI `devin` on `PATH` (e.g. `brew install --cask devin-cli`) and `devin auth login`, or `WINDSURF_API_KEY`
- **Grok Build** requires the Grok Build 2.x CLI and `grok login`. Birdsong starts the agent with `grok acp`. [Grok Build installation guide](https://docs.grok.com/build/whats-new)
- **Kilo**: Kilo CLI `kilo` on `PATH` (e.g. `npm install -g @kilocode/cli`) and `kilo auth login` for anything beyond Kilo Gateway's free models
- **Mistral Vibe**: `vibe-acp` on `PATH`, installed with Vibe (e.g. `uv tool install mistral-vibe`), and a sign-in from running `vibe` once, or `MISTRAL_API_KEY`
- **Muse Code**: Meta's `muse` on `PATH` (typically `~/.local/bin/muse`) and `muse login`. Birdsong runs it with its shell sandbox off and, unless **Agent permissions** is set to **Ask me**, every session in its **Allow all** approval mode
- **OpenCode**: OpenCode CLI `opencode` on `PATH` (e.g. `brew install opencode`) and `opencode auth login` for any provider beyond its free models
- **Pi**: `pi` v0.99.0 or later on `PATH` via `npm install -g --ignore-scripts @earendil-works/pi-coding-agent`. Birdsong titles a new Pi session with one short extra request to the session's model

`PATH` here means your terminal's `PATH`. On startup Birdsong runs your login shell once (`$SHELL -i -l`), so agents get the same environment as a new terminal window, even when you open the app from the Dock. While it runs, `BIRDSONG_RESOLVING_SHELL_ENV=1` is set, so your rc files can skip slow steps. If the shell fails or takes more than 10 seconds, agents use Birdsong's own environment plus common bin dirs. After editing rc files, restart Birdsong.

Install coding agents on Mac:

```sh
brew install antigravity-cli claude-code codex copilot-cli devin-cli grok-build mistral-vibe muse-code opencode
npm -g install @kilocode/cli @earendil-works/pi-coding-agent
```

Install coding agents on Ubuntu:

```sh
npm install -g @openai/codex @github/copilot @kilocode/cli @earendil-works/pi-coding-agent

curl -fsSL https://antigravity.google/cli/install.sh | bash
curl -fsSL https://claude.ai/install.sh | bash
curl -fsSL https://cli.devin.ai/install.sh | bash
curl -fsSL https://x.ai/cli/unified/install.sh | bash
curl -LsSf https://mistral.ai/vibe/install.sh | bash
curl -fsSL https://dev.meta.ai/install.sh | bash
curl -fsSL https://opencode.ai/v2/install | bash
```

Login:

```sh
agy

claude

codex

copilot # will use gh credentials if available

devin

grok

kilo

vibe

muse

opencode

pi
```

## Develop

```bash
npm install
npm start
```

`npm start` builds the main process and a bundled renderer once, and doesn't watch the source. To pick up code changes, stop it with Ctrl+C and run it again. On a Mac it asks for its own permissions, such as the microphone and Bluetooth, instead of using the terminal's.

On macOS, Birdsong stores data in `~/Library/Application Support/Birdsong/`. On Ubuntu, it uses `~/.config/Birdsong/`. The `settings/` subdirectory holds `birdsong.json`, `theme.json`, `keybindings.json`, `mcp.json`, `crons.json`, and `workflows.json`. Session data lives in `sessions/`, and the local control endpoint is published in `~/.birdsong/control.json`. To open one session's data folder, hold Option (Alt on Ubuntu) while you right-click it in the session list and choose **Open Session Data Folder**.

In **Settings → Theme**, choose a preset or edit the Light and Dark palettes. Birdsong saves the mode, selected preset, and custom colors in `theme.json`.

Birdsong stores pane layout, recent folders, Home setup, and the session list in `ephemeral.json` in the data directory. To copy preferences between computers, close Birdsong on the destination and copy `settings/` into its Birdsong data directory. Cron working folders can still refer to the original computer. Imported credentials live in separate encrypted files.

## Home

Set the folder and agent in **Settings → Home**. A blank folder turns Home off. Birdsong never creates the folder or writes into it, so whatever you keep there (a git repo or not) is yours to edit.

The row has a house icon and stays at the top while you scroll or filter. On iOS it is the top row, and its long-press menu does not offer Unpin.

- **Cmd/Ctrl+1** opens Home in Sessions. From there it switches back to the session you were on.
- **Cmd/Ctrl+2** opens Home's file explorer. From there it switches back to that session's files.
- The two swap between each other on Home: Cmd/Ctrl+2 from Home's chat opens its files, and Cmd/Ctrl+1 from Home's files opens its chat.
- Both are in the Session menu.
- On macOS, files opened with Birdsong from Finder (**Open With** or a drop on the Dock icon) or with the [`birdsong` command](#open-files-from-the-terminal) open as tabs in Home's file explorer. If Home is off, Birdsong asks you to set a Home folder first.
- Home can't be closed or unpinned. Right-click it (long-press on iOS and Android) and choose **Start Fresh** to open a new, empty chat; Find in History still has the old one. If a turn is running, Birdsong asks before it stops the turn.
- Home can be snoozed like any session, but it stays at the top: when a snooze ends it gets the notice without moving. Choose **Cancel Snooze** to drop every pending one.
- Saving a new folder or agent starts a new Home chat right away. If a turn is running, Birdsong asks before it stops the turn.
- If the folder goes missing, the row stays and shows the error.
- Other sessions can see which session is Home, so "add milk to my todo" can be sent there; for voice, turn it on in Home itself. Forks of Home are ordinary sessions.

## Open files from the terminal

On macOS, `birdsong` opens files as tabs in Home's file explorer, and `bs` is a shorter name for it. If Birdsong isn't running, the installed app starts. The command needs Node.js on `PATH`.

Install it once with **Settings → Terminal → Install Command Line Tool**. It links both names into the first of `~/.local/bin`, `~/bin` and `/opt/homebrew/bin` that is on your `PATH` and writable, or else into `/usr/local/bin`, which asks for your password. It never replaces another command with the same name. Then:

```bash
birdsong notes.md src/main.ts
bs notes.md
```

The links point at the Birdsong that installed them. From source, that is your checkout, and you start Birdsong yourself.

## Crons

Open **Settings → Scheduling → Crons** on desktop to schedule a prompt or a saved workflow. Choose **New session** to start a fresh background session each time, or **Home session** to send a prompt to Home, starting Home in the background if needed. Changes apply when saved. The list shows each enabled cron's next run, soonest first, with disabled crons at the bottom.

Click **Run now** on a cron to run it right away, even if it's disabled. The run works like a scheduled one and doesn't change the schedule. Settings stays open, and **Open session** takes you to the run. If it can't start, the reason shows on the cron instead of as a notification.

For a new session, you can pick a **Model**, **Effort** and, for models that have one, **Speed** for each cron, or leave any on **Agent default**. With a workflow, they apply to the session it starts in; steps that open their own session use their own. If the agent no longer offers the model or effort, the run fails with a notification instead of using another model. A speed it no longer offers is ignored.

To schedule a [workflow](#workflows), select **New session**, pick a **Workflow** and optionally enter input for `{{input}}`. Each run uses the latest saved workflow, even if an earlier run is still active, snoozed or awaiting approval. Scheduled sessions skip agent questions, including in delegated steps. Workflow approvals still wait for your decision.

If a scheduled run can't start (for example, the workflow was renamed, the folder is missing or Home is off), Birdsong notifies you on the Mac and paired phones and tablets. You can also edit `settings/crons.json` directly.

```json
{
  "crons": [
    {
      "title": "Standup YYYY-MM-DD",
      "agent": "claude",
      "cron": "0 9 * * 1-5",
      "cwd": "~/code/my-project",
      "prompt": "Summarize yesterday's commits.",
      "enabled": true,
      "pin": false
    },
    {
      "agent": "codex",
      "cron": "0 10 * * 1",
      "cwd": "~/code/my-project",
      "workflow": "Weekly review",
      "prompt": "Focus on open pull requests.",
      "enabled": true
    },
    {
      "target": "home",
      "cron": "0 17 * * *",
      "prompt": "Sweep today's notes into my todo list.",
      "enabled": true
    }
  ]
}
```

- `target` is `new` (the default) or `home`. A `home` cron uses Home's folder and agent from Settings. It takes a prompt only and has no `workflow`, `title`, `agent`, `modelValue`, `effortValue`, `speedValue`, `cwd` or `pin`.
- `workflow` is a saved workflow name, matched without regard to case. Update the cron if you rename the workflow. The `birdsong` MCP server must be on.
- `prompt` is optional workflow input. Without a workflow, a prompt is required.
- `cron` is a standard 5-field expression in local time: `minute hour day-of-month month day-of-week` (e.g. `*/15 * * * *` is every 15 minutes, `0 9 * * 1-5` is 9:00 on weekdays). Numbers, `*`, ranges, steps and lists are supported; names like `MON` are not.
- `agent` (new-session crons) is one of `claude`, `codex`, `grok`, `pi`, `antigravity`, `devin`, `copilot`, `opencode`, `vibe`, `kilo` or `muse`.
- `modelValue`, `effortValue` and `speedValue` (new-session crons) are the agent's own names for a model, effort and speed, as saved by the pickers. Leave any out for the agent's default.
- `enabled` must be `true` to run; a missing `enabled` is off.
- `pin: true` pins each run's new session; a missing `pin` leaves it unpinned.
- `title` is the new session's optional title. `YYYY-MM-DD`, `HH:MM` and `H:MM` in it become the run's local date and 24-hour time. Without a title, the cron list and failure alerts use the workflow name or the first line of the prompt.
- Crons only run while Birdsong is open, or all the time on [`birdsong-server`](#birdsong-without-a-window). Runs missed while the app was closed or the computer was asleep are skipped.
- When a run fails and macOS can't show a native notification, Birdsong shows a small popup in the top-right corner instead. It stays until you click it (opens the session) or dismiss it, and never takes focus.

## Workflows

A workflow sends an agent one prompt after another, with snoozes, branches and loops. Create and edit workflows in **Settings → Scheduling → Workflows** on the desktop app. They are saved in `settings/workflows.json`. To run one, choose **Run Workflow…** from an open session's right-click menu on desktop or long-press menu on iOS and Daylight, pick a workflow and optionally enter input. The first step goes to that session's agent, after any turn in progress. A session runs one workflow at a time, so the item is unavailable while one is running.

Choose **Add step** to start. Select a step in the diagram to edit it. Hover over a connector to insert a step, or drag a handle to reorder steps. To loop over existing steps, add a **Repeat** and drag them into it. A Repeat can hold an If, and an If can hold a Repeat, but a group inside a group holds only prompts and snoozes. **Ungroup** keeps a group's steps in place. **Save workflow** saves the whole diagram independently of the other settings.

Choose **Export** beside a workflow to save it as a JSON file. The file includes the full prompt text and step settings. **Import workflow** opens one file as a new workflow for review. If the name is already taken, Birdsong suggests a name like `Ship Feature (2)`. Choose **Save workflow** to add it or **Cancel** to leave the list unchanged.

A workflow has four kinds of step:

- **Prompt** runs in the workflow's session, or in a new session of any agent. For a new session, you can pick a model, effort and speed for that step or leave any on **Agent default**. Clear **Pin new session** to start it in **Recent**. `{{input}}` is the input from Run Workflow… or the cron, and `{{previous}}` is the last step's result. The agent ends the step by calling Birdsong's `finish_step` tool, so ending a turn to ask you something or to snooze doesn't move the workflow on. With **Require user approval before continuing**, Birdsong shows the submitted result on Mac, iOS, Daylight and voice. **Approve** advances the workflow. **Request changes** asks the agent to revise the same step and submit it again. Put work that needs approval, such as merging a pull request, in the step after the approval.
- **Snooze** pauses the session for a set number of minutes or until a GitHub condition is met. Under **Snooze until**, choose **GitHub PR checks finish**, **GitHub PR is approved**, **GitHub PR is merged/closed**, **GitHub commit status changes**, or **some time passes**. Only types enabled in **Settings → Scheduling → Snoozes** are offered, in that order. A saved step whose type was turned off still runs and shows it as disabled. The workflow watches the last PR named in a step result, falling back to the last PR mentioned in the session. It replaces any snooze the session has, and snoozing the session again or cancelling its snooze pauses the workflow.
- **If** runs the steps inside it when the last outcome matches any of the ones you check. Outcomes come from prompts, where you list them under **Ends as** and the agent picks one, and from snoozes, such as `passed` or `failed`. Inside a Repeat, an If can also match what a later step in the loop ended as in the round before.
- **Repeat** runs the steps inside it until one ends as any of the outcomes you check, then leaves the loop right away. If that doesn't happen within its limit, the workflow pauses. It also pauses when a round would run no step because none of the Ifs in it match. **Retry** starts the loop over, and **Skip** moves past it.

A bar above the composer shows the current step. Tap it to see completed steps and their outcomes. On iOS and Daylight, this also reveals the controls. **Open Session** takes you to the agent doing a delegated step. **Skip** advances to the next step unless the current one requires approval. **Retry** runs the step again when the agent has stopped or something failed. **Stop Workflow** (**Stop** on desktop) ends the run and lets the current turn finish.

A run continues after a restart. Editing a workflow doesn't change runs already going, and closing the session ends its run. Workflows need the session's `birdsong` MCP server on.

## MCP servers

Sessions get the MCP servers you list in **Settings** → **MCP**, whichever agent they run:

```json
{
  "mcpServers": {
    "playwright": { "command": "npx", "args": ["-y", "@playwright/mcp"] },
    "tracker": {
      "url": "https://example.com/mcp",
      "headers": { "Authorization": "Bearer ${TRACKER_TOKEN}" }
    }
  }
}
```

- A server has either `command` (with optional `args` and `env`) or `url` (streamable HTTP, with optional `headers`). SSE is not supported.
- Names use letters, digits, `_` and `-`. `birdsong` is taken by Birdsong's own server.
- **New Session** on the Mac, the iPhone and the Daylight tablet has a checkbox for each server, Birdsong's own included. Unchecked ones are left out of that session for good, including when it resumes, forks or continues with another agent. The Mac remembers the last choices from any of them: the next New Session starts with them, and so do sessions started by crons or other sessions. A server that can't run, such as one whose variable is not set, shows unchecked with the reason.
- `${VAR}` and `${VAR:-default}` read your terminal's environment. Use them for secrets: Claude Code's servers go on its command line, where other users of the computer could read a plain value. A server whose variable is not set is skipped; Settings says which.
- Saving applies to new sessions. Open sessions get the change when they reconnect, e.g. after restarting Birdsong.
- If Codex or Pi has a server with the same name in its own config, that one is used.
- Servers that need OAuth don't work in every agent. Use a token header, or a stdio bridge such as `npx -y mcp-remote <url>`.
- A server that hangs while starting delays new Grok Build sessions by up to a minute.

The list is saved in `settings/mcp.json`, readable only by you. You can also edit the file directly and restart Birdsong to apply it.

## CPU and memory

The meter above the session list shows how much of the computer's CPU and memory is in use, on desktop, iPhone and Daylight. On desktop it is beside the computer's name, or below it when the session list is too narrow for both. 100% CPU means every core is busy. A window or phone connected to another computer shows that computer's numbers.

- CPU turns orange at 80% and red at 90%.
- On a Mac, memory turns orange or red with macOS's own memory pressure, not at a fixed percentage, because a Mac runs well with most of its memory in use. On Linux it follows the same 80% and 90% as CPU.
- On Daylight, orange is bold and red is bold on black.

Click or tap the meter to see which sessions use the most, then choose a session to open it. A session's numbers include everything its agent started, such as tests and builds. **Everything else** covers other apps, tools that detach from the agent that started them, such as the iOS Simulator, and commands that end between two readings. Memory that processes share counts for each of them, so the rows can add up to more than the total.

Birdsong reads the numbers only while a window or phone shows them.

## Usage

Choose **Usage** in the **…** menu right of **New Session**, below **Find in History**, or press **Cmd/Ctrl+Shift+U** on desktop, to see usage and limits for every installed agent, in the order from **Settings → Agent**. The shortcut is also in the View menu. On the iPhone and the Daylight tablet, it is in the **…** menu above the session list. Birdsong checks usage when you open **Usage**, every minute while it's visible, and when you choose **Refresh**. If a refresh is due when you return, it runs immediately. Each agent's numbers stay visible until its own CLI answers. A CLI may serve a cached reading.

Under each agent's name, Usage shows its login, from the same status command as **Agent Health**. Claude Code reports a range of dates when its login could expire, for example `Login expires in 25 days · Jan 15 – 18`. The countdown runs to the first one. Using Claude Code doesn't extend it, so sign in again on your Mac with `claude auth login` before you leave. The line turns orange within a week of expiry and red within a day, or bold on the Daylight tablet. Codex with a ChatGPT login and Grok Build show `Signed in · Renews automatically`, because they renew their own logins. Devin shows `Signed in · Doesn't expire`. Other agents show `Signed in · Expiry unknown`. An agent that reports it is logged out shows `Signed out`. Agents without a status command show no login line. Choose **Refresh** after signing in to check again.

Under **Claude Code**, choose **Manage resets** to check for and use limit resets in [Claude’s Usage settings](https://claude.ai/settings/usage). The link is always shown because Claude Code reports scheduled reset times but doesn't list unused resets.

Birdsong only runs each agent's own commands. It never reads stored credentials or calls an agent's private web endpoints.

| Agent | Source |
| --- | --- |
| Claude Code | Claude Code's account usage report, with a fallback to `claude -p /usage` (no model call) |
| Codex | `account/rateLimits/read` from `codex app-server` |
| Antigravity | `agy -p /quota` (no model call) |
| Kilo | `kilo profile --json` for the Kilo Gateway balance, and `kilo stats --models` for the last 7 days |
| Muse Code | `muse usage --json` for the plan's 5-hour and weekly windows |
| Grok Build | `grok usage --json` for the plan's usage limit |
| OpenCode | `opencode stats --json` for the last 7 days; its limits belong to the providers it signs in to |
| Copilot | Account quota from the headless Copilot CLI, with a fallback to [Copilot settings](https://github.com/settings/copilot) |
| Devin | Account quotas and extra usage balance from Devin CLI’s `/usage` panel, with a link to [Usage & limits](https://app.devin.ai/settings/usage) |
| Mistral Vibe | Monthly organization usage from `vibe-app-server` when the account can view it, with a fallback to [Vibe Code](https://chat.mistral.ai/code) → account → **Limits** |

Pi is not shown.

## Traces

Birdsong can send a trace of each agent turn to an OpenTelemetry server that accepts OTLP over HTTP. Put its address in **Settings** → **OpenTelemetry** → **OpenTelemetry server**, for example `http://127.0.0.1:4318`. It is empty by default, which sends nothing.

Each turn is an `invoke_agent` span with the agent, model and session id, and an `execute_tool` span under it for each tool call. A subagent's turns are nested under the turn that started it. Session errors are sent as logs on the turn they happened in. The names follow OpenTelemetry's [GenAI conventions](https://github.com/open-telemetry/semantic-conventions-genai), which are still in development and may change.

Prompts, replies, commands and file contents are never sent. An agent's error message is sent as it is.

## Agent Health

Choose **Agent Health** in the **…** menu right of **New Session** or from the View menu to see every agent's CLI on this computer, in the order from **Settings → Agent**. Birdsong shows installed and latest versions side by side, along with the install source and available updates, and says how many updates are available. It checks each CLI when the window opens or you click **Refresh**.

- **Latest version** comes from the install source or a known release feed. Birdsong shows when it cannot check or compare the versions.
- **Too old for Birdsong** replaces **Outdated** on the computer when Claude Code or Codex is older than Birdsong supports, with the version it needs. If a session fails to start or reopen on such a version, the error says so on every device and points here.
- The **Update** button appears when Birdsong confirms a newer version, or the installed one is too old, and it can install the update. It goes through whatever installed the CLI: `brew upgrade` for Homebrew, `npm install -g <package>@latest` for npm, `uv tool upgrade` for uv. Other installs use the CLI's own updater, such as `claude update` or `grok update`. Copilot always uses `copilot update`, since it replaces itself outside its Homebrew cask. Devin, Mistral Vibe and Muse Code have no updater that runs without a prompt, so they update only through a package manager. Updates run one at a time with no input. New sessions use the new version; open sessions keep the old one until they restart.
- On the iPhone and the Daylight, choose **Agent Health** in the rail's **…** menu to see the Mac's agents the same way. **Update** starts the update on the Mac, and the result comes back over a live connection, so you see how it went even if the phone locked while the update ran. An update started on any device shows as **Updating…** on the others.

## Another computer

Birdsong on one computer can show the sessions of Birdsong on another, such as a laptop showing the desktop at home. Each computer gets its own window, with its name in the title and above the session list. This computer's own window says **Local Instance** there. The agents, files and settings stay on the other computer.

1. On the computer with the sessions, open **Settings** → **Mobile** and turn on Tailscale or the local network, with the same steps as for the [iOS app](#ios-app). Copy the pairing link.
2. On this computer, open **… → Connect to Another Desktop…** at the bottom of the session list, paste the link and click **Connect**. Over Tailscale, both computers must be on your tailnet.

Connections are saved. Open, rename or delete them in the same dialog, or open them from the **Window** menu. You can have several windows open at once.

This computer's own window can be closed while another is open. Its sessions, crons and phone access keep running. Bring it back with **… → Show this Computer**, **Window → This Computer** or a click on one of its notifications. Birdsong reopens the windows you had open last time, and closing the last one quits it.

In another computer's window:

- Chat, files, diffs, find, snoozes, crons and workflows act on that computer. The window has its own open session, so it never changes what the other screen shows.
- The theme, keybindings, sound and window layout are this computer's. Copy, paste and links work here too.
- Folders and files are typed as paths or picked from recent folders, since the system's folder picker only sees this computer.
- The waveform talks to the session over there with this computer's microphone and speakers. It shows once the other computer has an Inworld key, and follows the session open in this window. Starting voice here stops it in this computer's other windows, and takes over any call on the other computer or a phone connected to it.
- **Mobile** and **Sandbox** settings and the Inworld key can only be changed on the other computer. The rest of **Settings → Voice** can be changed here.
- If the connection drops, the window keeps what it showed, says so and catches up once it is back.

Both computers need the same version of Birdsong. If they differ, the window says which versions they run.

## Birdsong without a window

`birdsong-server` runs Birdsong on a computer with no screen, or one you only reach from other devices. The iPhone and Daylight apps and [Birdsong on another computer](#another-computer) connect to it as they do to the desktop app. It runs on macOS and Ubuntu and needs **Node.js 22.16+** and your [agent CLIs](#prerequisites).

It runs from a clone of this repository:

```bash
git clone https://github.com/khooeee/birdsong.git && cd birdsong
npm ci
npm run server:build
npm link                          # adds the birdsong-server command
birdsong-server service install   # keep it running in the background
birdsong-server tailscale on      # or: birdsong-server local on
```

The last command shows a QR code and a pairing link for your devices. For Tailscale it also shows a `tailscale serve` command to run once. No other device can connect until you turn one of the two on.

To update, run `birdsong-server stop`, then `git pull && npm ci && npm run server:build`, then `birdsong-server service start`.

| Command | What it does |
| --- | --- |
| `birdsong-server` | Runs in this terminal until Ctrl+C, without the background service |
| `status` | Shows how it is set up |
| `pair` | Shows the QR codes and pairing links again |
| `tailscale on\|off`, `local on\|off` | Lets devices connect over Tailscale, or on the same network. `--port` changes the port |
| `new-link` | Replaces the pairing links. Every device is cut off, alerts included, until it pairs again |
| `key voice` | Asks for your Inworld API key, for voice |
| `key iphone <file.p8>`, `key android <file.json>` | Saves the key for [phone alerts](#alerts-when-a-turn-finishes). The iPhone's also needs `--key-id` and `--team-id` |
| `service install\|start\|remove` | Sets up the background service, starts it again after `stop`, or removes it |
| `stop` | Saves everything and stops |

- **Shared with the desktop app:** it opens the same sessions, settings, crons and paired devices as the desktop app on that computer. Only one of them runs at a time, so quit one before you start the other.
- **Restarts:** on Ubuntu the service starts with the computer. On a Mac it starts when you log in. Sessions that were working go on after `stop`, an update, a restart of the computer or most crashes. After a power cut or a forced kill they come back but wait for your next message.
- **Keys:** there is no unlocked keychain to use, so the voice and alert keys are in files only your account can read. Enter them once more even if the desktop app has them.
- **Settings:** change the rest from Birdsong on another computer, or edit the files in the data folder's `settings/` while the server is stopped.
- **Crons** always run on schedule there.

`npm run server` builds it and runs it in the terminal, without `npm link` or the service.

## iOS app

On first launch, **Try a Demo** opens sample sessions without a Mac or AI service. Send `summary` or edit the sample README in **Files** and check **Diff**. **Exit Demo** discards the changes. Choose **Allow Sharing & Continue** to pair or reconnect to a Mac. Review the [privacy policy](docs/ios-privacy.md) or withdraw permission under **… → Connect to Desktop → Privacy & AI**.

`ios/` is an iOS client that lets you interact with your sessions. It reaches the Mac in one of two ways, and you can turn on both:

- **Tailscale** works from anywhere. Birdsong listens on localhost, and `tailscale serve` publishes it to your [tailnet](https://tailscale.com) over HTTPS.
- **Local network** works without Tailscale while both devices are on the same network. See [Local network](#local-network).

Initial setup
1. For Tailscale, in the [Tailscale admin console](https://login.tailscale.com/admin/dns), turn on MagicDNS and HTTPS certificates.
2. Build the app on iOS: `brew install xcodegen`, then `npm run ios` and open `ios/Birdsong.xcodeproj`. The project syncs its source folder, so new Swift files need no regeneration; `npm install` sets up git hooks that regenerate it whenever a pull, merge or checkout changes `ios/project.yml`. To run on a device, create `ios/Config/Local.xcconfig` (gitignored) with `DEVELOPMENT_TEAM = <your team id>`. The default bundle id is `com.khooeee.birdsong`, which only that Apple team can sign. To use your own team, also set `PRODUCT_BUNDLE_IDENTIFIER = <your bundle id>` in that file. The share menu extension's id follows it, with `.share` added.

Birdsong desktop app
3. If using a MacBook, plug it in.
4. Keep lid open (unless an external display is connected).
5. In Birdsong desktop app, open **Settings** → **Mobile** and tick **Allow the mobile apps and other computers over Tailscale**. While it is ticked, Birdsong is listening on the Control API port, and the computer is plugged in, Birdsong stops the computer from sleeping when idle; the display still sleeps.
6. Run the provided command which should look similar to `tailscale serve --bg <port>`.
7. Click **Show QR Code** and scan it with **Scan QR Code** in the iOS app or the iPhone's Camera, then tap **Connect** in Birdsong. Or click **Copy** beside the pairing link and paste it into the iOS app. Either way the app fills in the Mac's name as the server name; change it if you like. The code holds the mobile token, so hide it before sharing your screen.

### Local network

1. In Birdsong desktop app, open **Settings** → **Mobile** and tick **Allow the mobile apps and other computers on the local network**. If macOS asks, allow Birdsong to accept incoming connections.
2. Under that checkbox, click **Show QR Code** and scan it with **Scan QR Code** in the iOS app or the iPhone's Camera, or copy the pairing link into the app. Tap **Connect**.
3. The iPhone asks once to find devices on your local network. Tap **Allow**, then **Connect** again if the first try failed.

This link is separate from the Tailscale one, so a Mac paired both ways appears twice under **Saved connections**, with "(local)" after its name here. Switch between them when you leave home, and rename or delete either with the buttons beside it. Alerts keep arriving either way.

The connection is always HTTPS. Birdsong makes its own certificate, and the pairing link carries its fingerprint, so the phone refuses any other computer. The link uses the Mac's network name, so it keeps working when the Mac's address changes; pair again if you rename the Mac. Guest networks that keep devices apart won't work. The port is 7443 and can be changed in **Settings** → **Mobile**, which also needs a new link.

### Turn details

Tap the chevron at the bottom right of a prompt or a reply, to see that turn's thoughts, tool calls, steers and subagents, live while it runs. The Mac also shows per-turn file diffs, images and subagent transcripts.

### Files on the iPhone

Tap the folder icon in a session to browse its working folders on the Mac. Tap a folder to open it and a file to edit it in a syntax-highlighted editor. **Save** writes it back. If the file changed on the Mac since you opened it, choose **Overwrite** or **Reload**. Leaving with unsaved edits asks first. Images open read-only; binary files and text over 2 MB don't open. In a `.json` file, the braces button has **Prettify** (2-space indents) and **Stringify** (one line). Only files inside the session's working folders are reachable.

### Diff on the iPhone

Tap the plus/minus icon in a session or press **Cmd+Shift+D** to review Git changes in the session's working repositories. Choose **All**, **Staged**, or **Unstaged**, then tap a file to open its unified diff. Use the patch menu to show full context. Pull down on the changed-file list to refresh.

### Images on the iPhone

Tap the paperclip left of the prompt field, then **Photo Library** (up to 5) or **Take Photo**. Each image is saved on the Mac like a desktop paste, and its path there goes into the prompt at the cursor, for the agent to read. Images are shrunk to 2048 pixels on the long edge; screenshots stay PNG and photos (including HEIC) become JPEG.

### Share from other apps on the iPhone

In any app's share menu, tap **Birdsong**. The first time, it may be at the end of the row of apps; tap **More** to move it forward. Send a link, selected text or up to 5 images to a session on the paired Mac, or pick **New Session** to start one with the agent and folder you used last. Add a note if you like. The session gets your note, then the link under its page title, the text as a quote, and the images' paths on the Mac, as the paperclip attaches them. The last session you shared to starts ticked. After **Send**, the sheet shows **Sent** and you're back in the app you shared from. If the Mac can't be reached, the sheet says so and offers **Try Again**; nothing is kept once it closes.

The share menu item is an app extension that installs with the app. Xcode's automatic signing registers its id, the app's plus `.share`, on the first build to a device. It reads the app's pairing through Keychain Sharing, which needs nothing in the developer portal.

### Find in History on the iPhone

Open **Find in History** from the **…** menu at the top right of the session list to search every past and active session stored on the Mac. Results stream by session with snippets and timestamps. It shows matches in messages; tap **Thoughts** or **Tools** under the search box to add the agent's thinking or its tool steps. If Birdsong is still indexing your history, **Show results now** searches the sessions indexed so far. Tapping a match reopens archived sessions on the rail without changing the Mac's active tab and scrolls to that turn.

### Alerts when a turn finishes

A finished turn alerts the phone when the app is in the background or the screen is locked. With the app open, the session list updates and there is no banner. The green unread dot is the desktop's: reading a session on either one clears it on both. Tapping the banner opens that session. The simulator cannot receive these.

The home screen icon's badge counts the unread sessions. It uses the same APNs key to stay current while the app is closed, including when you read a session on the Mac. To hide it, turn off **Badges** for Birdsong in the iPhone's notification settings.

1. In the [Apple developer portal](https://developer.apple.com/account/resources/identifiers/list), register the bundle id you sign (the default, or the one in `Local.xcconfig`) and enable **Push Notifications**. The key below has to belong to that same Apple team.
2. Under [Keys](https://developer.apple.com/account/resources/authkeys/list), create a key with **Apple Push Notifications service (APNs)**. Download the `.p8` (Apple allows this once) and note the **Key ID**. The **Team ID** is the same value as `DEVELOPMENT_TEAM`.
3. In Birdsong, open **Settings** → **Mobile**, fill in **APNs key ID** and **APNs team ID**, click **Choose Key File…** under **iPhone** to import the `.p8` (stored encrypted in app data; the original can be deleted), and click **Save**.
4. Run the app on a device from Xcode and allow notifications. The phone tells the Mac its bundle id, so the alert is sent to that app.

Xcode installs use Apple's sandbox gateway; shareable IPAs and TestFlight use the production one. The phone tells the Mac which it needs. If Apple asks for the key's environment, choose **Sandbox & Production** so one key covers both.

### External TestFlight

For phones outside your developer team, follow the [TestFlight upload and review guide](docs/ios-testflight.md). Run `npm run ios:ipa -- --testflight 2 --upload` with a fresh build number for each upload. Omit `--upload` to export locally.

### Install on another iPhone

A shareable IPA installs on any iPhone registered with your Apple developer team, without Xcode or Developer Mode on the phone.

1. Find the phone's UDID: connect it to a Mac, select it in Finder and click the line under its name until the UDID shows.
2. Add it under [Devices](https://developer.apple.com/account/resources/devices/list). Each team can register 100 iPhones a year. Do this before building; an IPA only installs on phones registered when it was made.
3. Run `npm run ios:ipa -- --method release-testing`. The IPA is written to `ios/build/ipa`.
4. Connect the phone to a Mac and drag the IPA onto it in Finder.

Without `--method`, the command makes a development IPA, which needs Developer Mode on the phone.

### Voice on the iPhone

Tap the waveform at the top right of a session to talk to its agent. Voice uses your Mac’s Inworld key and voice settings. Changing the voice on the Mac also changes it on an active call. Tap the mic beside the waveform to stop or resume listening, or say “stop listening” to stop.

Starting voice on the iPhone takes the call over from the Mac and keeps the conversation. The waveform in the session list marks the active session. Open another session and voice moves there; it stays put while you’re in the session list. The desktop waveform on the active session ends the call on either device.

Voice runs as an iOS call named after the session, so it shows in the Dynamic Island and on the Lock Screen. End or mute it there, in Control Center or with your AirPods; mute is the same as the mic beside the waveform. Moving voice to another session keeps the call and renames it. A phone call during voice offers **End & Accept**, with no hold. Voice calls stay out of the Phone app's Recents.

The phone streams microphone audio to the Mac and receives spoken replies over the same connection, even with the screen locked. If the call drops, the phone reconnects with the same mic state and the agent picks up where it left off.

### Reconnecting after a crash

With mobile access on, over Tailscale or the local network, Birdsong Desktop reopens automatically after a crash on macOS and Ubuntu, including when started with `npm start`. The phone reconnects with the same pairing. Check the last message before continuing an interrupted session. Birdsong restores saved sessions without resending the last prompt. Unsaved changes can be lost.

Quitting normally or turning off mobile access stops recovery. Birdsong tries up to three restarts in a row, resetting the count after a minute of stable operation. This requires the computer to stay awake and signed in. It cannot recover from a frozen process or a network outage. If an uncaught JavaScript error triggers a restart, Birdsong saves the latest error in `last-crash.log` in its data folder.

### Mobile connection and tokens

The phone uses the localhost control API, on a fixed port (8443 by default) that also serves Birdsong's MCP server to sessions. The Tailscale HTTPS port defaults to 8443 and can be changed in **Settings** → **Mobile**; Birdsong includes it in the suggested `tailscale serve` command. Unticking **Allow the mobile apps and other computers over Tailscale** blocks Tailscale requests, and unticking **Allow the mobile apps and other computers on the local network** stops listening there. With both off, automatic restarts stop too. Sessions keep their MCP tools. Tailscale Funnel (public internet) traffic is always refused. The mobile token stays the same across launches, and both apps and other computers share it. To revoke it, such as after losing a phone, click **Rotate Token** in **Settings** → **Mobile**. That disconnects every device, ends their voice calls and stops their alerts until you pair them again. Scripts on the Mac use a separate token from `~/.birdsong/control.json`, which is new every launch and refused from other devices; sessions have their own MCP keys. Neither is affected by rotating.

## Android app (Daylight DC-1)

`daylight-dc-1/` is an Android client built for the [Daylight DC-1](https://daylightcomputer.com) tablet (Android 13, grayscale display). It does what the iOS app does, voice included, with the session list and the transcript side by side in both orientations. It pairs with the same links and reaches the Mac the same ways.

Build and install
1. Install [Android Studio](https://developer.android.com/studio) (or the Android SDK with platform 37) and JDK 17 or later.
2. For alerts, add `google-services.json` first (see below). Without it the app still builds and works, without alerts.
3. `cd daylight-dc-1 && ./gradlew assembleDebug`
4. On the tablet, turn on USB debugging in Developer options and connect it by USB. Then run `adb install -r app/build/outputs/apk/debug/app-debug.apk`.
5. To connect over Tailscale, install it on the tablet and sign in to the same tailnet as the Mac. To connect on the same network instead, follow [Local network](#local-network) and paste the link into the app.
6. For Tailscale, follow steps 3–7 of the iOS setup on the Mac, then paste the link into the app. Opening a `birdsong://` link on the tablet also opens the app with the link filled in.

### Session list on the Daylight

Swipe left to hide the session list and right to bring it back, in Sessions, Files and Diff. The arrow buttons do the same. Start the swipe a little in from the edge of the screen, because Android's Back gesture starts at the edge. Swiping on a wide table scrolls the table, and text fields ignore the swipe.

### Files on the Daylight

The icons at the top of the rail switch the right pane between Sessions (**Ctrl+Shift+S**), Files (**Ctrl+Shift+E**), and Diff (**Ctrl+Shift+D**). Files shows the open session's working folders, then the file you pick in their place, which edits with syntax highlighting. **Save** or **Ctrl+S** writes it back, with the same conflict check as the iPhone. **Ctrl+2** opens Home's files. The back button or **Esc** returns to the folders, and the file's name there returns to it, with its unsaved edits, cursor and scroll kept. In a `.json` file, **Format** has **Prettify** and **Stringify**. Unsaved edits stay while you switch sessions or modes, until the app closes.

In **Diff**, choose **All**, **Staged**, or **Unstaged** and tap a file to review its patch. The refresh button reloads the changed-file list.

### Images on the Daylight

Tap the paperclip left of the prompt field, then **Photo…** to pick up to 5 images, or **Sketch…** to draw with the stylus or a finger. Once the stylus touches the page, fingers stop drawing, so a resting palm leaves no marks. **Attach** sends the drawing, cropped to what you drew, as a PNG. Each image is saved on the Mac like a desktop paste, and its path there is added to the end of the prompt, for the agent to read.

### Share from other apps on the Daylight

In any app's share menu, tap **Birdsong**. A window opens over that app with the same choices as on the iPhone: a link, selected text or up to 5 images, a note, and an existing session or **New Session**. Enter in the note sends. Once it's sent, "Sent to" and the session's name show briefly and you're back in the app. If the Mac can't be reached, the window says so and offers **Try Again**.

### Find in History on the Daylight

Open **Find in History** from the **…** menu in the rail's top bar to search every past and active session stored on the Mac. Results group by session with bolded match snippets. It shows matches in messages; tap **Thoughts** or **Tools** under the search box to add the agent's thinking or its tool steps. If Birdsong is still indexing your history, **Show results now** searches the sessions indexed so far. Tapping a match reopens archived sessions without shifting the Mac's focus and jumps to that turn.

### Voice on the Daylight

Tap the waveform at the top right of a session to talk to its agent. The tablet streams audio through your Mac and supports the same handover between devices and sessions as the iPhone. The first tap asks for the microphone. The button fills gray while connecting, then black when live. Dots appear while the agent thinks and a speaker appears while it speaks. A waveform marks the active voice session in the session list. Open another session and voice moves there. Audio plays on the speaker, or on a headset when one is connected. While voice is on, an ongoing notification keeps the call going with the screen off or another app in front, opens the session voice is on, and has **Stop**.

To try it in the emulator, run `adb reverse tcp:8443 tcp:8443` and pair with `birdsong://localhost:8443?token=<token>`. Take `<token>` from the link **Copy Pairing Link** gives you, not from `~/.birdsong/control.json`: `/devices` only accepts the mobile token, so the control token can't register the emulator for alerts.

### Alerts on Android

A finished turn alerts the tablet when the app is in the background or the screen is off. With the app open, the session list updates and there is no alert. Reading a session on the Mac takes its alert down. Tapping an alert opens that session. Alerts go through Firebase Cloud Messaging, which is free.

1. In the [Firebase console](https://console.firebase.google.com), create a project. Analytics is not needed.
2. Add an Android app with the package name `com.khooeee.birdsong`. Download its `google-services.json` into `daylight-dc-1/app/` (gitignored) and rebuild.
3. In the project's settings, under **Service accounts**, click **Generate new private key**. In Birdsong, open **Settings** → **Mobile** and, under **Push notifications** → **Android**, click **Choose Key File…** to import the JSON. It is stored encrypted in app data, so the original can be deleted.
4. Open the app and allow notifications. The tablet registers with the Mac it is paired to.

## History Management

It's likely you don't have to read this section ever, but it's here in case your app gets slow.

- If the session is slow due to a long transcript, you should just start a new session.
- By default, the session list is capped at 200 on app startup and whenever a session is created. You can change the cap via `settings.sessionListMax`. The oldest sessions are removed from the list but are still on disk. You can still find these sessions through "Find in History".
- Birdsong moves old sessions to the Trash when your history passes a limit in **Settings → General → History**: **Maximum size** (5 GB by default, counting sessions, their images and the search index) or **Remove sessions unused for** (2 years by default). It checks when it opens, once a day and when you save new limits, and starts with the sessions you used longest ago. A session counts as used when it gets a message or you open it. Sessions used in the last 30 days always stay, and so do Home and pinned, snoozed, unread, running or bookmarked sessions and ones with an unsent draft. Settings shows what the limits would remove before you save. Disk space is freed when you empty the Trash.
- To bring a removed session back, move its folder from the Trash to `~/Library/Application Support/Birdsong/sessions`, find it with Find in History and open it, so it counts as used again. Images only it used are in the Trash as separate files, and go back in the `images` folder beside `sessions`.
- If you're running out of disk space, lower those limits, or open `~/Library/Application Support/Birdsong/sessions` and archive/delete folders as you wish (folder names are prefixed with YYYY-MM-DD which is when those sessions started).  Keep in mind those sessions might still show up in your session list until you click them.  Only then will the app check its existence and remove it from the list if it doesn't exist anymore.  This was done to avoid extra checks in the app to maximize app performance.
- Find in History keeps its index in `search-index.db`, next to the `sessions` folder. It holds a copy of your messages' text, usually less than the sessions themselves take. Birdsong builds it the first time it opens, updates it at launch and when you search, and removes sessions whose folders you delete. It's safe to delete while Birdsong is closed; the next launch builds it again.

## Features

Speed optimizations:
- Pre-warmed session pool so time to first prompt is very fast
- Find in History looks matches up in an index of your sessions, on its own thread, so it stays fast with a large history and while agents run.

Niceties:
- Copy message, session, or individual code blocks as Markdown
- Preview Markdown files like how they would appear in GitHub
- The Dock icon's badge counts unread sessions, the same count as the iPhone's icon
- Use the dot beside **Filter sessions** (**Filter** on Daylight) to show only unread sessions. The open session stays listed until you switch to another session. Ctrl+Tab steps through the visible sessions. The unread filter resets when the app restarts.
- To tag a session, right-click it on desktop or long-press it on iOS and Daylight, then choose **Tag…**. Once a session has a tag, a tag button appears beside the session filter. Selecting several tags shows sessions with all of them, plus the open session. Tags ignore case. A session can have up to 12 tags, and forks keep them. Agents can set them with `create_session` and `update_session`.

## Shortcuts

Open **Settings → Keybindings** to find, change, clear, or reset shortcuts for Mac, iOS, Windows/Linux, and Android (Daylight). Each platform has its own column. **N/A** marks commands that the platform does not support. Android and iOS bindings update on paired devices when you save or when they reconnect. The combinations below are the Desktop defaults.

Birdsong saves overrides in `settings/keybindings.json`, grouped under `mac`, `desktop` (Windows/Linux), `daylight` (Android), and `ios`. Within each group, `null` clears a command and an omitted command uses its default. The iOS defaults are **⌘S** in the file editor and **⌘⇧D** anywhere in an open session.

### Global Shortcuts

**Cmd/Ctrl+Shift+S**: Select sessions mode

**Cmd/Ctrl+Shift+E**: Select files mode

**Cmd/Ctrl+Shift+D**: Select diff mode

**Cmd/Ctrl+Shift+U**: Open Usage

**Cmd/Ctrl+Shift+B**: Open or close the selected session's bookmarks, or jump straight to the only one. **Up/Down** moves between bookmarks and **Enter** jumps to one.

**Cmd/Ctrl+I**: Focus on prompt, including the New Session dialog's prompt

**Cmd/Ctrl+Shift+N**: Fork selected session

**Ctrl+Cmd+P / Ctrl+Alt+P**: Pin/unpin selected session

**Ctrl+Cmd+S** on Mac or **Ctrl+Alt+S** on Windows/Linux opens the Snooze dialog for the active session.

**Cmd/Ctrl+R**: Rename selected session

**Cmd/Ctrl+U**: Mark selected session as unread/read (not in Files mode, where the editor keeps it)

**Cmd+Left** (outside text fields) / **Alt+Left**: Go back to the previously selected session

**Cmd+Right** (outside text fields) / **Alt+Right**: Go forward through selected sessions

**Cmd/Ctrl+/**: Toggle zen mode

**Cmd/Ctrl+,**: Open settings

**Cmd/Ctrl+F** in Settings: Search across all Settings sections. Use Up/Down to select a match, Enter to jump to it, and Escape to dismiss search.

**Cmd/Ctrl+1**: Switch between Home's chat and the previous session

**Cmd/Ctrl+2**: Switch between Home's file explorer and the previous session's files

On Daylight, **Ctrl+=** enlarges text, **Ctrl+-** shrinks it and **Ctrl+0** resets it. The shortcuts and zoom buttons above the transcript resize text everywhere in the app, including Files, Diff, dialogs and menus. You can't change these shortcuts in Settings.

### Sessions mode

**Cmd/Ctrl+Shift+V**: Toggle voice in the current session, including while the composer is focused. On Windows/Linux, use **Ctrl+V** to paste while this shortcut is active.

**Ctrl+D**: Move a pinned or snoozed session to Recent, even with a draft in the composer. The session keeps its draft. Focus moves to the next session, or the previous one if there is no next session. The session's agent stops once it finishes working, which frees its memory, and starts again when you come back. It keeps running if it ever started a background command. Also works on Daylight, where it moves through the visible sessions.

**Cmd/Ctrl+F**: Find in current session

**Cmd/Ctrl+J**: Jump to the bottom of the transcript and follow new output, like the **↓** button that shows when you scroll up. A dot on the button means a message arrived since.

**Cmd/Ctrl+Shift+M**: Open or close the model list, with the cursor in its filter box. **Up/Down** moves through models and **Enter** picks one. Also works in the New Session dialog and the workflow editor.

**Cmd/Ctrl+Shift+T**: The same for the effort (thinking) level.

**Cmd/Ctrl+Shift+F**: Find in History (searches all sessions on disk). It shows matches in messages; **Thoughts** and **Tools** under the search box add the agent's thinking and its tool steps. Birdsong remembers your choice. If only hidden types match, **Enter** shows them for that search.

**Cmd/Ctrl+N**: New session

**Cmd/Ctrl+P**: Filter sessions by title, including Home

**Up/Down** moves focus through sessions. **Up** on the first row returns to the filter.

**Enter/Space** selects the focused session and keeps focus on its row. On the selected row, either key focuses the composer.

With one visible result, **Enter** selects it and keeps focus in the filter. When that result is already selected, **Enter** focuses the composer. Both shortcuts keep the filter text.

**Cmd/Ctrl+W**: Close selected session

**Escape**: Stop the agent or a `!` command while one is running, or a message still being sent. Otherwise it closes the find bar, then turn details.

**Ctrl+Tab**: Go to next visible tab

**Ctrl+Shift+Tab**: Go to previous visible tab

**/**: shows autocomplete of slash commands in the composer

### New Session dialog

Each installed agent is a radio button. Pick one with the pointer or the arrow keys.

**Cmd/Ctrl+Enter**: Create as Todo

### Files mode

**Cmd/Ctrl+F**: Find

**Cmd/Ctrl+G**: Find next

**Cmd/Ctrl+Shift+G**: Find previous

**Cmd/Ctrl+N**: New untitled file (saving it asks where)

**Cmd/Ctrl+O**: Open File

**Cmd/Ctrl+P**: Go to File (search files & folders)

**Cmd/Ctrl+S**: Save file

**Cmd/Ctrl+W**: Close file

**Ctrl+Tab**: Go to next open file

**Ctrl+Shift+Tab**: Go to previous open file

To give a folder in the tree its own place in Working Folders, right-click it and choose **Add Working Folder**.

In a `.json` file, **Prettify** above the editor indents it by 2 spaces and **Stringify** puts it on one line. Either is one undoable, unsaved edit.

### Diff mode

Review local Git changes in a GitHub-style Files changed view with a file tree, syntax and word highlights, unified/split layouts, and expandable context. Each working folder resolves to its repository or worktree; folders in the same repository share a group. Separate worktrees stay separate.

**All changes** compares HEAD with saved files on disk (`git diff HEAD`), **Staged** compares HEAD with the index (`git diff --cached`), and **Unstaged** compares the index with disk (`git diff`). All and Unstaged also show untracked, unignored files. Unsaved editor buffers are excluded. Repositories without commits compare against an empty tree.

Changes refresh automatically while the view is open and when the window regains focus. File collapse, selection, layout, and scroll position survive session/mode switches during the current app run. Open in Files opens the saved working file.

**Cmd/Ctrl+F** or **Cmd/Ctrl+P**: Filter changed files
