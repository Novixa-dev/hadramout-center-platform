#!/usr/bin/env bash
# Usage (on the server, as root):  /opt/hadramout-center/scripts/go-live.sh [--force]     launch on https://hadramout.center
#                                   /opt/hadramout-center/scripts/go-live.sh --undo         back to the review address
#
# Run it once hadramout.center points at this server (Cloudflare DNS). It
#   1. checks that https://hadramout.center reaches this app (skipped with --force),
#   2. sets SITE_URL=https://hadramout.center and SITE_ENV=production in .env (copy kept as .env.before-go-live),
#   3. recreates the app container, so no page rendered under the old address or mode survives (AGENTS.md),
#   4. turns hadramout-center.novixa.dev into a 301 to hadramout.center.
# Then: GitHub repository variables SITE_URL=https://hadramout.center and LIVE_EXPECT=production, and
#   node scripts/cutover-check.mjs https://hadramout.center --expect production
# Procedure: docs/05-deploy/07-go-live-ar.md.
set -euo pipefail
cd "$(dirname "$0")/.."

URL=https://hadramout.center
REVIEW_URL=https://hadramout-center.novixa.dev
NGINX_DIR=/opt/mailcow-dockerized/data/conf/nginx/hadramout-center
MAILCOW_NGINX="$(docker ps --filter label=com.docker.compose.service=nginx-mailcow --format '{{.Names}}' | head -n1)"
[ -n "$MAILCOW_NGINX" ] || { echo "mailcow nginx container not found" >&2; exit 1; }
[ -f .env ] || { echo "missing $(pwd)/.env" >&2; exit 1; }

set_env() { # set_env KEY VALUE, or set_env KEY to remove it
  sed -i "/^$1=/d" .env
  if [ $# -gt 1 ]; then echo "$1=$2" >> .env; fi
}

novixa_mode() { # proxy | redirect; validated with nginx -t, the previous file comes back if it fails
  local f="$NGINX_DIR/novixa.inc"
  cp "$f" "$f.bak"
  if [ "$1" = redirect ]; then
    printf '# written by scripts/go-live.sh: the review address now leads to the site\nreturn 301 %s$request_uri;\n' "$URL" > "$f"
  else
    printf 'location / {\n    proxy_pass $hadramout_center_app;\n}\n' > "$f"
  fi
  if ! docker exec "$MAILCOW_NGINX" nginx -t >/dev/null 2>&1; then
    mv "$f.bak" "$f"; echo "nginx -t failed; novixa.inc left as it was" >&2; return 1
  fi
  docker exec "$MAILCOW_NGINX" nginx -s reload
  rm -f "$f.bak"
}

recreate() {
  docker compose up -d --force-recreate app
  for _ in $(seq 1 30); do
    status="$(docker inspect --format '{{.State.Health.Status}}' "$(docker compose ps -q app)" 2>/dev/null || echo starting)"
    [ "$status" = healthy ] && { echo "app healthy"; return 0; }
    sleep 5
  done
  echo "app did not become healthy" >&2; docker compose logs --tail 60 app >&2; return 1
}

if [ "${1:-}" = --undo ]; then
  if [ -f .env.before-go-live ]; then cp .env.before-go-live .env; else set_env SITE_URL "$REVIEW_URL"; set_env SITE_ENV; fi
  novixa_mode proxy
  recreate
  echo "back on $REVIEW_URL (staging mode). Set the GitHub variables SITE_URL and LIVE_EXPECT back as well."
  exit 0
fi

if [ "${1:-}" != --force ]; then
  # our health endpoint answers {"status":"ok",...}; the old site has none
  if ! curl -fsS --max-time 15 "$URL/api/hc/health" | grep -q '"status":"ok"'; then
    echo "$URL does not reach this app yet (DNS not switched, or Cloudflare cannot reach the server). Nothing changed." >&2
    echo "Check: curl -sI $URL ; use --force to go ahead anyway." >&2
    exit 1
  fi
fi

[ -f .env.before-go-live ] || cp .env .env.before-go-live
set_env SITE_URL "$URL"
set_env SITE_ENV production
if ! recreate; then
  echo "rolling back .env" >&2
  cp .env.before-go-live .env
  recreate || true
  exit 1
fi
novixa_mode redirect

echo
echo "Live: $URL"
curl -sS -o /dev/null -w "  $URL/ar  %{http_code}\n" "$URL/ar" || true
curl -sSI "$URL/ar" | grep -i '^x-robots-tag' && echo "  WARNING: still noindex" || echo "  indexable (no X-Robots-Tag)"
curl -sS -o /dev/null -w "  $REVIEW_URL/ar  %{http_code} -> %{redirect_url}\n" "$REVIEW_URL/ar" || true
echo "Next: GitHub variables SITE_URL=$URL, LIVE_EXPECT=production; node scripts/cutover-check.mjs $URL --expect production"
