#!/usr/bin/env bash
# Provision a PostgreSQL streaming standby from a primary (pg_basebackup -R).
#
#   PGPASSWORD='***' scripts/replica.sh \
#     --primary-host primary.internal --repl-user veildrop_repl \
#     --standby-dir /var/lib/postgresql/16/standby --port 5433
#
# Re-run with --force to resync from scratch. The connecting role needs the
# REPLICATION attribute; pg_hba.conf on the primary must allow the host.

set -euo pipefail

PRIMARY_HOST=""
PRIMARY_PORT="5432"
REPL_USER="veildrop_repl"
REPL_DB="veildrop"
STANDBY_DIR="${VEILDROP_STANDBY_DIR:-}"
SLOT="veildrop_repl_slot"
STANDBY_PORT="5433"
FORCE=0

usage() {
  cat <<'EOF'
usage: replica.sh --primary-host HOST --standby-dir DIR [options]

  --primary-host HOST   primary address (required)
  --primary-port PORT   primary port (default 5432)
  --repl-user USER      replication role (default veildrop_repl)
  --database DB         database name for the slot (default veildrop)
  --standby-dir DIR     data directory of the standby (required)
  --slot NAME           physical replication slot (default veildrop_repl_slot)
  --port PORT           port the standby listens on (default 5433)
  --force               wipe the standby directory and resync

Environment: PGPASSWORD for the replication role.
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --primary-host) PRIMARY_HOST="$2"; shift 2 ;;
    --primary-port) PRIMARY_PORT="$2"; shift 2 ;;
    --repl-user) REPL_USER="$2"; shift 2 ;;
    --database) REPL_DB="$2"; shift 2 ;;
    --standby-dir) STANDBY_DIR="$2"; shift 2 ;;
    --slot) SLOT="$2"; shift 2 ;;
    --port) STANDBY_PORT="$2"; shift 2 ;;
    --force) FORCE=1; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "replica: unknown argument: $1" >&2; usage; exit 1 ;;
  esac
done

[ -n "$PRIMARY_HOST" ] || { usage >&2; exit 1; }
[ -n "$STANDBY_DIR" ] || { usage >&2; exit 1; }

export PATH="$PATH:/usr/lib/postgresql/16/bin"
for tool in pg_basebackup pg_ctl; do
  command -v "$tool" >/dev/null 2>&1 || { echo "replica: missing $tool" >&2; exit 1; }
done

if [ -d "$STANDBY_DIR" ] && [ -n "$(ls -A "$STANDBY_DIR" 2>/dev/null)" ]; then
  if [ "$FORCE" -ne 1 ]; then
    echo "replica: $STANDBY_DIR is not empty. Use --force to resync." >&2
    exit 1
  fi
  pg_ctl stop -D "$STANDBY_DIR" -m fast >/dev/null 2>&1 || true
  find "$STANDBY_DIR" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
fi

mkdir -p "$STANDBY_DIR"
chmod 700 "$STANDBY_DIR"

# -R writes standby.signal + primary_conninfo; -C -S creates the physical slot.
pg_basebackup \
  -h "$PRIMARY_HOST" -p "$PRIMARY_PORT" -U "$REPL_USER" \
  -D "$STANDBY_DIR" -X stream -C -S "$SLOT" -R -w

pg_ctl start -D "$STANDBY_DIR" -o "-p $STANDBY_PORT" -w -t 60

echo "[replica] standby started on port $STANDBY_PORT"
echo "[replica] verify: scripts/replication-check.sh"
echo "[replica] survive reboot: pg_ctl register (or a systemd unit for the node)"
