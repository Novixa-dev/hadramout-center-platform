#!/usr/bin/env bash
# ==============================================================================
# Least-privilege deploy user setup (addresses SEC-005).
#
# Run ONCE on the VPS as root. Creates dedicated deploy user `hc-deploy` (NOT in
# the `docker` group, because docker group membership is root-equivalent) and
# installs a root-owned wrapper `/usr/local/bin/hc-deploy-wrapper` with a strict
# command + image-tag allowlist, invoked via sudoers NOPASSWD on that wrapper only.
#
# Does NOT disable root SSH or modify /etc/ssh/sshd_config.
# After running this script:
#   1. Generate a separate ED25519 key pair per GitHub Environment (production, staging, docs).
#   2. Add the public keys to /home/hc-deploy/.ssh/authorized_keys (optionally with
#      command="/usr/local/bin/hc-deploy-wrapper ..." restrictions).
#   3. Test SSH as hc-deploy@161.97.75.64 before updating GitHub Environment secrets
#      DEPLOY_USER=hc-deploy and DEPLOY_SSH_KEY.
# ==============================================================================
set -euo pipefail

DEPLOY_USER="${DEPLOY_USER:-hc-deploy}"
WRAPPER="/usr/local/bin/hc-deploy-wrapper"

if ! id "$DEPLOY_USER" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash "$DEPLOY_USER"
fi

install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"
touch "/home/$DEPLOY_USER/.ssh/authorized_keys"
chown "$DEPLOY_USER:$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh/authorized_keys"
chmod 600 "/home/$DEPLOY_USER/.ssh/authorized_keys"

cat > "$WRAPPER" <<'EOF'
#!/usr/bin/env bash
# Root-owned allowlisted deployment wrapper for Hadhramout Center environments.
set -euo pipefail

CMD="${1:-}"
ARG="${2:-}"

valid_tag() {
  [[ "$1" =~ ^hadramout-center-(platform|staging|docs):sha-[0-9a-f]{7,40}$ ]]
}

case "$CMD" in
  load-image)
    exec gunzip | docker load
    ;;
  deploy-production)
    valid_tag "$ARG" || { echo "invalid production image tag" >&2; exit 1; }
    cd /opt/hadramout-center && exec ./scripts/deploy.sh "$ARG"
    ;;
  deploy-staging)
    valid_tag "$ARG" || { echo "invalid staging image tag" >&2; exit 1; }
    cd /opt/hadramout-center-staging && exec ./scripts/deploy-staging.sh "$ARG"
    ;;
  deploy-docs)
    valid_tag "$ARG" || { echo "invalid docs image tag" >&2; exit 1; }
    cd /opt/hadramout-center-docs && exec ./scripts/deploy-docs.sh "$ARG"
    ;;
  backup-production)
    cd /opt/hadramout-center && exec ./scripts/backup.sh manual
    ;;
  backup-staging)
    cd /opt/hadramout-center-staging && exec ./scripts/backup-staging.sh manual
    ;;
  *)
    echo "disallowed command: $CMD" >&2
    exit 1
    ;;
esac
EOF

chown root:root "$WRAPPER"
chmod 755 "$WRAPPER"

cat > "/etc/sudoers.d/$DEPLOY_USER" <<EOF
$DEPLOY_USER ALL=(root) NOPASSWD: $WRAPPER
EOF
chmod 440 "/etc/sudoers.d/$DEPLOY_USER"
visudo -cf "/etc/sudoers.d/$DEPLOY_USER"

echo "✓ Least-privilege deploy user '$DEPLOY_USER' and wrapper '$WRAPPER' installed."
echo "  Next: add your environment SSH public keys to /home/$DEPLOY_USER/.ssh/authorized_keys and test login."
