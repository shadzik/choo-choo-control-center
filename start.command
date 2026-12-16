#!/bin/bash
# Double-click this file (macOS) to start Choo-Choo Control Center.
# It serves the game from this folder on http://127.0.0.1:8765 and opens it in Chrome
# (Chrome or Edge are needed for the "Use all my screens" multi-monitor mode).
cd "$(dirname "$0")" || exit 1
PORT=8765
URL="http://127.0.0.1:$PORT/"

python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
sleep 1

if [ -d "/Applications/Google Chrome.app" ]; then
  open -a "Google Chrome" "$URL"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -a "Microsoft Edge" "$URL"
else
  open "$URL"
fi

echo "Choo-Choo Control Center is running at $URL"
echo "Close this window (or press Ctrl+C) to stop it."
wait $SERVER
