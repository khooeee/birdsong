# Birdsong for Mira glasses

A Mira app that shows your Birdsong sessions on the glasses, lets you read the
latest reply, approve agent requests, answer multiple-choice questions and
dictate a prompt. The Mac app is unchanged: the phone companion talks to it
over Tailscale with the same pairing link as the iPhone app.

## How it fits together

- `src/lib.rs` — the glasses half (Rust, `miralib`). It only draws and handles
  taps, swipes and holds. It never sees the pairing token.
- `phone.html` — the phone companion. Paste the `birdsong://…` pairing link
  from Birdsong Settings. The token stays in memory only, so paste it again
  after reinstalling or restarting the app. It polls `GET /sessions` every
  15 seconds and sends the glasses small tab-separated messages.
- `preview.html` — a standalone browser preview with sample sessions. Open it
  in any browser; approvals there change nothing. Keys: ↑/↓ swipe, Enter tap,
  H hold.

Gestures on the glasses: swipe to move, tap to open or confirm, hold to
refresh, dictate or go back. Double tap leaves the app (the shell keeps it).

## Build and install

```sh
cargo install cargo-mira   # once
cd mira
cargo mira build           # writes target/mira/Birdsong.html
cargo mira check "target/mira/Birdsong.html"
```

Without `cargo mira setup` (wamrc, LLVM 18) the app is interpreted and slower;
that's fine for this app. On the phone: **Apps → Build your own app → Add
app → Choose file → Install**, then paste the pairing link.

## Limits and unknowns

- Only the first 8 sessions and the latest reply are shown; long replies are
  cut to fit the glasses' 64 KiB memory.
- Questions with typed (non-choice) answers are answered on the phone.
- Untested on real glasses yet: whether the companion keeps polling while the
  iPhone is locked, real battery use, and dictation accuracy. Test those first
  when the glasses arrive.
