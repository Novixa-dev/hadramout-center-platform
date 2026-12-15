#!/usr/bin/env bash
# Usage: ./scripts/deploy-staging.sh <image:tag>
# Deploys the isolated Staging environment in /opt/hadramout-center-staging ONLY.
# Never touches /opt/hadramout-center, hc_data, or hadramout-center-app.
set -euo pipefail
cd "$(dirname "$0")/.."

NEW_IMAGE="${1:?image:tag required}"
docker image inspect "$NEW_IMAGE" >/dev/null 2>&1 || { echo "image $NEW_IMAGE is not loaded on this server"; exit 1; }

# Bootstrap an isolated .env on first install if missing (independent PAYLOAD_SECRET & staging admin)
if [ ! -f .env ]; then
  echo "→ first install: bootstrapping isolated staging .env"
  SECRET="$(openssl rand -hex 32)"
  STAGING_PASS="$(openssl rand -base64 18 | tr -dc 'A-Za-z0-9' | head -c 20)"
  umask 077
  cat > .env <<EOF
SITE_URL=https://staging.hadramout.center
SITE_ENV=staging
NODE_ENV=production
PAYLOAD_SECRET=${SECRET}
ADMIN_EMAIL=staging-admin@hadramout.center
ADMIN_PASSWORD=${STAGING_PASS}
DEFAULT_LANG=ar
ENABLED_LANGS=*
INDEXABLE_LANGS=ar,en
MAINTENANCE_MODE=0
TRANSLATION_PROVIDER=none
MAIL_PROVIDER=
EOF
  echo "✓ created isolated /opt/hadramout-center-staging/.env (credentials stored on server only, never logged)"
fi

grep -qE '^PAYLOAD_SECRET=.{32,}' .env || { echo ".env: PAYLOAD_SECRET must be set (openssl rand -hex 32)"; exit 1; }
# Hard safety guard: staging must NEVER run with SITE_ENV=production
if grep -qE '^SITE_ENV=production' .env; then
  echo "✗ refusing to deploy staging with SITE_ENV=production in .env" >&2
  exit 1
fi

PREV_IMAGE="$(grep -E '^APP_IMAGE=' .env | cut -d= -f2- || true)"

set_image() {
  if grep -q '^APP_IMAGE=' .env; then sed -i "s|^APP_IMAGE=.*|APP_IMAGE=$1|" .env; else echo "APP_IMAGE=$1" >> .env; fi
}
set_image "$NEW_IMAGE"

# First install: seed the isolated staging database (hc_staging_data) if empty
if ! docker compose run --rm --no-deps --entrypoint sh app -c 'test -f /data/payload.db' >/dev/null 2>&1; then
  echo "→ first staging install: seeding isolated hc_staging_data database"
  docker image inspect hadramout-center-staging-tools:latest >/dev/null 2>&1 \
    || { echo "✗ staging tools image missing. Re-run with with_tools=true."; exit 1; }
  docker compose run --rm tools npm run payload -- migrate
  docker compose run --rm tools npm run db:seed
elif docker compose ps -q app 2>/dev/null | grep -q .; then
  echo "→ backup staging before deploy"
  ./scripts/backup-staging.sh pre-deploy || { echo "✗ staging pre-deploy backup failed — aborting"; exit 1; }
fi

echo "→ starting $NEW_IMAGE (hadramout-center-staging-app)"
set_image "$NEW_IMAGE"
docker compose up -d --remove-orphans app

echo "→ waiting for staging health"
for _ in $(seq 1 40); do
  status="$(docker inspect --format '{{.State.Health.Status}}' "$(docker compose ps -q app)" 2>/dev/null || echo starting)"
  if [ "$status" = "healthy" ]; then
    echo "✓ staging healthy ($NEW_IMAGE)"
    # keep the 2 newest staging images for rollback to conserve disk space
    docker images hadramout-center-staging --format '{{.Repository}}:{{.Tag}}' | grep -v ':latest$' | tail -n +3 | xargs -r docker rmi >/dev/null 2>&1 || true
    exit 0
  fi
  sleep 3
done

echo "✗ staging unhealthy — rolling back to ${PREV_IMAGE:-<none>}"
docker compose logs --tail 80 app || true
if [ -n "$PREV_IMAGE" ]; then set_image "$PREV_IMAGE"; docker compose up -d app; fi
exit 1
