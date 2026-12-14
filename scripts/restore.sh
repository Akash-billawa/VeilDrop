#!/usr/bin/env bash
# Restore a VeilDrop dump produced by backup.sh.
#
#   scripts/restore.sh backups/veildrop-20260101T020000Z.dump.gpg \
#     --database-url postgresql://veildrop:***@db:5432/veildrop
#
# The checksum is verified first when the .sha256 file sits next to the dump.
# --clean drops existing objects; without it the restore is additive.

set -euo pipefail

DUMP="${1:-}"
DB_URL="${VEILDROP_DATABASE_URL:-postgresql://veildrop@localhost:5432/veildrop}"
CLEAN=0
PASS_FILE="${VEILDROP_BACKUP_PASSPHRASE_FILE:-}"

usage() {
  cat <<'EOF'
usage: restore.sh <dump.gpg> [--database-url URL] [--clean] [--passphrase-file FILE]
EOF
}

[ -n "$DUMP" ] || { usage >&2; exit 1; }
shift

while [ $# -gt 0 ]; do
  case "$1" in
    --database-url) DB_URL="$2"; shift 2 ;;
    --clean) CLEAN=1; shift ;;
    --passphrase-file) PASS_FILE="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "restore: unknown argument: $1" >&2; usage; exit 1 ;;
  esac
done

[ -f "$DUMP" ] || { echo "restore: no such file: $DUMP" >&2; exit 1; }

if [ -f "$DUMP.sha256" ]; then
  expected="$(cat "$DUMP.sha256")"
  actual="$(sha256sum "$DUMP" | awk '{print $1}')"
  if [ "$expected" != "$actual" ]; then
    echo "restore: checksum mismatch for $DUMP" >&2
    exit 1
  fi
  echo "[restore] checksum ok"
fi

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
plain="$work/restore.dump"

gpg_args=(--batch --yes --decrypt)
if [ -n "$PASS_FILE" ]; then
  gpg_args+=(--passphrase-file "$PASS_FILE")
fi
gpg "${gpg_args[@]}" -o "$plain" "$DUMP"

# --exit-on-error: a restore that skips objects is worse than one that fails.
restore_args=(--no-owner --no-privileges --exit-on-error -d "$DB_URL")
if [ "$CLEAN" -eq 1 ]; then
  restore_args+=(--clean --if-exists)
fi
pg_restore "${restore_args[@]}" "$plain"

echo "[restore] done from $DUMP"
echo "[restore] verify: python -m pytest -q (from backend/) against this database"
