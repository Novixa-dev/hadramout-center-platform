#!/usr/bin/env bash
# ==============================================================================
# One-time (idempotent) server setup for the Hadhramout Center platform (hadramout.center).
#
# Run on the VPS as root from a copy of the deploy/ directory:
#   bash deploy/server-setup.sh
#
# 1. Creates /opt/hadramout-center and the Docker network hadramout-center-edge.
# 2. (The app itself is started by the deploy workflow via docker compose.)
# 3. Joins mailcow's nginx to that network (live + persisted in the override).
# 4. Installs the mailcow site block, validated with `nginx -t` and rolled back
#    if the test fails.
# ==============================================================================
set -euo pipefail

SITE=hadramout-center
APP_DIR=/opt/hadramout-center
NETWORK=hadramout-center-edge
MAILCOW_DIR=/opt/mailcow-dockerized
NGINX_CONF_DIR="$MAILCOW_DIR/data/conf/nginx"
OVERRIDE="$MAILCOW_DIR/docker-compose.override.yml"
CERT_SOURCE_DIR="$NGINX_CONF_DIR/pizza-house"   # holds the *.novixa.dev origin cert
SRC_DIR="$(cd "$(dirname "$0")" && pwd)"

MAILCOW_NGINX=$(docker ps --filter label=com.docker.compose.service=nginx-mailcow --format '{{.Names}}' | head -n1)
[ -n "$MAILCOW_NGINX" ] || { echo "mailcow nginx container not found" >&2; exit 1; }

echo "==> App directories and edge network"
mkdir -p "$APP_DIR/scripts" "$APP_DIR/backups" \
  /opt/hadramout-center-staging/scripts /opt/hadramout-center-staging/backups \
  /opt/hadramout-center-docs/scripts
docker network inspect "$NETWORK" >/dev/null 2>&1 || docker network create "$NETWORK"
[ -f "$APP_DIR/.env" ] || echo "NOTE: create $APP_DIR/.env from deploy/.env.production.example before the first deploy"
echo "==> Join mailcow nginx to $NETWORK"
if ! docker inspect -f '{{json .NetworkSettings.Networks}}' "$MAILCOW_NGINX" | grep -q "\"$NETWORK\""; then
  docker network connect "$NETWORK" "$MAILCOW_NGINX"
fi
if ! grep -q "$NETWORK" "$OVERRIDE"; then
  cp "$OVERRIDE" "$OVERRIDE.bak.$(date +%Y%m%d%H%M%S)"
  sed -i "/^      pizza-house-edge: {}$/a\\      $NETWORK: {}" "$OVERRIDE"
  printf '  %s:\n    external: true\n' "$NETWORK" >> "$OVERRIDE"
  grep -q "^      $NETWORK: {}$" "$OVERRIDE" || { echo "could not add $NETWORK to $OVERRIDE" >&2; exit 1; }
fi

echo "==> Origin certificate"
if [ ! -f "$NGINX_CONF_DIR/$SITE/origin.pem" ]; then
  install -d -m 755 "$NGINX_CONF_DIR/$SITE"
  install -m 644 "$CERT_SOURCE_DIR/origin.pem" "$NGINX_CONF_DIR/$SITE/origin.pem"
  install -m 600 "$CERT_SOURCE_DIR/origin.key" "$NGINX_CONF_DIR/$SITE/origin.key"
fi

# hadramout.center: the key and its CSR are made here and never leave the server. Cloudflare → SSL/TLS → Origin Server →
# Create → "use my private key and CSR" (paste origin-hc.csr) gives the certificate for "Full (strict)": save it as
# origin-hc.pem and run this script again. Until then origin-hc.pem is a self-signed stand-in from the same key, which
# Cloudflare's "Full" (and "Flexible", on port 80) accept.
HC="$NGINX_CONF_DIR/$SITE"
if [ ! -f "$HC/origin-hc.key" ]; then
  (umask 077; openssl req -new -newkey rsa:2048 -nodes -keyout "$HC/origin-hc.key" -out "$HC/origin-hc.csr" -subj /CN=hadramout.center \
    -addext "subjectAltName=DNS:hadramout.center,DNS:*.hadramout.center")
  chmod 644 "$HC/origin-hc.csr"
fi
if [ ! -f "$HC/origin-hc.pem" ]; then
  openssl x509 -req -in "$HC/origin-hc.csr" -signkey "$HC/origin-hc.key" -days 397 -copy_extensions copy -out "$HC/origin-hc.pem"
  echo "NOTE: $HC/origin-hc.pem is a self-signed stand-in; replace it with the Cloudflare Origin Certificate for Full (strict)"
fi
openssl x509 -in "$HC/origin-hc.pem" -noout -modulus | cmp -s - <(openssl rsa -in "$HC/origin-hc.key" -noout -modulus) \
  || { echo "$HC/origin-hc.pem does not belong to origin-hc.key" >&2; exit 1; }
# the review address: serves the site until scripts/go-live.sh turns it into a redirect, so it is installed only once
[ -f "$HC/novixa.inc" ] || install -m 644 "$SRC_DIR/nginx/$SITE-novixa.inc" "$HC/novixa.inc"

echo "==> Mailcow site block"
TARGET="$NGINX_CONF_DIR/$SITE.conf"
PROXY="$NGINX_CONF_DIR/$SITE/proxy.inc"
for f in "$TARGET" "$PROXY"; do [ -f "$f" ] && cp "$f" "$f.bak"; done
restore() { for f in "$TARGET" "$PROXY"; do if [ -f "$f.bak" ]; then mv "$f.bak" "$f"; else rm -f "$f"; fi; done; }
install -m 644 "$SRC_DIR/nginx/$SITE-proxy.inc" "$PROXY"
install -m 644 "$SRC_DIR/nginx/$SITE.conf" "$TARGET"
if ! docker exec "$MAILCOW_NGINX" nginx -t; then
  echo "nginx -t failed — restoring previous site block" >&2
  restore
  exit 1
fi
docker exec "$MAILCOW_NGINX" nginx -s reload
rm -f "$TARGET.bak" "$PROXY.bak"

echo "==> Done: https://hadramout.center (and www, docs, staging, hadramout-center.novixa.dev)"
