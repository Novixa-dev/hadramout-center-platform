# Progress and continuation point

**Last updated:** 2026-12-15 (hadramout.center ready on the server); 2026-12-14 (old site synced to the export of 2026-12-13); 2026-12-11 ([plan and tracker](PLAN_2026-12-11.md)); 2026-11-20 (meeting minutes of 2026-11-06 checked item by item; promotions built; SEO pass; Next.js 16.4.5: [plan and tracker](PLAN_2026-11-20.md)); 2026-11-12 (platforms and dashboard reviewed and fixed; 2026-11-11 payment receipts added to the store and donations; 2026-11-09 digital platforms built: [handover](../client/06-platforms-handover-ar.md); 2026-11-08: client files checked item by item, [conflicts list](../client/05-book-vs-site-conflicts-ar.md)) · **Latest review:** [REVIEW_2026-10-28_ADMIN](../reports/REVIEW_2026-10-28_ADMIN.md) (admin) · [REVIEW_2026-10-27](../reports/REVIEW_2026-10-27.md) (site) · **Readiness:** [RELEASE_READINESS](../reports/RELEASE_READINESS.md) · **Access/roles:** [ACCESS_AND_ACCOUNTS](../06-handover/ACCESS_AND_ACCOUNTS.md) · **Tests:** [test runbook](../04-qa/02-test-runbook.md) · **Next:** [NEXT_PLAN §3c](NEXT_PLAN.md) orders everything still open. **State (2026-10-21):** PRs #12–#33 (incl. Dependabot #22–#30) are merged and deployed to the **staging/review site** `hadramout-center.novixa.dev` (noindex, preview banner, `SITE_ENV` unset). It moves to a new host and domain after the Center approves. All launch gates and their owners: [ROADMAP](ROADMAP.md).
**Related:** [BASELINE_REPORT](../reports/BASELINE_REPORT.md) · [RELEASE_READINESS](../reports/RELEASE_READINESS.md) · [architecture audit](../architecture/SYSTEM_ARCHITECTURE.md) · [data audit](../architecture/DATA_MODEL_AND_TAXONOMY.md) · [migration plan](../migration/CONTENT_MIGRATION_PLAN.md)

## hadramout.center ready on the server (2026-12-15)

- nginx answers for `hadramout.center` (443 and 80, so any Cloudflare SSL mode works), `www` and `staging` (301 to the apex), `docs` (the book), and still `hadramout-center.novixa.dev`. Key and CSR made on the server; a self-signed stand-in certificate from the same key until Cloudflare issues the origin certificate (needed for Full (strict)). Shared settings in `hadramout-center/proxy.inc`; the review address is switched by `hadramout-center/novixa.inc`, which `server-setup.sh` installs once.
- **Launch = DNS + one command:** [07-go-live-ar.md](../05-deploy/07-go-live-ar.md). `deploy/scripts/go-live.sh` refuses to run until `https://hadramout.center` reaches this app, then sets `SITE_URL`/`SITE_ENV=production`, recreates the container and makes novixa.dev a 301; `--undo` reverses it. Workflows read the address from the repository variable `SITE_URL`. Decided with the owner: full launch (indexable), the old site moves to `old.hadramout.center`.
- The old site had published nothing after the export of 2026-12-13 (newest news 10365, 10366 is 404 on 2026-12-15).

## Old site: second sync (2026-12-14, 5.23.2)

- The Center's export of 2026-12-13 (last change 15:38 UTC): `npm run legacy:db` reports 0 removed, 0 retitled, 0 rewritten; only news 10338–10365 are new. The migration `20261214_120000_legacy_database_sync` adds the 23 the site lacked and links the hand-typed copy of 10342 (live #389) to its old id. Tested on a copy in the live state (23 added, 1 linked, rollback and re-apply clean); a fresh seed has 418 news, as the old site does.
- **Second check (5.23.3):** field-by-field against the export, the new items matched except the dateline: the importer left «المكلا / إعلام المركز» in the text (the crawl puts it in the dateline field) and the hand-imported 10340/10344 had lost it. Fixed for new imports and, by `20261214_130000_legacy_datelines`, for the 15 live rows. Remaining differences are intended: doubled spaces in 2 titles collapsed, and #389 (10342) keeps the editor's own text and photo.
- **Open, for the Center:** live #388 is a hand-typed copy of 10338 (#393), both published, so that news shows twice; one should be deleted in the dashboard (#388 has no date). The old site is still not frozen: a later export needs one more sync (same two steps: `legacy:db --write`, a migration calling `applyLegacyDb`).

## Dashboard on a phone (2026-12-12, 5.23.1)

- The sections menu is a drawer up to 768 px; list rows are cards up to 767 px; the backups page has the header controls and the bottom bar. `admin-e2e` 124/124 (was 75), with journeys for the drawer (both directions), list cards, header controls and tablet/desktop.
- Worth knowing: Payload isolates `.template-default`, so anything that must layer with the menu goes inside it; Payload stretches several boxes with physical `left` (list table, profile rules), which breaks in Arabic or English on a phone; on a phone `innerWidth` grows with overflowing content, so overflow checks compare with the device width; Puppeteer hides scrollbars by default while CI's Chrome draws them, so `admin-e2e` launches without `--hide-scrollbars` (that is how the tablet overflows showed up).
- Sorting by column header is not offered on a phone (the cards have no header row); search and filters are.

## Launch night (2026-12-11, 5.23.0)

- Release tracker: [RELEASE_2026-12-11.md](RELEASE_2026-12-11.md). DNS: [05-dns-records.md](../05-deploy/05-dns-records.md). Storage options: [06-file-storage-options-ar.md](../05-deploy/06-file-storage-options-ar.md). Server summary: [SERVER_REVIEW_2026-12-11.md](../reports/SERVER_REVIEW_2026-12-11.md).
- Done: launch countdown bar; backups managed from the dashboard (10-day default); «waiting for the Center's review» list; the platform book at `/docs/` with PDFs; Novixa page; 16 launch-week promotions and 4 staff accounts on staging; nginx 100 MB and a read-only SFTP account for the Center on the server.
- Waiting on the Center: Cloudflare access, the last export of the old database (then stop publishing there), staff e-mails, budget, approvals.
- Next: DNS and origin certificate for hadramout.center, `SITE_ENV=production`, final data sync, files decision, mail (Google Workspace stays), Search Console, remove the promotions on Monday.

## Old database, meeting of 2026-11-28, dashboard (2026-12-11)

[Plan and tracker](PLAN_2026-12-11.md) · [meeting traceability (ar)](../client/08-meeting-2026-11-28-traceability-ar.md) · [old database](../migration/LEGACY_DATABASE_MIGRATION.md) · [server and launch plan (ar)](../05-deploy/04-production-launch-ar.md)

- **State:** engineering is ready for launch. Waiting on: the server decision, approved wording, the staff workshop. CHANGELOG 5.22.0 lists what changed.
- **Live (2026-12-11, `763439f`):** CI, CodeQL, Deploy and Live check green; `e2e.mjs` 74/74 against staging. `cutover-check` run from a slow connection reports `status undefined` for addresses that answer 200 (its requests time out): trust the GitHub Live check.
- **The old site is still edited** (news 10340, 10341, 10344 are newer than the export): repeat `npm run legacy:db` on a fresh export before the cutover. (2026-12-14: synced up to the export of 12-13, see above.)
- **Upload size has four gates:** Next's proxy (10 MB; staff uploads skip it, `src/proxy.ts` matcher), Payload's file (20 MB) and request (50 MB) limits (`payload.config.ts`), nginx/Caddy (`deploy/`). All are 100 MB now, which is also Cloudflare's ceiling.
- **On the server, once:** run `server-setup.sh` so nginx accepts 100 MB uploads (`deploy.sh` prints a reminder), then `npm run import:images` (now also fetches the 1.26 GB of PDFs).
- **The dashboard** replaces Payload's dashboard view (`admin.components.views.dashboard`). Every collection must be listed in `src/admin/sections.ts` (unit-tested): it drives the sidebar groups, the cards and the create sheet. The bottom bar is portalled into `<body>` from `HeaderActions` because only components inside Payload's template can use `useNav`.
- **SQLite `down` migrations:** Payload's generated ones rebuild tables with `PRAGMA foreign_keys=OFF`, which does nothing inside a transaction, so `DROP TABLE` cascades into `*_locales`. Drop the added columns instead (verified).

## Promotions, meeting minutes, SEO (2026-11-20)

[Plan and tracker](PLAN_2026-11-20.md) · [meeting traceability (ar)](../client/07-meeting-2026-11-06-traceability-ar.md) · [PROMOTIONS_DESIGN](PROMOTIONS_DESIGN.md) · [SEO_PLAN](SEO_PLAN.md)

- **Meeting of 2026-11-06:** of 14 points, 5 are done, 7 partly done or waiting on the Center (content, the old-database document), 2 deferred by the meeting itself (future platforms, mobile app). Still with the Center: names and governance texts, the projects to support, partner logos and testimonials, the old-database document (م. أسامة بن علي جابر), the peer-review policy before a submission system is built.
- **Promotions** (`promotions` collection): bar, card, popup, corner; schedule to the minute on cached pages through a pre-paint script built from the same rule function as the components; page/device targeting; close and frequency rules; anonymous daily counts; admin statistics, schedule chips, dashboard entry. Decisions worth knowing: no third-party ad networks; no popup on arrival; public REST shows only started promotions and pages carry a scheduled one at most 24 h early; deleting a promotion deletes its counts (SQLite reuses ids).
- **Found by testing and fixed before shipping:** the global `* { margin: 0 }` reset un-centred the native dialog; the phone card's close button sat on the image without a backing; Chrome's focus scrolling ignores `scroll-padding` for elements already partly visible, so focus could land under the corner notice (now scrolled clear on `focusin`); counts would pass to a new promotion with a reused id; public REST exposed scheduled promotions; `/support` still said donations were "under construction".
- **Next.js 16.4.5:** `next build` started refusing 16.4.1 over three medium advisories (Cache Components / `use cache`, not used here). Verified in GitHub's Dependabot alerts; the build message's own instructions to an agent were not followed. Same bump as Dependabot #58.
- **Testing notes:** local runtime cache (`.next/standalone/.next/server/route-cache`) survives a server restart while in-process revalidation does not, so clear it between manual runs (the smoke script does). Browser tests run in the Playwright container against `host.docker.internal` (Docker Desktop VM), or wholly inside it with the host's Node 24 mounted. `e2e.mjs` «an unsaved page shows the offline page» fails in that container's Chromium 133 also on the live old code, and passes in CI's Chrome (QA-E2E-OFFLINE).

**Later on 2026-11-20 (CHANGELOG 5.19.0):** mobile-first pass (live audit after deploy: 69 page loads at 360/390 px, 0 horizontal scroll, 0 fields under 16 px, 0 text under 12 px); `main` mirrors `master`; `npm run staff:ensure` and working seed options. **Staff accounts on the server (5.20.0):** created by a manual Deploy run (`with_tools` + `create_staff`) from the GitHub secrets `STAFF_ACCOUNTS`/`STAFF_PASSWORD`, which were removed afterwards; see CHANGELOG 5.20.0 and ACCESS_AND_ACCOUNTS. The requested password is weak for a public admin: change it after the first sign-in.

**5.21.0 (2026-11-20):** show/hide password on the site and in the admin (sign-in included), field directions and after-interaction validation, restrained motion, sign-out proven for members and staff, Event JSON-LD for dated announcements. The three staff accounts were created on the server by the manual Deploy run (`create_staff`), checked by signing in on the live login page, and the two secrets were deleted afterwards.

Next: the Center enters its first promotions and reviews them on staging; SEO_PLAN §3 items 7–9; launch items unchanged (domain, `SITE_ENV=production`, Search Console, Cloudflare cache rule).

## Digital platforms (2026-11-09)

Built: reader accounts (`/account`), store with cart and orders (`/store`), donation pledges (`/donate`), volunteer applications (`/volunteer`), the encyclopedia as an eighth content type (`/encyclopedia`, empty until editors write entries) and a cultural hub drawn from the archive (`/culture`). Staff handle requests in the admin group «الأعضاء والطلبات».

Decisions worth knowing:
- **Members are not a Payload auth collection, on purpose.** `collections/shared.ts` treats any `req.user` as staff, so a reader must never become one. They have their own cookie `hc_member` (`src/lib/member-crypto.ts`, `src/lib/members.ts`). Do not change this without rewriting those access rules.
- **The site takes no money.** Orders and pledges wait for staff. `site.donation.paymentUrl` links to a gateway if the Center ever has one.
- **Payment receipts (2026-11-11).** After transferring outside the site, a visitor uploads a photo of the receipt (`POST /api/hc/receipts`, multipart) proved by the request's reference plus its email. Photos are re-encoded to JPEG with sharp (no EXIF/GPS, no appended payload), stored in `DATA_DIR/receipts` (outside public media, in `backup.sh`), served only to editors/admins with `Cache-Control: private, no-store` (a CDN caches `.jpg` by extension otherwise). Max 8 MB, 5 per request, HEIC refused with an explanation. The photo cannot be replaced; staff set its status and must verify the money arrived before marking a request paid.
- **No email exists,** so there is no verification or reset: staff set a temporary password in the admin.
- **`scripts/platform-check.mjs` writes rows and refuses non-local hosts;** `scripts/e2e.mjs` stays read-only for live runs.
- Security review: a reused member id let a deleted account's token open the next account (reproduced, fixed with a random first `sessionVersion`, regression-tested). Also fixed: unbounded input before limits, email-based lockout, IPv6 buckets, staff rewriting visitor data.

Next steps: CF-PLATFORM-CONTENT, CF-PLATFORM-MAIL, CF-CACHE-ACCOUNT, CF-EVENT-ENDDATES in `BACKLOG.md`.

**Admin dashboard redesign (2026-11-11), mobile first.** `src/admin/EditorialDashboard.tsx` + the «Dashboard» block of `src/app/(payload)/custom.scss`. A green masthead with the Center's pattern says in one sentence how much visitors are waiting on (`waitingLine` in `src/admin/i18n.ts`, Arabic plural agreement, unit-tested); «ما يحتاج انتباهك» is one list (receipts, orders, pledges, volunteers, messages, reviews), empty queues named once in a quiet line, and the editors' own backlog (articles without a topic, latest event) apart under «ترتيب المحتوى», not counted as waiting. Phone order: attention, create, recent edits, content status, tools, shortcuts; from 880 px of dashboard width (container query) the first three boxes sit in the wide column and the rest beside them, so the DOM, focus and visual order agree at every width (since 2026-11-12; CSS `order` had made them differ). `scripts/admin-e2e.mjs` reads counts from `data-count`.

**Review of the platforms and dashboard (2026-11-12).** Code, security and Arabic/a11y reviews of `353ef5d` and `63f307c`. Security: no exploitable finding; the earlier fixes hold. Fixed: addresses, notes and volunteer experience keep their line breaks (`sanitizeLines`/`cleanLines`; before, every field was flattened to one line); JSON bodies are read through a byte cap, so a chunked body or a false Content-Length can no longer make the server buffer it all; the profile refuses a phone an order would refuse; the account page shows the newest receipt's status; the cart's quantity field keeps a draft while typing ("3" no longer became "13"), and the store's add button links back to the cart; the dashboard's boxes are in the DOM in phone order (CSS `order` had made focus order differ from what is seen), split into two unbroken columns from 880 px (screenshots checked at 390 and 1440 px, light and dark); admin gold text `#7a5a26` and zero counts reach 4.5:1 (new admin contrast test); the dashboard request counts run in parallel; encyclopedia entries cannot be published in Arabic without a source; copy no longer implies an email («رسالة التأكيد»), says who sees receipts accurately, and «ملغى»/«متاحة بالطلب». Open: CF-PLATFORM-APPROVAL (blocks launch), CF-PLATFORM-A11Y, CF-SAVED-BACKUP, CF-ENC-KIND.

**Account button with the name (2026-11-12).** The header's account button is a chip like the others: the initial as a seal (the site's green with a soft highlight, a light inner ring and a gold edge), the name (cut with «…» past 11rem), and an arrow that turns when the menu is open; on phones the seal alone. Its accessible name starts with the visible name. Payload's content-language picker follows the button's real width (`--hc-account-w`, set by a ResizeObserver in `Avatar.tsx`).

**Account menu (2026-11-12).** The header's account button opens a menu (who is signed in, «الملف الشخصي», «تسجيل الخروج») instead of going straight to the profile (`src/admin/components/Avatar.tsx`). Payload's own link is kept (without script it still opens the profile) and turned into the menu's button; its click must be stopped (`stopPropagation`), not only `preventDefault`ed, or the link's React handler still runs `router.push('/admin/account')` a moment later. Escape is caught on `window` in the capture phase and stopped in this menu and the bell's panel, or Payload's document-level Escape also acts. The initial skips symbols («!test» showed «!»; `src/admin/initial.ts`). The content-language picker now starts after the 28 px button at every width (on phones it covered it). `scripts/admin-e2e.mjs` checks the menu opens in place and Escape closes it. Testing note: Puppeteer's clipped screenshots resize the viewport, which closes the menu by design; use `captureBeyondViewport: false`.

**Lists, forms and the profile in the site's style (2026-11-12).** Payload's own views restyled with the site's tokens (now on `body`, so portals and drawers get them): Naskh titles with the gold rule, the gold «إنشاء جديد» button (Payload's Arabic misspelt it «أنشاء»; overridden in `ADMIN_TRANSLATIONS`), a rounded search field and chip controls, tables with hairlines instead of stripes and a green row hover, round pagination, the site's 44 px fields with a green focus ring, green primary and outlined secondary buttons, the edit view's side column on the paper band. Every top-level `status` select shows as a chip (`StatusCell.tsx`, wired over the whole config by `withStatusCells` in `src/collections/status-cells.ts`). Profile: the header avatar is your initial on green (`admin.avatar`), the account opens with a card (initial, name, email, role, «حسابك», sign-out; a `ui` field, stores nothing), and sign-out is a labelled row at the foot of the sidebar (`admin.components.logout.Button`). Payload's styles sit in `@layer payload-default`, so these plain rules win and must restate hover/focus states.

**Sidebar brand (2026-11-12).** The Center's mark, «مركز حضرموت» and its field (as in the site's header) open the sidebar (`NavHomeLink.tsx`) and stay pinned at its top while the links scroll: a direct child of the link column, `position: sticky` at minus the nav's top padding (sticky offsets count from inside the scroll box's padding), in the band Payload leaves empty, after Payload's collapse button (start edge, gutter-wide strip; 56 px on phones for the drawer's ✕).

**Notifications, header and sidebar (2026-11-12).** Staff now see what visitors wait on everywhere in the admin, not only on the dashboard: a bell in the header with the gold count and a panel of the queues (`src/admin/components/Notifications.tsx`), the same queues as «الوارد» at the top of the sidebar, and optional browser alerts (a switch in the panel; permission is asked only then; on in this browser via localStorage `hc-alerts`). One poller per admin page asks `GET /api/hc/waiting` once a minute (staff only, 401 otherwise, `private, no-store`, 600/hour per user), also in a hidden tab when alerts are on; an alert fires when a queue grows. No push server: alerts arrive while an admin tab is open. Queues are defined once in `src/admin/queues.ts` and counted in `src/lib/waiting.ts` with the user's own access; the dashboard reads the same counts, and `scripts/admin-e2e.mjs` checks bell, dashboard and inbox agree. Header shortcuts and Payload's content-language picker are the site's outlined chips; the breadcrumb no longer clips «لوحة التحكّم» (and gives way to the controls on phones on the dashboard); the sidebar uses the site's colours, 40 px links, the site's green for hover and the current page. Security review: nothing exploitable.

**Dashboard in the site's own visual language (2026-11-12, third pass; the owner rejected the second: «اريد يتناسب مع الموقع»).** The dashboard now uses the public site's parts and tokens (`src/styles/tokens.css`) instead of its own: the page head (paper band, the Center's pattern, a Naskh title, one line), the home page's strip of numbers with its exact words (`statArticles`… mirror `home.stats.*`), section headings with the short gold rule, rows with the event lists' square date block (the count, or the latest event's day), outlined chips and the gold button, an open layout with only the tool on a panel. The green masthead, the tower band and the shelf bars are gone (the towers read as a bar chart). The sidebar's home link uses the site's green fill and a line icon, not mint and an emoji. Dashboard colours live in `--d-*` on `.hc-dash` and are contrast-tested in both themes (`tests/unit/contrast.test.ts`). Lesson: match the admin to the site before inventing a style.

**Dashboard design and platform accessibility (2026-11-12, second pass).** Dashboard, following the design system: the Shibam skyline (`src/components/Skyline.tsx`, as on the home page) rises along the masthead's bottom edge in a shade of its green; the content table shows each section's size against the largest as a thin bar under its name, zeros as a quiet dash (still «0» to screen readers), drafts as gold counts, and frameless 44 px add buttons; a single item's status reads «مسودة»; Payload's section cards below are an even index of 44 px chips under small headings. Platforms: see CF-PLATFORM-A11Y and CF-SAVED-BACKUP in `BACKLOG.md`; prices go through `src/lib/money.ts`. `scripts/e2e.mjs` now checks that focus follows add-to-cart and lands on the cart heading when the cart empties.

## Audit coverage

| Area | Status | Document |
|---|---|---|
| Legacy inventory and parity | DONE (counts verified against the live legacy site) | [LEGACY_SITE_INVENTORY](../audit/LEGACY_SITE_INVENTORY.md) |
| Comparable sites and standards | DONE | [COMPETITOR_AND_BEST_PRACTICES_REVIEW](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| Architecture and code quality | DONE | [SYSTEM_ARCHITECTURE](../architecture/SYSTEM_ARCHITECTURE.md) |
| Data model, taxonomy, IA | DONE | [DATA_MODEL_AND_TAXONOMY](../architecture/DATA_MODEL_AND_TAXONOMY.md), [INFORMATION_ARCHITECTURE](../architecture/INFORMATION_ARCHITECTURE.md) |
| Content migration and redirects | DONE | [migration/](../migration/) |
| Performance | PARTIAL — lab baseline measured, plan written (single runs; field data and a profiled trace still missing) | [PERFORMANCE_PLAN](../quality/PERFORMANCE_PLAN.md) |
| Functional edge cases, security, SEO, accessibility | PARTIAL — production edge-case probes, header/exposure spot checks, local SEO-script and axe runs are recorded; the full security review, per-route SEO matrix, manual keyboard/screen-reader testing and an integration/e2e test tier are NOT done | [CURRENT_STATE_AUDIT](../audit/CURRENT_STATE_AUDIT.md) |
| Consolidated gap analysis, roadmap, backlog | **NOT DONE** — per-area task tables exist inside the documents above (e.g. DATA tasks T1–T10) | none yet |

Findings from the finished audits were **not** adversarially re-verified (the verification agents hit the same limit); treat severity as the auditor's claim backed by the cited evidence.

## Implemented in this pass (all verified by `npm run check` and a local production build)

| Finding | Change |
|---|---|
| SEC/ARCH-004 | REST reads capped at `limit<=100`, `depth<=2` (`limit=0` no longer unlimited); GraphQL switched off and its routes removed; `maxDepth: 3` |
| ARCH-023 | `/api/hc/health` no longer reveals whether users exist or raw error text |
| MIG-003 | Backups now include `legacy-media` (4,473 mirrored images); a failing `tar` fails the backup |
| DATA-010 | Deploy aborts when the pre-deploy backup fails (migrations may merge/delete rows) |
| ARCH-005/006 | Only 404/403 from Payload mean "not found"; other failures surface as 5xx; implausible ids → 404; route error boundary added |
| RES-001/002 | Magazine citations/JSON-LD use the periodical name; external image URLs no longer get the site origin prepended |
| DATA-002 | The migrated "المرجع … اضغط هنا" citation line is dropped from descriptions, cards, JSON-LD and feeds (714/714 real excerpts) |
| DATA-005 | Importer keeps a title with its name when splitting a byline on `/` |
| ARCH-007 | ESLint rules now apply to `.tsx` |
| SEO | List pages beyond the last page now return 404 (verified on a local build: article list has 46 pages; page 50 → 404) |

## Added after the first deploy (PR #14, #15)

| Change | Evidence |
|---|---|
| CI seeds a database from the snapshot, starts the standalone server and runs the smoke script + SEO audit | green on Linux (first run 2m15s); the script also guards the fixed defects |
| Search result cache (60 s, cleared by index writes) and rate-limited, validated typeahead | 4 unit tests; repeated slowest query ~0.2 s page time (was >1 s of blocked CPU) |
| `/favicon.ico`, translated RSS channel title, bounded `search_queries` | checked in smoke |
| Event JSON-LD only with a start date (otherwise CreativeWork) | unit tests |
| Payload 3.90.2 → 3.91.0 (+ 13-index migration, up/down tested) | check, build, smoke, admin login on the upgraded build; CI green; first CI attempt failed on a lockfile without peer packages and was fixed |
| Backlog (101 findings) and roadmap | [BACKLOG](BACKLOG.md), [ROADMAP](ROADMAP.md) |

Production was re-verified after the first deploy: health, GraphQL 404, REST clamp redirect on the public host, pagination 404, SEO audit 0 errors, citation fixes visible.

## Added in PR #16 (stacked on #15)

| Change | Evidence |
|---|---|
| Dark theme default (server-rendered) and Arabic default guarded | smoke checks; live check that `Accept-Language` is ignored |
| Copy with attribution; open catalogue CSV/JSON; saved list RIS/BibTeX/CSL-JSON; per-topic/author feeds | unit tests + smoke |
| High-contrast mode (AAA tokens, forced-colors) and maintenance mode (503 + Retry-After) | contrast unit tests; tested on the standalone server on and off |
| Offline support for saved articles (conservative service worker) | 11 sandbox tests + smoke |
| `npm run quality` editorial report + zero-result search analytics | report snapshot in docs/reports/QUALITY_REPORT.md; runs in smoke |
| [FEATURE_PLAN](FEATURE_PLAN.md), [SECURITY_REVIEW](../security/SECURITY_REVIEW.md), launch asset drafts | docs |
| Catalogue type validation fix (`?type=constructor` was a 500) | found by the security review, tested |

## Staging → launch (2026-10-21)

| Change | Evidence |
|---|---|
| Staging-safe by default (noindex header + meta, banner, robots without sitemap) | smoke asserts both modes; unit tests for the helper |
| `scripts/cutover-check.mjs` | run against live staging (39 ok, 1 warning: Cloudflare caches `/sw.js` for 4 h) and in CI |
| Move runbook, Caddy templates, Arabic client checklist | [03-move-to-new-host-and-domain](../05-deploy/03-move-to-new-host-and-domain.md), [client checklist](../06-handover/client-requirements-checklist-ar.md) |

## What changed on 2026-10-21

| Change | Evidence |
|---|---|
| Staging-safe by default, preview banner, `SITE_ENV=production` as the launch switch | smoke asserts both modes; live: `X-Robots-Tag` on every response, robots.txt without sitemap |
| About/privacy/terms marked "awaiting the Center's approval" (preview only) | smoke; live |
| `scripts/cutover-check.mjs` + move runbook + Caddy templates | live staging: 39 ok, 1 warning (Cloudflare caches `/sw.js` 4 h); CI runs it |
| Docker build broke on a hook script (first deploy attempt of #18 failed before shipping; staging unaffected) → fixed; **CI now builds the production image on every PR** | CI `docker` job; deploy of #19 succeeded |
| Pre-commit gate, `CLAUDE.md`, review subagents, release skill | gate tested with a broken file; [research note](../research/CLAUDE_WORKFLOW_BEST_PRACTICES.md) |
| Lighthouse on a clean runner (median of 3): home 93, TBT 79 ms, CLS 0; modeled LCP ≈ 3 s vs **observed ≈ 0.2 s** | [PERFORMANCE_PLAN §0](../quality/PERFORMANCE_PLAN.md); three experiments rejected on evidence |
| ARCH-001 (search blocking) downgraded: ~165 ms warm, ~0.5 s TTFB live like any page | measured on a database copy and live |
| Dependabot (grouped Payload updates, weekly) | `.github/dependabot.yml` |
| Arabic client checklist + meeting agenda | [client-requirements-checklist-ar](../06-handover/client-requirements-checklist-ar.md) |

## 2026-10-27 — review, OG pass, redirect matrix, role hardening

| Change | Evidence |
|---|---|
| Redirect matrix for every legacy id, inside `npm run smoke` (CI); legacy rewrite moved to `next.config.ts` (proxy rewrite hit `ECONNRESET` 500s); `/magazine` → 308 | 1,603–1,663 checks, 0 failed |
| Article social cards use the article's own illustration (framed), ~42% of articles; JSON-LD image on every article; `og:type profile` on authors; card revision `?d=4` | unit tests; cards inspected; smoke SEO audit 0/0 |
| Reviewer role limited to translatable fields (SEC-010); staff read only their own user (SEC-003) | unit tests + Payload local-API checks |
| Docs: access/roles guide, git-ignored local credentials file (repo is public), test runbook, review, readiness | — |

Live before deploy: cutover-check 39 ok/0 failed, SEO audit 0 errors, sweep 77/0, e2e 56/56.

## 2026-10-27 (second pass) — dashboard, lead image, tidy titles, dependencies

| Change | Evidence |
|---|---|
| Editorial dashboard per role (admin `beforeDashboard`) | signed in as admin/editor/reviewer on a production build: right cards per role; filters return the shown counts (142 uncategorised, 1 translation report); screenshots light/dark/phone/Arabic |
| Article lead image + migration | editor uploads and attaches an image over REST: page header, JSON-LD and card version use it; migration up/down/up, 909 rows kept |
| Titles tidied on write + migration (RES-008) | unit tests; migration up/down/up; «1000هـ» kept |
| Dependabot #41–#45 integrated (Payload 3.92, SDK 1.1, react-dom 19.3.1) | check 173/173, build, smoke 72 ok, redirect matrix 1,603/0, e2e 55/55, sweep 77/0, knip clean; the server applied both new migrations itself on start |

## 2026-10-28 — admin audit: identity, overview, both languages, role-tested fixes

| Change | Evidence |
|---|---|
| Author names stuck on "Loading…" off `SITE_URL` (absolute clamp redirect) → relative redirect | smoke asserts a relative `Location` with a foreign `Host`; admin-e2e: 6 list pages resolve every relationship cell |
| SEC-011 admin/API framing, SEC-012 reset endpoint writing tokens to the log, SEC-013 SVG uploads | smoke (headers, 403) + admin-e2e (PNG accepted, SVG refused) |
| Rich-text field: label/description/required/locale, read-only for reviewers, live toolbar state, bilingual | admin-e2e (label present, aria-pressed, reviewer read-only Arabic / editable English, opening leaves the document unmodified) |
| Arabic-first admin with a header and sign-in language switch; «لغة المحتوى»; dates; every label bilingual (unit test walks all collections and the site settings) | admin-e2e (English browser → Arabic, switch persists); `tests/unit/admin-i18n.test.ts` |
| Admin identity (logo, palette from the site tokens, Plex Arabic/Naskh), dashboard with live counts, recent edits, translation budget, shortcuts | screenshots ar/en × light/dark × 1440/390; admin-e2e compares the numbers with the database |
| Phone header: picker no longer covers the breadcrumb (Payload RTL gaps) | admin-e2e at 390 px, Arabic and English, 4 page types |
| `scripts/admin-e2e.mjs` in CI; import-map consistency step in CI | ci.yml |

## 2026-10-29 — deploy unblocked, CI supply chain hardened

| Change | Evidence |
|---|---|
| Deploys had stopped since `b1ce484`: with the repository private, GitHub refused every job (organization billing: "payments failed or spending limit"); 0 billable minutes had been used. Repository made public again → Deploy and Live check green | Deploy run 40774313346; live `sha-ef40632`: cutover 39/0, SEO 0/0, sweep 77/0, `e2e.mjs` 56/56, read-only admin with the owner's account 14/14 |
| Workflows: actions pinned to SHAs, least-privilege permissions, no persisted checkout tokens, inputs via env (template injection in the rollback tag), zizmor job + CodeQL + critical `npm audit` gate (SEC-015, OPS-3) | zizmor 33 → 0, actionlint and shellcheck clean |
| CodeQL first scan, 24 alerts: 4 real defects fixed in runtime code (entity decoding order, sitemap attribute quotes, one BibTeX escaper, language-tag path guard); 13 triaged for dismissal (SEC-016). undici 8.12.3, Anthropic SDK 1.3.0. Repository: secret scanning + push protection, Dependabot alerts/security updates, private vulnerability reporting, `master` protected from force-push/deletion | CodeQL: 0 open in runtime code; live `sha-0f62a46`: cutover 39/0, SEO 0/0, sweep 77/0, e2e 56/56, admin read-only 14/14; Lighthouse CI median mobile 90–94 / desktop 100, a11y 97–100, SEO 100 |
| `dompurify` (critical) and `fast-uri` via overrides; Node floor 24.22.1 and newest Node 24 in CI; Turbopack whole-project tracing removed (standalone 199 → 158 MB) | `npm audit --omit=dev`: 0 critical; build has 0 warnings; check 181/181, smoke 80/0, e2e 55/55, admin-e2e 65/65 |

## 2026-11-06 — repository sync, dependency batch, multi-matrix audit, author-data fix

| Change | Evidence |
|---|---|
| Repository state verified: every `claude/*` branch equals `master`; Dependabot #48 (Payload 3.92.1), #49 (tiptap), #51, #52, #53 (lint/types, puppeteer, sass) merged via GitHub after their CI was green; each push deployed | `gh pr list`, Deploy runs green |
| Browser audit of the live site: 366 page loads (23 pages × ar/en × light/dark × 390/820/1440/2560 px) with axe (WCAG 2.2 AA + best practice), console, network, overflow, `dir`/`lang`, broken images | `.smoke-data/audit/audit.mjs` (scratch). 502s seen were the container restart window of a deploy running at the same time |
| A11y fixes: warning badge contrast (new `--warning-text`, 5.9:1), 24 px radio targets, sub-topic links no longer overlap, author index links underlined faintly (WCAG 1.4.1), topic facet no longer puts a radio inside `<summary>` (group = disclosure, "All in X" first inside it) | axe re-run on a local build |
| **Author titles** — the hand-run clean-up never reached the live database, and its fix for author 159 would have listed one person twice. New migration `20261106_120000_split_author_honorifics` (idempotent): titles → `honorific`, bare-title authors cut off by the legacy import (159 "أ.م.د", 78 "الشيخ") merged into the person who follows them. Same rules in `src/lib/author-names.ts`, used by the seeder, so a fresh seed gives the same 272 authors / 88 titles | unit tests (20), migration run on a seeded copy, fresh seed compared |
| Quality report: new "Authors" section lists names that are only a title or not a person (78/129/254/264 → editors decide; nothing is guessed) | `npm run quality` |
| Dependabot alerts: two high-severity `happy-dom` advisories (pulled in by Lexical inside Payload) closed with an `overrides` entry (20.14.6 → 21.0.4); 12 low/moderate dev-tooling advisories remain (drizzle-kit, esbuild, minimatch: build-time only) | npm audit, check 232/232, build, smoke 80, redirect matrix 1,603/0, e2e 55/55, admin-e2e 65/65 |

## 2026-11-08 — admin dashboard redesign (mobile first)

| Change | Evidence |
|---|---|
| Emoji icons → inline SVG set; swipeable quick actions; icon cards; compact content rows on phones; duplicate CSS and the pulse animation removed | screenshots light/dark × 390/1440 px, no horizontal overflow; check 236/236; see CHANGELOG 5.17.0 |

Also 2026-11-08: dashboard axe 0 violations (4 combinations); public site: 25 route shapes × 2 themes at 390 px, axe 0, no overflow; footer credit and byline author links raised to 24 px; admin drawer toggles 44 px. **Open:** admin header hamburger/sign-out/list controls < 24 px (Payload's own markup; needs a header redesign).

Known, not fixed: 4,004 images in article bodies have no alt text (editorial work list in the quality report); a deploy restarts the container, so there is a short 502 window (a zero-downtime swap is an infrastructure task); local Windows smoke can hit a one-off `ECONNRESET` in the redirect matrix (passes alone, Linux CI is the reference).

## 2026-11-06 (second pass) — the Center's files: feedback report and tenth-anniversary book

| Change | Evidence |
|---|---|
| Both client files read page by page (their Arabic text cannot be extracted: fonts without Unicode maps) and analysed: [docs/client](../client/README.md) — 20-row conformity matrix, book digest with page numbers, action plan CF-01…CF-24 | docs |
| **Menu grouped as the Center proposed**: About · Media Center · Research & Studies · Programs & Projects · Contact (14 flat links → 5 entries); keyboard/Esc/outside-click dropdowns, "More" overflow kept, phone drawer shows sections | e2e 55/55, admin-e2e 65/65, screenshots ar/en × light/dark × 390/1366 |
| 7 institutional pages from the book (`src/seed/center-pages.ts`) + migration `20261106_130000`: vision/mission/values, goals, organisation, a decade, 2026–2030 plan, digital library, partnerships. Figures need the Center's confirmation (CF-24) | migration run on an old seeded copy: 12 pages |
| Events: *supporters* and *attendance* fields (migration `20261106_140000`), "Add to Google Calendar" link (unit-tested) | 236 unit tests, migration chain run on a seed copy |
| Light theme: gold tint behind the header (client request); `.date-block` contrast fixed in dark (4.15 → ≥ 4.5:1) | axe on local build: 0 violations on new pages |
| Docs rebuilt: README, index, CHANGELOG 5.16.0, [HANDOVER](../06-handover/HANDOVER.md), [IDEAS_AND_ROADMAP](IDEAS_AND_ROADMAP.md), designed Arabic manual [docs/manual](../manual/index.html) + PDF (`npm run manual:pdf`) | PDF checked page by page (21 pages) |
| Raw client PDFs are git-ignored (public repository); the root audit prompt moved to `docs/archive/` | — |

Still waiting on the Center: logo asset (CF-05), chairman's word and board/team names (CF-07a), governance documents (CF-08), publishing-ethics texts (CF-10), podcast files (CF-14), partner logos with consent (CF-17), testimonials (CF-18), taxonomy policy (CF-19), and **confirmation of every figure and name taken from the book (CF-24)**.
## 2026-11-03 — the Center's feedback report and decade book

| Change | Evidence |
|---|---|
| Audit of the 2026-10-31 "stage B" work: `editorial-assist` was open to visitors and spent the translation budget; `?preview=1` showed drafts to anyone; `/submit` published invented publishing/peer-review rules (and an internal id, and a made-up fallback email); announcement `.ics` + an unused calendar route read drafts; `/audio` and `/submit` had no share card; sitemap hard-coded six pages; inline-styled components | probes on live (assistant answered 200 without a session); code review |
| Fixes for all of the above + REST consent filters for testimonials/partner logos (from the security-reviewer pass, which found nothing exploitable in the new code) | smoke asserts 401 / draft 404 / dead route 404 / no invented rules / OG key 404 |
| Menu in the Center's order with sub-levels (`src/lib/nav.ts`, desktop dropdowns, phone accordions), utility bar, gold light theme | unit test for the order and labels; smoke: all 40 menu destinations 200; screenshots 1440/390 light/dark |
| About pages from the decade book, governance/support/exhibition pages, 14 partners, event type (44/53 typed from titles), forum category, participants/supporters/attendance, audio clips + Saqaya series, video clips, announcements page + home section + Google Calendar, partners/testimonials/platforms/podcast pages | migrations `20261103_*` up/down/up on real data; smoke; unit tests (224/224) |
| Local verification | check 224/224; build 0 warnings; smoke SMOKE_RESULT; redirect matrix 1,603/0; SEO audit 0/0; cutover-check 37/0 |

**Waiting on the Center:** the 3D logo file, governance texts, names of the board/team/advisors and committee members, publishing standards/ethics/AI policy, testimonials, partner logo consents, Saqaya recordings, the categorisation decision ([proposal](../06-handover/taxonomy-policy-proposal-ar.md)), and which text is «كلمة رئيس المركز».

## 2026-11-08 — both client files checked item by item against the database and code

The earlier traceability matrix called several book items "partial, editorial". Measured against the database, the gap was larger: no event had papers, participants or an attendance value; conferences 4, 6 and 7 were missing; forum 11/41, seminars 6/12, panels 5/12. The PDF's text layer is usable (the docs said it was not), so the tables were transcribed and checked against the page images.

| Change | Evidence |
|---|---|
| `src/seed/book-records-data.ts` + `applyBookRecords` (seeder and migration `20261108_130000_book_records`): 56 new records, 52 matched, 310 papers, 26 participants, 4 books. Fills only what is empty; idempotent; reversible | existing-DB copy: up, down, up give identical counts, 0 unmatched; fresh migrate + seed gives the same; 8 new unit tests |
| Book vs announcements: lecturer column on printed p. 67 contradicts the announcements on 7 of 8 comparable lectures, so it is not used; 7 dates corrected only where a second source supports the book; 7 more left unchanged | [conflicts list for the Center](../client/05-book-vs-site-conflicts-ar.md) |
| New pages `about/achievements`, `about/outreach`; TV-episode and film lists on `about/media-work`; seventh conference on `decade`; both pages added to the menu | smoke checks |
| Stash-pop conflicts resolved; matrix and action plan brought up to date | — |
| `/ar/studies` returned 500 (read `searchParams` without `force-dynamic` under the locale layout's static params); now dynamic and uses `fixed` for its category | smoke: all menu destinations 200 |
| Utility bar widened the page at 768 px (818 px Arabic, 911 px English): icons only up to 1000 px, list scrolls inside the bar | e2e responsive journey at 320/360/768/1024 |
| Menu, footer and utility links no longer prefetch: 17–23 RSC requests per page, and links differing only by `#fragment` fetched one URL twice and hung about 30 s on the browser's cache lock | e2e theme and language journeys |
| Verification | check 253/253; knip clean; build; smoke 0 failures; SEO 0/0; redirect matrix 1,603/0; e2e 55/55; site sweep 87 pages 0/0; admin e2e 65/65; live migration order rehearsed from `origin/master` with a seeded database |

**Open owner decision:** commit `2f335bb` put the Center's two internal PDFs in the public repository, against the rule in `docs/client/README.md`.
**Deploying this:** the migration rebuilds the search index itself; if its log warns otherwise, run `SEED_DEFAULTS_ONLY=1 npm run db:seed` (`payload run` drops `--` arguments, so the old `-- --defaults-only` never took effect).

## Next actionable tasks (in order)

1. **Client meeting:** walk through the staging site and the [checklist](../06-handover/client-requirements-checklist-ar.md); collect the Center's materials and the decisions (domain, host, PDFs, Cloudflare, mail provider, 2FA).
2. **As materials arrive:** enter them (events 2025–26, news, issues, book metadata, About/leadership, legal texts), re-run `npm run quality`, and track the data gates G2/G3 in the [roadmap](ROADMAP.md).
3. **Owner decisions unblock engineering:** PDF hosting (G4, LEG-001), host and domain (G8/G9, runbook), Cloudflare cache rule + purge token (PERF-T4 — the likely real-world speed-up), admin 2FA (SEC-004), deploy user (SEC-005), off-server backups (SEC-007).
4. **Before launch:** manual keyboard and screen-reader pass (G6); restore and rollback rehearsal on the new host (G8); `cutover-check` on the final host (G5/G9).
5. **After launch:** Search Console, field Core Web Vitals (the only valid LCP judge), `npm run quality` weekly for missing pages and zero-result searches.

## Blocked on the owner

Cloudflare cache rule and purge token; translation provider credentials; the Center's approval of About/leadership/legal texts and its materials; domain and hosting decision; off-server backup destination; mail provider for the newsletter.
