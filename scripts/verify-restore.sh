#!/usr/bin/env bash
# Automated restore drill: restore a dump into a scratch database, compare row
# counts against the live one, then drop the scratch database.
#
#   VEILDROP_DATABASE_URL=postgresql://veildrop:***@db:5432/veildrop \
#   VEILDROP_BACKUP_PASSPHRASE_FILE=/etc/veildrop/backup.passphrase \
#   scripts/verify-restore.sh                 # newest dump in $VEILDROP_BACKUP_DIR
#   scripts/verify-restore.sh path/to.dump.gpg
#
# Exit 0 = the dump decrypts, restores, and matches. Anything else = restore is
# not trustworthy; fix it before you need it.

set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DB_URL="${VEILDROP_DATABASE_URL:-postgresql://veildrop@localhost:5432/veildrop}"
OUT_DIR="${VEILDROP_BACKUP_DIR:-./backups}"
SCRATCH="veildrop_restore_check_$$"
PASS_FILE="${VEILDROP_BACKUP_PASSPHRASE_FILE:-}"
# Creating and dropping a database needs CREATEDB. Use the admin URL when the
# app role does not have it (the normal case).
ADMIN_URL="${VEILDROP_POSTGRES_ADMIN_URL:-$DB_URL}"

for tool in psql createdb dropdb; do
  command -v "$tool" >/dev/null 2>&1 || { echo "verify-restore: missing $tool" >&2; exit 1; }
done

dump="${1:-}"
if [ -z "$dump" ]; then
  dump="$(find "$OUT_DIR" -maxdepth 1 -name 'veildrop-*.dump.gpg' -printf '%T@ %p\n' \
    | sort -rn | head -1 | cut -d' ' -f2-)"
fi
[ -n "$dump" ] && [ -f "$dump" ] || { echo "verify-restore: no dump to check" >&2; exit 1; }
echo "[verify-restore] dump: $dump"

base="${DB_URL%/*}"
scratch_url="$base/$SCRATCH"

cleanup() { dropdb --maintenance-db="$ADMIN_URL" --if-exists "$SCRATCH" >/dev/null 2>&1 || true; }
trap cleanup EXIT

# The scratch database must be owned by the app role, otherwise the restore
# cannot create objects in schema public on PostgreSQL 15+.
DB_OWNER="${DB_URL#*://}"
DB_OWNER="${DB_OWNER%%:*}"
createdb --maintenance-db="$ADMIN_URL" --owner="$DB_OWNER" "$SCRATCH"

restore_args=(--database-url "$scratch_url")
if [ -n "$PASS_FILE" ]; then
  restore_args+=(--passphrase-file "$PASS_FILE")
fi
"$HERE/restore.sh" "$dump" "${restore_args[@]}"

# Compare the tables that carry user data. Crypto metadata is included so a
# partial restore cannot pass by matching only the cheap tables.
for table in cases encrypted_messages encrypted_evidence signed_receipts investigators; do
  live="$(psql "$DB_URL" -Atc "SELECT count(*) FROM $table")"
  restored="$(psql "$scratch_url" -Atc "SELECT count(*) FROM $table")"
  if [ "$live" != "$restored" ]; then
    echo "[verify-restore] FAIL $table: live=$live restored=$restored" >&2
    exit 1
  fi
  echo "[verify-restore] ok $table rows=$live"
done

echo "[verify-restore] PASS: $dump restores and matches the live database"
