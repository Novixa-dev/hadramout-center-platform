# DNS records for the launch on hadramout.center

> **Runbook for the switch (2026-12-15):** [07-go-live-ar.md](07-go-live-ar.md). The server side is ready; `deploy/scripts/go-live.sh` does the rest.

Read on 2026-12-11 from public DNS: the zone is on **Cloudflare** (`fred` / `rose`.ns.cloudflare.com), the apex, `www`,
`media` and `files` are proxied by Cloudflare (the old site and its R2 files), and **the Center's e-mail is on Google
Workspace** (MX `aspmx.l.google.com`, SPF includes Google and Microsoft 365).

> **Do not touch the MX, SPF, `MS=` or `google-site-verification` records.** The Center's mailboxes depend on them.

## Records to add or change (Cloudflare → DNS, all *Proxied*, orange cloud)

| Type | Name | Content | When |
|---|---|---|---|
| A | `@` (hadramout.center) | `161.97.75.64` | at the switch (replaces the old site's target) |
| AAAA | `@` | `2a02:c207:2363:4844::1` | with the A record |
| CNAME | `www` | `hadramout.center` | at the switch (nginx redirects `www` to the apex) |
| A | `staging` | `161.97.75.64` | now (review copy for future updates) |
| A | `docs` | `161.97.75.64` | now (the platform book) |
| — | `old` | added as a **custom domain of the old site's Cloudflare Workers/Pages project** (not a plain record) | before the switch |
| — | `media`, `files` | **unchanged** (R2 custom domains; the new platform reads the old files from them until they are copied) | — |

Cloudflare settings for the zone: SSL/TLS mode **Full (strict)**; an **Origin Certificate** for `hadramout.center, *.hadramout.center`
(SSL/TLS → Origin Server → Create, 15 years) installed on the server as `data/conf/nginx/hadramout-center/origin-hc.{pem,key}`;
"Always Use HTTPS" on; upload limit is 100 MB on the free plan (the site allows 100 MB).

## E-mail sent by the platform (password resets, order and form notifications)

The mailboxes stay on Google Workspace. Two ways to send the platform's mail, no MX change in either:

1. **Recommended: a `noreply@hadramout.center` mailbox in the Center's Google Workspace** with an app password, used as SMTP
   (`smtp.gmail.com:587`). Already covered by the SPF record; turn on DKIM signing in the Google admin console
   (it adds one `google._domainkey` TXT record).
2. Novixa's mail server (mailcow, `mail.novixa.dev`): add `a:mail.novixa.dev` to the existing SPF record and the DKIM
   record mailcow generates for the domain.

Plus, in both cases, a DMARC record if the Center has none (none was found):

| Type | Name | Content |
|---|---|---|
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:<a mailbox of the Center>` (move to `p=quarantine` after two clean weeks) |

## Order of the switch

1. `staging` and `docs` records now; certificate and nginx blocks on the server.
2. `old` custom domain on the old project; check https://old.hadramout.center opens the old site.
3. Apex `A`/`AAAA` and `www` to the server; `SITE_URL=https://hadramout.center`, `SITE_ENV=production`, recreate the container.
4. `node scripts/cutover-check.mjs https://hadramout.center --expect production`; submit the sitemap in Search Console.
5. Rollback at any moment: point the apex back to the old target (minutes, Cloudflare proxied records change at once).

## The platform book (docs)

The book is a static site built from `docs-site/` (`npm run docs:build` → `public/docs`, HTML + PDF in Arabic and English) and
served by the app at `/docs/` (e.g. https://hadramout-center.novixa.dev/docs/ar/index.html). For `docs.hadramout.center`,
the nginx block for that name proxies to the same container and rewrites `/` to `/docs/` — no second server or deploy.
Kept inside the same site rather than a separate one because it then ships with every release (always matching the
platform), needs no extra hosting, and is still reachable at its own sub-domain.
