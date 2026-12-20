#!/bin/sh
# Send home Wi-Fi credentials and the Birdsong LAN pairing link to a CoreS3 over USB-C.
# Can be re-run anytime without reflashing the firmware.
set -eu
PATH="$PATH:/opt/homebrew/bin:/usr/local/bin"

PORT=""
SSID=""
PASSWORD=""
LINK=""
SHOW_STATUS=0

while [ $# -gt 0 ]; do
  case "$1" in
    --port) PORT=$2; shift 2 ;;
    --ssid) SSID=$2; shift 2 ;;
    --password) PASSWORD=$2; shift 2 ;;
    --link) LINK=$2; shift 2 ;;
    --status) SHOW_STATUS=1; shift ;;
    -h|--help)
      echo "Usage: cores3/setup.sh [--port /dev/cu.usbmodem*] [--ssid NAME] [--password PASS] [--link birdsong-lan://...] [--status]"
      exit 0
      ;;
    *) echo "Unknown option: $1" >&2; exit 2 ;;
  esac
done

if [ -z "$PORT" ]; then
  PORT=$(ls /dev/cu.usbmodem* 2>/dev/null | head -n 1 || true)
fi
if [ -z "$PORT" ]; then
  echo "No CoreS3 USB serial port found (/dev/cu.usbmodem*). Plug in the CoreS3 via USB-C or pass --port." >&2
  exit 1
fi

if [ "$SHOW_STATUS" = 0 ]; then
  if [ -z "$SSID" ]; then
    printf "Home Wi-Fi name (SSID): "
    IFS= read -r SSID
  fi
  if [ -z "$PASSWORD" ]; then
    printf "Home Wi-Fi password: "
    stty -echo
    IFS= read -r PASSWORD
    stty echo
    printf "\n"
  fi
  if [ -z "$LINK" ]; then
    printf "LAN pairing link (from Settings -> Mobile): "
    IFS= read -r LINK
  fi
fi

PYTHON=""
for candidate in \
  "/opt/homebrew/opt/platformio/libexec/bin/python" \
  "$HOME/.platformio/penv/bin/python" \
  "$(command -v python3 || true)"; do
  if [ -n "$candidate" ] && [ -x "$candidate" ] && "$candidate" -c "import serial" >/dev/null 2>&1; then
    PYTHON="$candidate"
    break
  fi
done
if [ -z "$PYTHON" ]; then
  echo "Could not find Python with pyserial. Install PlatformIO (brew install platformio) or pyserial." >&2
  exit 1
fi

SETUP_PORT="$PORT" SETUP_SSID="$SSID" SETUP_PASSWORD="$PASSWORD" SETUP_LINK="$LINK" SETUP_STATUS="$SHOW_STATUS" \
"$PYTHON" - <<'PY'
import json, os, sys, time
from urllib.parse import parse_qs, urlparse
import serial

port = os.environ["SETUP_PORT"]
show_status = os.environ["SETUP_STATUS"] == "1"

if show_status:
    command = "STATUS\n"
else:
    link = os.environ["SETUP_LINK"].strip()
    parsed = urlparse(link)
    if parsed.scheme not in ("birdsong-lan", "http") or not parsed.hostname:
        sys.exit("Invalid LAN pairing link. Expected birdsong-lan://<ip>:<port>?token=...")
    token = parse_qs(parsed.query).get("token", [""])[0]
    if not token:
        sys.exit("Pairing link is missing token=...")
    payload = {
        "ssid": os.environ["SETUP_SSID"],
        "password": os.environ["SETUP_PASSWORD"],
        "host": parsed.hostname,
        "port": parsed.port or 7444,
        "token": token,
    }
    command = "SETUP " + json.dumps(payload, separators=(",", ":")) + "\n"

with serial.Serial() as ser:
    ser.port = port
    ser.baudrate = 115200
    ser.timeout = 0.5
    ser.dtr = False
    ser.rts = False
    ser.open()
    time.sleep(0.4)
    ser.reset_input_buffer()
    ser.write(command.encode("utf-8"))
    ser.flush()

    deadline = time.time() + 5.0
    while time.time() < deadline:
        line = ser.readline().decode("utf-8", errors="replace").strip()
        if not line:
            continue
        if line.startswith("OK") or line.startswith("ERR"):
            print(line)
            sys.exit(0 if line.startswith("OK") else 1)

sys.exit(f"Timed out waiting for CoreS3 reply on {port}")
PY
