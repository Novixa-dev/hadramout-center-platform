# Operations and hosting

> Architecture and hosting, environments, releases, backups and monitoring.

## Architecture

| Layer | Technology |
|---|---|
| Application | Next.js 16 and Payload CMS 3, in TypeScript, on Node.js 24 |
| Database | SQLite (one fast file, with consistent copies while running) |
| Files | The platform's storage, and Cloudflare R2 for the old files |
| Runtime | A dedicated Docker container with guaranteed resource limits |
| Network edge | Cloudflare (speed, protection, HTTPS), then nginx |

## Hosting

- On Novixa's managed server, in a dedicated container unaffected by others.
- Resources now: 2 cores, 8 GB of memory, 100 GB SSD plus 25 GB NVMe, a 300–600 Mbit/s network, unlimited traffic.
- With growth: 4 cores or more, 8 GB or more, 150 GB SSD plus 50 GB NVMe, with no move and no downtime.
- Measured: about 0.6 GB of memory in normal use, 0.8 GB at peak.

## Environments

| Environment | Address | Purpose |
|---|---|---|
| Production | `hadramout.center` | The public; indexed by search engines |
| Review | `staging.hadramout.center` | Every update is reviewed here before going live; never indexed |

## Releasing an update

1. Every update passes the automated tests (more than 340 unit tests, real-browser journeys, and a check of every old link).
2. A full backup before the release; if it fails, the release stops.
3. The new version starts and its health is checked; if it does not work, the previous one comes back by itself.
4. A post-release check: address, indexing mode, sitemap, redirects and security headers.

## Backups

- **Full** (databases and files): every night and before every release.
- **Database**: before staff edits, uploads and deletions, at most one copy an hour (adjustable), and on demand from the dashboard.
- **Retention**: 10 days by default, changed in «Settings → Backups»; the newest 3 are always kept.
- The Center has an account on the server to view and download its backups (read-only).
- An additional copy off the server is recommended.

## Monitoring and maintenance

Uptime monitoring, server logs, regular security updates of the system and packages, and an automated vulnerability check on every update.
