#!/usr/bin/env bash
# Usage: ./scripts/deploy-docs.sh <image:tag>
# Deploys ONLY the standalone docs container (hadramout-center-docs-app) in /opt/hadramout-center-docs.
set -euo pipefail
cd "$(dirname "$0")/.."

NEW_IMAGE="${1:?image:tag required}"
docker image inspect "$NEW_IMAGE" >/dev/null 2>&1 || { echo "image $NEW_IMAGE is not loaded on this server"; exit 1; }

touch .env
PREV_IMAGE="$(grep -E '^DOCS_IMAGE=' .env | cut -d= -f2- || true)"

set_image() {
  if grep -q '^DOCS_IMAGE=' .env; then sed -i "s|^DOCS_IMAGE=.*|DOCS_IMAGE=$1|" .env; else echo "DOCS_IMAGE=$1" >> .env; fi
}

echo "→ starting $NEW_IMAGE (hadramout-center-docs-app)"
set_image "$NEW_IMAGE"
docker compose up -d --remove-orphans docs

echo "→ waiting for docs health"
for _ in $(seq 1 20); do
  status="$(docker inspect --format '{{.State.Health.Status}}' "$(docker compose ps -q docs)" 2>/dev/null || echo starting)"
  if [ "$status" = "healthy" ]; then
    echo "✓ docs healthy ($NEW_IMAGE)"
    docker images hadramout-center-docs --format '{{.Repository}}:{{.Tag}}' | grep -v ':latest$' | tail -n +3 | xargs -r docker rmi >/dev/null 2>&1 || true
    exit 0
  fi
  sleep 2
done

echo "✗ docs unhealthy — rolling back to ${PREV_IMAGE:-<none>}"
docker compose logs --tail 40 docs || true
if [ -n "$PREV_IMAGE" ]; then set_image "$PREV_IMAGE"; docker compose up -d docs; fi
exit 1
