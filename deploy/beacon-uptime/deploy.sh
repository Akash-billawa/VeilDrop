#!/usr/bin/env bash
# Deploy the VeilDrop uptime worker to beacon.host.
# Needs BEACON_API_KEY in the environment, or ~/.config/beacon/config.json
# with {"apiKey":"chk_..."}. The key is never printed or committed.
#
# Usage: bash deploy.sh [TARGET_URL]
#   With a TARGET_URL argument, also sets the TARGET_URL secret.
set -euo pipefail
cd "$(dirname "$0")"

if [ -z "${BEACON_API_KEY:-}" ] && [ -f "$HOME/.config/beacon/config.json" ]; then
  BEACON_API_KEY=$(sed -n 's/.*"apiKey"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' "$HOME/.config/beacon/config.json" | head -1)
fi
if [ -z "${BEACON_API_KEY:-}" ]; then
  echo "no beacon api key: set BEACON_API_KEY or ~/.config/beacon/config.json" >&2
  exit 1
fi

AUTH="Authorization: Bearer $BEACON_API_KEY"
CLIENT="X-Beacon-Client: veildrop-uptime/1.0"
SLUG="veildrop-uptime"
BASE="https://beacon.host"

echo "== create worker $SLUG (409 = already exists, fine)"
curl -sS -X POST "$BASE/v1/workers" -H "$AUTH" -H "$CLIENT" \
  -H 'Content-Type: application/json' -d "{\"slug\":\"$SLUG\"}" | head -c 400; echo

echo "== deploy worker.js with cron every minute"
curl -sS -X POST "$BASE/v1/workers/$SLUG/deploy" -H "$AUTH" -H "$CLIENT" \
  -F 'metadata={"entryPoint":"worker.js","crons":["* * * * *"]}' \
  -F "file=@worker.js" | head -c 800; echo

if [ "${1:-}" ]; then
  echo "== set TARGET_URL secret"
  printf '{"value":"%s"}' "$1" > /tmp/.veildrop-target.json
  curl -sS -X PUT "$BASE/v1/workers/$SLUG/secrets/TARGET_URL" -H "$AUTH" -H "$CLIENT" \
    -H 'Content-Type: application/json' --data-binary @/tmp/.veildrop-target.json | head -c 400; echo
  rm -f /tmp/.veildrop-target.json
fi

echo "== live at https://$SLUG.worker.beacon.host/check"
curl -sS "https://$SLUG.worker.beacon.host/check" | head -c 600; echo
