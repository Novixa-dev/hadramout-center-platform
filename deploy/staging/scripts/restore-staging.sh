#!/usr/bin/env bash
# Usage: ./scripts/restore-staging.sh /opt/hadramout-center-staging/backups/hadramout-staging-XXXX.tgz
set -euo pipefail
cd "$(dirname "$0")/.."
FILE="${1:?staging backup archive required}"
read -r -p "This REPLACES the STAGING data with $FILE. Type 'restore-staging' to continue: " ok
[ "$ok" = "restore-staging" ] || exit 1
docker compose stop app
docker compose run --rm --no-deps -v "$(realpath "$FILE"):/restore.tgz:ro" --entrypoint sh app -c "
  cd /data && tar xzf /restore.tgz && cp -f _bk/*.db . && rm -rf _bk"
docker compose up -d app
echo "✓ staging restored"
