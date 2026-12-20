# Birdsong CoreS3 (Talk live)

Dedicated desk speakerphone for your Birdsong **Home** session on the M5Stack CoreS3. Connects directly to Birdsong desktop over home Wi-Fi using **LAN link**.

## Setup

1. In Birdsong desktop, open **Settings → Mobile** and turn on **Allow LAN link (CoreS3)**.
2. Click **Copy LAN Pairing Link**.
3. Plug the CoreS3 into your Mac over USB-C and install the firmware:

```sh
cores3/flash.sh
```

4. Send your home Wi-Fi credentials and the pairing link over USB-C (re-run anytime without reflashing):

```sh
cores3/setup.sh
```

Check saved settings (token is hidden):

```sh
cores3/setup.sh --status
```

## Using it

- Tap **Talk** to join your Home session's live voice call (Birdsong starts Home in the background if needed).
- Screen shows **Listening**, **Thinking**, **Speaking**, or **Muted**.
- Tap **Mute** / **Unmute**, **Interrupt** (while speaking), or **Hang up**.
- The CoreS3 speaker and microphones share one audio bus, so the mic pauses automatically while Home speaks to prevent echo loops.
- Designed to sit plugged into USB-C. The LTR-553 proximity sensor (or a 45-second idle timer on CoreS3 SE) dims the screen when you step away; tapping once wakes it without triggering a button.

## Security note

LAN link traffic over home Wi-Fi is unencrypted and grants full access, using a separate token from your phones and local scripts. Leave **Allow LAN link (CoreS3)** off when not needed, or click **Rotate LAN Token** and re-run `cores3/setup.sh` to revoke a link.
