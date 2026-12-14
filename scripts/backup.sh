#!/usr/bin/env bash
# Encrypted, timestamped logical backup of VeilDrop.
#
#   VEILDROP_DATABASE_URL=postgresql://veildrop:***@db:5432/veildrop \
#   VEILDROP_BACKUP_PASSPHRASE_FILE=/etc/veildrop/backup.passphrase \
#   scripts/backup.sh --out-dir /var/backups/veildrop
#
# Output per run:  veildrop-<UTC stamp>.dump.gpg  + .sha256, pruned to --keep.
# The passphrase is read from a file (mode 600) or from gpg's own prompt; it is
# never written to disk by this script.

set -euo pipefail

DB_URL="${VEILDROP_DATABASE_URL:-postgresql://veildrop@localhost:5432/veildrop}"
OUT_DIR="${VEILDROP_BACKUP_DIR:-./backups}"
KEEP="${VEILDROP_BACKUP_KEEP:-14}"
PASS_FILE="${VEILDROP_BACKUP_PASSPHRASE_FILE:-}"

usage() {
  cat <<'EOF'
usage: backup.sh [--out-dir DIR] [--keep N] [--passphrase-file FILE]

  --out-dir DIR         where dumps are written (default ./backups)
  --keep N              how many dumps to keep (default 14)
  --passphrase-file F   gpg symmetric passphrase file, mode 600
                        (default $VEILDROP_BACKUP_PASSPHRASE_FILE, else prompt)

Environment: VEILDROP_DATABASE_URL, PGPASSWORD or ~/.pgpass
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --out-dir) OUT_DIR="$2"; shift 2 ;;
    --keep) KEEP="$2"; shift 2 ;;
    --passphrase-file) PASS_FILE="$2"; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) echo "backup: unknown argument: $1" >&2; usage; exit 1 ;;
  esac
done

for tool in pg_dump gpg sha256sum; do
  command -v "$tool" >/dev/null 2>&1 || { echo "backup: missing $tool" >&2; exit 1; }
done

mkdir -p "$OUT_DIR"
stamp="$(date -u +%Y%m%dT%H%M%SZ)"
dump="$OUT_DIR/veildrop-$stamp.dump"
partial="$dump.part"

cleanup() { rm -f "$partial"; }
trap cleanup EXIT

pg_dump --no-owner --no-privileges -Fc -d "$DB_URL" -f "$partial"

gpg_args=(--batch --yes --symmetric --cipher-algo AES256)
if [ -n "$PASS_FILE" ]; then
  [ -r "$PASS_FILE" ] || { echo "backup: cannot read $PASS_FILE" >&2; exit 1; }
  gpg_args+=(--passphrase-file "$PASS_FILE")
fi
gpg "${gpg_args[@]}" -o "$dump.gpg" "$partial"
rm -f "$partial"

sha256sum "$dump.gpg" | awk '{print $1}' > "$dump.gpg.sha256"

# Retention: newest KEEP dumps survive, older ones and their hashes are removed.
total="$(find "$OUT_DIR" -maxdepth 1 -name 'veildrop-*.dump.gpg' | wc -l | tr -d ' ')"
if [ "$total" -gt "$KEEP" ]; then
  find "$OUT_DIR" -maxdepth 1 -name 'veildrop-*.dump.gpg' -printf '%T@ %p\n' \
    | sort -rn | tail -n +$((KEEP + 1)) | cut -d' ' -f2- \
    | while read -r old; do rm -f "$old" "$old.sha256"; done
fi

echo "[backup] wrote $dump.gpg"
echo "[backup] sha256 $(cat "$dump.gpg.sha256")"
