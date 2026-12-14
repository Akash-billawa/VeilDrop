#!/usr/bin/env bash
# Health check for a primary + streaming standby pair.
# Exit 0 = streaming and standby in recovery. Exit 1 = degraded.
#
#   VEILDROP_REPL_PRIMARY_URL=postgresql://veildrop@127.0.0.1:5432/veildrop \
#   VEILDROP_REPL_STANDBY_URL=postgresql://veildrop@127.0.0.1:5433/veildrop \
#   scripts/replication-check.sh

set -euo pipefail

PRIMARY="${VEILDROP_REPL_PRIMARY_URL:-postgresql://veildrop@127.0.0.1:5432/veildrop}"
STANDBY="${VEILDROP_REPL_STANDBY_URL:-postgresql://veildrop@127.0.0.1:5433/veildrop}"

command -v psql >/dev/null 2>&1 || { echo "replication-check: missing psql" >&2; exit 1; }

echo "[replcheck] primary ${PRIMARY##*@}"
senders="$(psql "$PRIMARY" -Atc \
  "SELECT application_name || ' state=' || state || ' sync=' || sync_state || \
          ' replay_lag=' || coalesce(replay_lag::text, '0') \
   FROM pg_stat_replication" 2>&1)" || {
  echo "[replcheck] DEGRADED: primary unreachable" >&2
  echo "$senders" >&2
  exit 1
}

if [ -z "$senders" ]; then
  echo "[replcheck] DEGRADED: no WAL sender connected" >&2
  exit 1
fi
printf '%s\n' "$senders" | sed 's/^/  /'

echo "[replcheck] standby ${STANDBY##*@}"
standby_state="$(psql "$STANDBY" -Atc \
  "SELECT pg_is_in_recovery() || ' ' || pg_last_wal_replay_lsn()" 2>&1)" || {
  echo "[replcheck] DEGRADED: standby unreachable" >&2
  echo "$standby_state" >&2
  exit 1
}
echo "  in_recovery lsn=$standby_state"

case "$standby_state" in
  t*) : ;;
  *)
    echo "[replcheck] DEGRADED: standby is not in recovery (promoted or misconfigured)" >&2
    exit 1
    ;;
esac

case "$senders" in
  *"state=streaming"*) : ;;
  *)
    echo "[replcheck] DEGRADED: WAL sender is not streaming" >&2
    exit 1
    ;;
esac

echo "[replcheck] HEALTHY: streaming, standby in recovery"
