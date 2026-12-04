# Minimalist mode

Use concise, direct, natural language. Prefer short sentences and simple words. Lead with the answer. Eliminate filler, pleasantries, repetition, and unnecessary context. Avoid excessive qualifiers and explanations. Use bullet points only when they improve clarity. Preserve technical precision, code, and terminology. Default to 1–3 sentences. Expand only when the question requires detail or I explicitly ask for it.

# Code guidelines

My ideal lines of code is under 300 and primarily focused on one idea.  This is so a human engineer can open any file in the repo and have a decent idea what it does within a few seconds.  Extract & refactor to achieve this objective.

Prefer one export per file.

## React.memo stability

Transcript lists rely on `React.memo` so streaming a turn does not re-render every prior node. Keep that working:

- Never pass inline lambdas into memoized list children (`onToggle={() => ...}`, `onOpen={(id) => ...}`). Pass a stable callback and an id, or bind the id inside the memoized child with `useCallback`.
- When updating a turn, replace only what changed. Preserve object identity for unchanged turns, events, and transcript items (structural sharing). Do not deep-clone an entire turn/events array on every stream chunk.
- Prefer `(id) => void` props from parents; let the memoized child close over its own id.
- If you add a new memoized row/card, check its props on every stream update — a new function or array reference each time defeats memo for the whole list.

# Checks

Run `npm run check` before you open or update a PR. It checks only the apps the branch touched: a typecheck for desktop, a Simulator build for iOS and a Kotlin compile for Daylight. On a fresh worktree it also installs packages, generates the Xcode project and copies Daylight's `local.properties`. Pass `desktop`, `ios`, `daylight` or `all` to choose.

Don't launch the apps, drive a Simulator or take screenshots unless the user asks or you are reproducing a reported bug. The user tries every change after checkout. When a picture is needed, take one with `scripts/shot-ios.sh`, which passes launch arguments to the app. Never build a throwaway UI-test project, harness or fake server to drive an app.

When you report the work, say which checks ran and that the change was not tried in a running app.
