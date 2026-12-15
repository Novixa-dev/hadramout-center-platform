#!/usr/bin/env bash
# Consistent backup of the SQLite databases + uploaded media.
# Retention comes from the dashboard (Settings → Backups → /data/backups/policy.json, default 10 days); the newest 3 are always kept.
# Usage: ./scripts/backup.sh [label]   — run daily from cron:  15 3 * * * /opt/hadramout-center/scripts/backup.sh daily
set -euo pipefail
cd "$(dirname "$0")/.."
LABEL="${1:-manual}"
STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="${BACKUP_DIR:-/opt/hadramout-center/backups}"
mkdir -p "$DEST"
APP="$(docker compose ps -q app)"
[ -n "$APP" ] || { echo "app container is not running"; exit 1; }

# sqlite3 .backup gives a consistent snapshot even while the app is writing (node:sqlite VACUUM INTO as fallback)
docker exec "$APP" node -e "
const {DatabaseSync}=require('node:sqlite');const fs=require('fs');
fs.mkdirSync('/data/_bk',{recursive:true});
for (const f of ['payload.db','extras.db']) { if(!fs.existsSync('/data/'+f)) continue; try{fs.unlinkSync('/data/_bk/'+f);}catch{}
  const d=new DatabaseSync('/data/'+f); d.exec(\"VACUUM INTO '/data/_bk/\"+f+\"'\"); d.close(); }
"
# Archive the snapshots plus every data directory that exists (uploads, payment receipts, translation bundles, the mirrored legacy images).
# legacy-media matters: once the old host goes offline those files cannot be re-fetched. A tar failure must fail the backup.
docker exec "$APP" sh -c 'cd /data && DIRS=_bk; for d in media receipts i18n legacy-media; do if [ -d "$d" ]; then DIRS="$DIRS $d"; fi; done; tar czf /tmp/bk.tgz $DIRS'
ARCHIVE="$DEST/hadramout-$LABEL-$STAMP.tgz"
docker cp "$APP:/tmp/bk.tgz" "$ARCHIVE"
docker exec "$APP" sh -c "rm -rf /data/_bk /tmp/bk.tgz"
DAYS="$(docker exec "$APP" node -e "try{const p=JSON.parse(require('fs').readFileSync('/data/backups/policy.json','utf8'));process.stdout.write(String(Math.min(90,Math.max(3,Math.round(p.retentionDays)||10))))}catch{process.stdout.write('10')}" 2>/dev/null || echo 10)"
ls -1t "$DEST"/hadramout-*.tgz | tail -n +4 | while read -r f; do
  if [ -n "$(find "$f" -mtime +"$((DAYS - 1))" -print)" ]; then rm -f "$f"; fi
done
echo "✓ $ARCHIVE"

# Optional off-site replication (configure BACKUP_RCLONE_REMOTE or BACKUP_S3_URI in .env)
if [ -f .env ]; then
  RCLONE_REMOTE="$(grep -E '^BACKUP_RCLONE_REMOTE=' .env | cut -d= -f2- || true)"
  S3_URI="$(grep -E '^BACKUP_S3_URI=' .env | cut -d= -f2- || true)"
  S3_ENDPOINT="$(grep -E '^BACKUP_S3_ENDPOINT=' .env | cut -d= -f2- || true)"
  if [ -n "$RCLONE_REMOTE" ] && command -v rclone >/dev/null 2>&1; then
    rclone copyto "$ARCHIVE" "${RCLONE_REMOTE%/}/$(basename "$ARCHIVE")" && echo "✓ off-site synced via rclone" || echo "! off-site rclone sync failed (local backup preserved)" >&2
  elif [ -n "$S3_URI" ] && command -v aws >/dev/null 2>&1; then
    AWS_ARGS=()
    [ -n "$S3_ENDPOINT" ] && AWS_ARGS+=(--endpoint-url "$S3_ENDPOINT")
    aws s3 cp "${AWS_ARGS[@]}" "$ARCHIVE" "${S3_URI%/}/$(basename "$ARCHIVE")" && echo "✓ off-site synced via S3" || echo "! off-site S3 sync failed (local backup preserved)" >&2
  fi
fi
