#!/usr/bin/env bash
# Promote a streaming standby to primary and wait until it leaves recovery.
#
#   scripts/promote.sh --data-dir /var/lib/postgresql/16/standby \
#     --standby-url postgresql://veildrop@127.0.0.1:5433/veildrop
#
# Run replication-check.sh first and confirm replay_lag is near zero: a standby
# promotes whatever it has replayed, and nothing after that.

set -euo pipefail

DATA_DIR="${VEILDROP_STANDBY_DIR:-}"
STANDBY_URL="${VEILDROP_REPL_STANDBY_URL:-postgresql://veildrop@127.0.0.1:5433/veildrop}"
WAIT_SECONDS="${VEILDROP_PROMOTE_WAIT:-30}"

usage() {
  cat <<'EOF'
usage: promote.sh --data-dir DIR [--standby-url URL] [--wait SECONDS]
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --data-dir) DATA_DIR="$2"; shift 2 ;;
    --standby-url) STANDBY_URL="$2"; shift 2 ;;
    --wait) WAIT_SECONDS="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "promote: unknown argument: $1" >&2; usage; exit 1 ;;
  esac
done

[ -n "$DATA_DIR" ] || { usage >&2; exit 1; }
[ -f "$DATA_DIR/standby.signal" ] || {
  echo "promote: $DATA_DIR is not a standby (no standby.signal)" >&2
  exit 1
}

export PATH="$PATH:/usr/lib/postgresql/16/bin"
command -v pg_ctl >/dev/null 2>&1 || { echo "promote: missing pg_ctl" >&2; exit 1; }

if pg_ctl promote -D "$DATA_DIR" -w -t "$WAIT_SECONDS"; then
  echo "[promote] server promoted"
else
  # Already promoted is not a failure; unreachable is.
  echo "[promote] pg_ctl reported a problem; checking state"
fi

deadline=$((SECONDS + WAIT_SECONDS))
while [ "$SECONDS" -lt "$deadline" ]; do
  state="$(psql "$STANDBY_URL" -Atc "SELECT pg_is_in_recovery()" 2>/dev/null || echo "unreachable")"
  case "$state" in
    f)
      echo "[promote] standby is now primary. Point VEILDROP_DATABASE_URL at it."
      exit 0
      ;;
    t) sleep 1 ;;
    *)
      echo "promote: cannot reach $STANDBY_URL" >&2
      exit 1
      ;;
  esac
done

echo "promote: timed out waiting for the node to leave recovery" >&2
exit 1
