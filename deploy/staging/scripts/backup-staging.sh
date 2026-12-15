#!/usr/bin/env bash
# Consistent backup of the isolated Staging SQLite databases + media.
# Never touches /opt/hadramout-center or Production data.
set -euo pipefail
cd "$(dirname "$0")/.."
LABEL="${1:-manual}"
STAMP="$(date +%Y%m%d-%H%M%S)"
DEST="${BACKUP_DIR:-/opt/hadramout-center-staging/backups}"
mkdir -p "$DEST"
APP="$(docker compose ps -q app)"
[ -n "$APP" ] || { echo "staging app container is not running"; exit 1; }

docker exec "$APP" node -e "
const {DatabaseSync}=require('node:sqlite');const fs=require('fs');
fs.mkdirSync('/data/_bk',{recursive:true});
for (const f of ['payload.db','extras.db']) { if(!fs.existsSync('/data/'+f)) continue; try{fs.unlinkSync('/data/_bk/'+f);}catch{}
  const d=new DatabaseSync('/data/'+f); d.exec(\"VACUUM INTO '/data/_bk/\"+f+\"'\"); d.close(); }
"
docker exec "$APP" sh -c 'cd /data && DIRS=_bk; for d in media receipts i18n legacy-media; do if [ -d "$d" ]; then DIRS="$DIRS $d"; fi; done; tar czf /tmp/bk.tgz $DIRS'
docker cp "$APP:/tmp/bk.tgz" "$DEST/hadramout-staging-$LABEL-$STAMP.tgz"
docker exec "$APP" sh -c "rm -rf /data/_bk /tmp/bk.tgz"

# Keep only the 3 newest staging backups to conserve VPS disk space
ls -1t "$DEST"/hadramout-staging-*.tgz 2>/dev/null | tail -n +4 | xargs -r rm -f
echo "✓ $DEST/hadramout-staging-$LABEL-$STAMP.tgz"
