# Server review before the launch — 11 December 2026 (summary)

Public summary. Security-sensitive details of the shared VPS are kept out of this public repository and were handed to
the owner privately.

## Done on the server tonight

| Item | Result |
|---|---|
| nginx upload limit for the site | 25 MB → 100 MB (`server-setup.sh`, validated with `nginx -t`, reloaded; every site on the host answered afterwards) |
| Account for the Center | `hadramout`: SFTP only, read-only, chrooted, sees only the site's backups (bind mount `ro`, persisted in fstab); no shell, no forwarding. Tested: lists backups, cannot write, cannot open a shell |
| Launch-week promotions | 16 created through the REST API (`scripts/demo-promotions.mjs`) |
| Staff accounts | 4 created on the Center's and Novixa's domains (passwords handed over privately) |
| Novixa page | Rewritten (Arabic and English) from Novixa's public site; facts only |

## Findings and follow-ups

| Finding | Follow-up | When |
|---|---|---|
| The host's CPU and memory are at their limit (load ≈ number of cores, swap full) | The planned upgrade (8 cores / 24 GB); per-container limits (`cpus: 2` added for this site) | before or right after the public switch |
| Backups (14 × 1.6 GB) take 21 GB and live only on this server | Retention now set from the dashboard (10 days); add a daily off-server copy | this week |
| OS updates pending, reboot required | maintenance window after the upgrade | this week |
| SSH and firewall hardening | handed to the owner (details private) | tonight |
| `hadramout.center` needs an origin certificate from the Center's Cloudflare | after access is granted | tonight |

Next steps: [RELEASE_2026-12-11.md](../planning/RELEASE_2026-12-11.md) · DNS: [05-dns-records.md](../05-deploy/05-dns-records.md).
