# Birdsong CoreS3 (Talk live)

A desk speakerphone for your Birdsong sessions on the M5Stack CoreS3. It shows one session at a time, starting with the first session in your sidebar, and connects to Birdsong on your Mac over Bluetooth, so it needs no Wi-Fi.

## Setup

1. Plug the CoreS3 into your Mac over USB-C and install its software:

```sh
cores3/flash.sh
```

2. In Birdsong, open **Settings → Mobile** and click **Pair CoreS3**.
3. When your Mac asks for a code, type the six digits on the CoreS3's screen.

Birdsong connects on its own from then on, whenever it is open and the CoreS3 is on and within Bluetooth range (about 10 m). After pairing, USB-C is only for power.

## Using it

- Tap the **up** and **down** arrows to go through your sessions, in the same order as Birdsong's sidebar. After the last one comes the first again. Your Mac keeps showing the session you have open there.
- Under the title is what the session is doing: **Working**, **Needs your answer**, **New reply** and so on.
- Tap **Talk** to start a live voice call with the session on screen. If it was waiting for an answer, it asks you again out loud.
- The arrows also work during a call: the call moves to the session you stop on, and stays muted if it was.
- During a call the screen shows **Listening**, **Thinking**, **Speaking** or **Muted**.
- Tap **Mute** / **Unmute**, **Interrupt** (while it speaks) or **Hang up**.
- The speaker and mics share one audio bus, so the mic pauses while the session speaks. Tap **Interrupt** to cut in.
- The screen dims when you step away. The first tap wakes it.

## If it won't pair or connect

- Turn on Bluetooth, and allow Birdsong in **System Settings → Privacy & Security → Bluetooth**.
- If this CoreS3 was paired before, remove **Birdsong CoreS3** in **System Settings → Bluetooth**, then pair again.
- If Birdsong says the CoreS3's software doesn't match, run `cores3/flash.sh` again. It keeps the pairing.

## How it works

- The link is encrypted, and only a Mac paired with the code on the screen can use it. The CoreS3 can see session titles and talk to your sessions, and nothing else in Birdsong.
- Audio is compressed to a quarter of its size (IMA ADPCM) to fit over Bluetooth: 16 kHz from the mic, 24 kHz to the speaker.
- Speech is made faster than it plays, so the Mac sends it about a second ahead of what the CoreS3 has played.
