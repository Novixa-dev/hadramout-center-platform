# Backlog

**Purpose:** the single register of open and closed findings from the 2026-10 audit, with status. Detail (evidence, acceptance criteria, verification) stays in the source document linked per row.
**Last updated:** 2026-11-20 (meeting minutes of 2026-11-06 checked item by item, [traceability](../client/07-meeting-2026-11-06-traceability-ar.md); promotions built; SEO pass; Next.js 16.4.5: CF-PROMO … CF-OLD-DB, SEO-1…3, QA-E2E-OFFLINE below); 2026-11-12 (review of the platforms and dashboard: CF-PLATFORM-APPROVAL, CF-PLATFORM-A11Y, CF-SAVED-BACKUP, CF-ENC-KIND); 2026-11-03 (Center feedback report + decade book: section «Center feedback (CF)» below; requirement-by-requirement status in [REQUIREMENTS_TRACEABILITY](../../REQUIREMENTS_TRACEABILITY.md)); 2026-10-29 (OPS-3 done: audit gate, workflow lint, CodeQL); 2026-10-27 (MIG-007/QA-3 done; security items SEC-003 and SEC-010 closed — see [SECURITY_REVIEW](../security/SECURITY_REVIEW.md)) · **Compiled** once from the finding tables of the audit documents; from now on this file is maintained by hand. Update the status here, not in the source documents.
**Statuses:** READY (can be done without outside input) · PARTIAL (started, remainder listed) · BLOCKED (needs the Center, an editor, or owner credentials) · DONE (changed and verified; evidence in the note).
**Related:** [ROADMAP](ROADMAP.md) · [PROGRESS](PROGRESS.md)

## Counts

| Status | Total | high | medium | low | info |
|---|---:|---:|---:|---:|---:|
| READY | 61 | 0 | 15 | 31 | 15 |
| PARTIAL | 7 | 0 | 5 | 2 | 0 |
| BLOCKED | 18 | 4 | 9 | 4 | 1 |
| DONE | 15 | 1 | 11 | 3 | 0 |

Severity is the auditor's claim backed by cited evidence; the planned adversarial re-verification did not run (usage limit). The 5 remaining high-severity items are LEG-001, LEG-002, DATA-001, MIG-001, MIG-003 (ARCH-001 was downgraded on measurement).

## Center feedback (CF) — report of 2026-10-27 and the decade book (2026-11-03)

| ID | Severity | Title | Status | Note |
|---|---|---|---|---|
| CF-SEC-1 | high | `/api/hc/editorial-assist` open to visitors, spent the translation budget | DONE | staff session + rate limit + size cap; translate goes through the engine budget; smoke asserts 401 |
| CF-SEC-2 | high | `?preview=1` showed draft pages to anyone | DONE | drafts only with a staff session; smoke inserts a draft and asserts 404 |
| CF-SEC-3 | medium | announcement `.ics` and the unused `/api/hc/calendar` read drafts | DONE | published only; dead route and `lib/ical.ts` removed |
| CF-SEC-4 | medium | testimonials without consent and partner logos readable over REST | DONE | collection/field read access |
| CF-INT-1 | high | `/submit` published invented publishing/peer-review rules and an internal id | DONE | rewritten: five headings as the Center named them, «قيد الاعتماد», real channel only |
| CF-NAV | high | menu order and levels as the Center asked (R1-02…R1-10) | DONE | `src/lib/nav.ts`; two-row desktop header, drawer accordions, utility bar |
| CF-ABOUT | high | About sub-pages from the decade book (R1-03, R2-01…06) | DONE | migration `20261103_160000`; board/team/advisors wait for names |
| CF-GOV | medium | Governance pages (R1-04) | BLOCKED | pages exist, content from the Center |
| CF-EVT | medium | event type, attendance, participants, supporters, forum category; type filter (R1-07, R1-12…14, R1-17) | DONE | 44 of 53 events typed from their titles; 9 «فعالية…» left for an editor |
| CF-MEDIA | medium | audio clips/series/summary, Saqaya page, video clips, announcements page + Google Calendar, partners, testimonials (R1-18…23) | DONE | content entry by editors |
| CF-THEME | low | gold background in the light theme (R1-11) | DONE | `--bg`/`--bg-tint`, contrast test extended |
| CF-LOGO | medium | new 3D logo (R1-01) | BLOCKED | file needed from the Center |
| CF-BOOK | high | the decade book's records were not on the site (papers, conferences 4/6/7, seminars, panels, forum, 4 books) | DONE | `src/seed/book-records-data.ts`, migration `20261108_130000_book_records` |
| CF-CONFLICT | medium | book vs announcements: dates and p. 67 lecturers | BLOCKED | the Center decides: `docs/client/05-book-vs-site-conflicts-ar.md` |
| CF-20 | high | the digital platforms were pages saying «under construction» | DONE (functions) | `/account`, `/store`, `/donate`, `/volunteer`, `/encyclopedia`, `/culture`; [handover](../client/06-platforms-handover-ar.md) |
| CF-RECEIPTS | high | visitors had no way to send proof of a transfer for an order or a pledge | DONE (2026-11-11) | receipt photo upload on `/store` and `/donate`, staff-only collection «سندات الدفع»; staff must still verify the money in the bank or exchange statement |
| CF-PLATFORM-CONTENT | medium | encyclopedia entries, prices, approved transfer details and an online gateway come from the Center | BLOCKED | Center; nothing is invented meanwhile |
| CF-PLATFORM-MAIL | medium | no mail provider: no email verification or self-service reset, and staff are alerted inside the admin only (header bell, sidebar inbox, browser alerts while an admin tab is open; since 2026-11-12), never by mail; registration reveals whether an address is registered (accepted until mail exists) | READY | needs a mail provider decision |
| CF-CACHE-ACCOUNT | high | a Cloudflare HTML cache rule over `/ar/*` must bypass `/*/account` and any request with the `hc_member` cookie, or one member's page could be served to others; no rule may ignore origin cache-control on `/api/*` (receipt photos are `private, no-store`) | READY | documented in the move procedure step 7; do at launch |
| CF-CADDY-XFF | low | `deploy/standalone-host/Caddyfile`: with its Cloudflare lines enabled, `X-Forwarded-For` is forgeable without a firewall, which defeats per-IP limits; use `trusted_proxies` + `client_ip_headers CF-Connecting-IP`. Current nginx is not affected | READY | only if that template is ever used |
| CF-EVENT-ENDDATES | medium | 7 events carry wrong end dates (5 end before they start: 13, 14, 19, 20, 39; 2 lectures span 9 days: 26, 27). Not shown on pages, but in JSON-LD, `.ics` and the Google Calendar link | READY | owner decision raised 2026-11-08 |
| CF-PLATFORM-APPROVAL | medium | the platform pages show proposals as final copy: volunteer areas, currencies, what `/culture` is, the retention promise in `account.deleteNote`, and «أفضّل عدم ذكر اسمي علنًا» (implies donor names are published). Only the staging banner says so, and it goes away at launch (review 2026-11-12) | BLOCKED | Center approves the wording before launch, or those pages get a draft notice until `SITE_ENV=production`; open decisions listed in `docs/client/06-platforms-handover-ar.md` |
| CF-PLATFORM-A11Y | low | Arabic/a11y review of 2026-11-12. Done 2026-11-12: submit buttons stay focusable while sending (`aria-disabled`), focus moves to each confirmation, server errors mark and focus their field (`aria-invalid`), hints linked with `aria-describedby`, add-to-cart split into named controls with focus kept, focus after removing a cart line, 44 px for `.btn--sm`, `.check`, `.hc-add`, the normalizer button and the delete-account summary, `<bdi>` for file names and sizes and an isolated member email, prices through `formatMoney` (Arabic abbreviations, plural names elsewhere), `Intl.ListFormat` and `formatDate` on the account page, limits interpolated from `PASSWORD_MIN` / `MAX_RECEIPT_BYTES`, admin links say they open a new window. Left: one form of address and one tanween spelling per surface | PARTIAL | copy-wide edit; needs an editor's choice of form |
| CF-SAVED-BACKUP | low | «نسخ احتياطي» replaced the account's saved list with this device's list. Done 2026-11-12: refused from an empty device, and an inline warning asks first when the backup would drop items that exist only in the account | DONE | `SavedSync` in `AccountForms.tsx` |
| CF-PROMO | medium | Meeting 2026-11-06: event announcements that switch on and off at set times; owner 2026-11-20: a full ads system | DONE | `promotions` collection: bar / card / popup / corner, start and end to the minute on cached pages, pages and devices, close and frequency rules, anonymous counts, admin stats; [PROMOTIONS_DESIGN](PROMOTIONS_DESIGN.md). Evidence: 15 unit tests, `promo-check.mjs` 19 checks in smoke, 72 real-Chrome checks (390/1440 × light/dark, axe 0) |
| CF-SUPPORT-TEXT | low | «دعم أنشطة المركز» said the donation platform was "under construction" although `/donate` exists | DONE | migration `20261120_010000_support_page_links` replaces only the untouched seeded text (links to donate, projects, volunteering, contact); up/down/up rehearsed |
| CF-PROJECTS | medium | Meeting: a page of the main projects to support, each with a call to action | BLOCKED | `/projects-exhibition` exists and editors can build project cards (card grid + CTA blocks) without code; the projects come from the Center |
| CF-ROLE-MARKETING | low | A separate role that manages only promotions | READY (on request) | access rules treat every signed-in user as staff (`collections/shared.ts`): needs an access review across all collections first |
| CF-NAV-EDITOR | low | Meeting: WordPress-like menu editing. Pages can be placed in the main menu, «More» and the footer from the admin; the five big groups are fixed in `src/lib/nav.ts` | READY (on request) | a `navigation` global with nested items, if the Center wants to rename or reorder the groups |
| CF-SUBMISSIONS | medium | Meeting: a registration system to receive papers and run peer review through «المساهمة البحثية» | BLOCKED | member accounts exist to build on; needs the Center's review policy (stages, reviewers, blind review) first |
| CF-AUDIO-EMBED | low | Meeting: play SoundCloud / YouTube Music inside the site | BLOCKED | SoundCloud links open on SoundCloud today; inline play needs `frame-src w.soundcloud.com` in the CSP. Needs the official channel |
| CF-AI-CHAT | info | Meeting: AI search / chat for researchers | DECISION | not built: answers must cite archive sources or they mislead (FEATURE_PLAN F-45). Possible later as source-bound answers with links |
| CF-OLD-DB | high | Meeting: a document of the old database to complete the data move | BLOCKED | owner per the minutes: م. أسامة بن علي جابر |
| CF-ENC-KIND | low | the encyclopedia's «نوع المدخل» is stored but not shown on the site (`encyclopedia.kind.*` messages unused) | READY | show it on the entry page and as a filter once entries exist |
| CF-PDF-PUBLIC | high | the Center's internal PDFs are in the public repository since `2f335bb` | BLOCKED | owner decision |
| CF-TAX | medium | categorisation policy (R1-24) | BLOCKED | proposal: `docs/06-handover/taxonomy-policy-proposal-ar.md` |
| CF-UPLOAD | low | audio uploads above 25 MB are refused by nginx | READY | long episodes: use links, or raise `client_max_body_size` for `/api/media` |

## Ready

| ID | Severity | Title | Note | Source |
|---|---|---|---|---|
| ARCH-008 | medium | Generated Payload types are unused; 77 casts and an index-signature Doc |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-009 | medium | Retry policy ignores retryable; budget-exhausted jobs die permanently | needs a verified Payload jobs API for non-retryable failures before changing | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-010 | medium | Translation budget accounting is racy and can double-bill |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-011 | medium | Anonymous POST can exhaust the daily translation budget | bounded by the daily character cap and 600/hour bucket; stricter fix = signed token | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-012 | medium | "Translation ready/complete" implemented four times |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-018 | medium | Architecture and ADR docs describe Fastify, Quill, Caddy and ISR |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| DATA-008 | medium | Public URLs use autoincrement ids with no slug; topic and category ids are environment-specific |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-009 | medium | No related content for 487 of 1,454 items (34%); related rules ignore cross-type links |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| LEG-003 | medium | 7 legacy-listed items (4 news, 3 articles) are not on the new site |  | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| LEG-005 | medium | Image cache coverage unproven; /legacy-media still depends on the legacy host for uncached files |  | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| LEG-011 | medium | Legacy-id redirect map verified on 16 samples only; no full automated check; legacy sitemap cannot reveal indexed URLs |  | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| MIG-002 | medium | Two images in news 331 return 404 on production |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| MIG-004 | medium | Re-seeding or rebuilding silently undoes data migrations |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| MIG-005 | medium | Editorial migration leaves () and [] in two titles; not yet applied in production |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| MIG-006 | medium | 7 legacy URLs get a soft redirect and 6 real entries are lost |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| ARCH-014 | low | Search index maintenance gaps (author rename, pages kind, O(L²) reindex) |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-016 | low | Dead and duplicated code (verified list) |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-017 | low | Configuration not centralised; loadConfig() re-parsed per call |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-020 | low | Mixed-responsibility files and a grab-bag lib/ |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-021 | low | Legacy 301 depends on a cookie; proxy skip pattern lacks boundaries |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-022 | low | Legacy media route buffers whole files and re-fetches misses |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-025 | low | Image optimizer cache lives in the container filesystem |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-027 | low | Two physical-direction CSS exceptions |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| DATA-011 | low | featured ("Featured on home") is not read by any reader-facing code |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-012 | low | Double issue 24-25 is one record (issue 25 unreachable); URL id differs from issue number; issues 38-41 have no table of contents |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-013 | low | Migration 5 leaves empty () and [] in two titles and removes footnote markers |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-014 | low | Reviews lack a composite index and a foreign key; in-memory row caps fail silently |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-015 | low | Article breadcrumb skips the parent topic |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-016 | low | Book metadata is sparse (pages 0/52, ISBN 0/52, category 0/52, PDF 21/52, 7 without author) |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-017 | low | 4,004 of 4,004 body images have empty alt text; media collection unused; all images depend on the legacy host or its mirror |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-019 | low | CMS page slugs are not validated against reserved routes; admin hint lists contact, which is a code route |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-020 | low | Field fill gaps: video 2 has no media, magazine season 0/40, news dateline 29/387 |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| LEG-012 | low | Page-size change and redirect chains alter legacy deep links (/news/ takes 2 hops) |  | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| LEG-013 | low | Invisible bidi characters in 5 titles and 5 PDF filenames; duplicated "العدد 1، العدد 1" in citations |  | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| LEG-014 | low | New contact and newsletter features have no delivery path (no mail sender, no unsubscribe route) |  | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| MIG-009 | low | Redirect edge cases (2-hop trailing slash, uppercase, query, language) |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| MIG-010 | low | 801 documents link to https://hadramout.center/magazines/{id} |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| MIG-012 | low | Public ids are surrogate auto-increment values |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| MIG-013 | low | Article dates are issue-derived and the provenance is not stored |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| MIG-014 | low | Source text defects are carried over |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| MIG-016 | low | Importer exits 1 forever because of the 7 known pages |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| RES-003 | low | Event and forum JSON-LD misses location.address and sometimes startDate |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-004 | low | JSON-LD dates claim more precision than the content has |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-005 | low | JSON-LD author.name includes honorifics |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-006 | low | citation_pdf_url points to another host, which Scholar ignores |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-007 | low | Sitemap hygiene |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| ARCH-028 | info | Capacity: web, admin, worker, OG and FTS share one 1 GB process with no runtime heap cap |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-029 | info | node:sqlite is a second SQLite stack with its own stability status |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-030 | info | Conformance summary: what is already good |  | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| DATA-022 | info | Translations are stored as extra rows in one SQLite file (about 21.6 MB per language of body text) |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-023 | info | Referential integrity, encoding and uniqueness checks pass; local DB equals production content |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-024 | info | Topics, Authors and Timeline sit under "More" in the header |  | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| LEG-015 | info | Zoom meeting ids and passcodes on 7 legacy pages were correctly stripped |  | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| MIG-015 | info | Migration fidelity verified (counts, text length, titles, authors) |  | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| RES-010 | info | Show file type, size and page count on PDF buttons |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-011 | info | Undated and Hijri-aware date facets |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-012 | info | Older benchmark promises COinS; the code has none |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-013 | info | Index PDF text so issues and books are searchable |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-014 | info | SearchAction markup is dead weight |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-015 | info | No rights or reuse statement per item |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| RES-016 | info | Documented read-only data surface for researchers |  | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |

## Partial

| ID | Severity | Title | Note | Source |
|---|---|---|---|---|
| ARCH-001 | medium (was high) | Synchronous FTS on the single event loop behind public search and typeahead | **Downgraded on measurement (2026-10-21):** warm, one heavy term costs ~165 ms for count + per-type counts + ranking (the earlier 1.2 s was a cold disk cache on a Windows laptop); indexing `lang`/`kind` as FTS columns would make it ~78 ms (counts 15–20× faster) but changes ranking slightly and needs a rebuild of the index — not justified. Live: search answers in ~0.5 s TTFB, the same as a plain listing (0.53 s) and the cached home page (0.45 s). Cache (60 s) and the typeahead rate limit stay. Revisit if traffic grows | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-006 | medium | No error boundaries, 45 empty catch blocks, no telemetry | route error boundary added; ~45 empty catch blocks and error telemetry remain | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-019 | medium | No tests for translation engine, hooks, rate limit, proxy, routes; no integration tier | CI runtime smoke tier added (PR #14); translation engine, hooks and rate limiter still untested | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| RES-008 | low | Kashida (tatweel) runs survive in migrated text | 2026-10-27: titles and names are tidied on every write (`titleText` hook) and the 11 stored ones by migration `20261027_120000_tidy_titles` (also strips bidi controls); article **bodies** (200) keep their kashida on purpose — it is typographic in prose and search already ignores it | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| DATA-005 | medium | splitAuthors splits on /, creating authors named الشيخ and أ.م.د; older doc item C1 is wrong | importer fixed; authors 78 and 159 and their articles need an editorial data migration | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| RES-002 | medium | VideoObject markup has a malformed image URL and misses a required property | thumbnail URL fixed and verified live; uploadDate still absent (date unknown, not invented) | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| ARCH-026 | low | CI duplication and missing gates | CI now seeds a DB and probes the built server; duplication between ci.yml and deploy.yml remains | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |

## Blocked on the Center / editors / owner

| ID | Severity | Title | Note | Source |
|---|---|---|---|---|
| LEG-001 | high | All 63 referenced PDFs stay hot-linked to files.hadramout.center | decide where the 63 PDFs are hosted before the legacy host is retired; 2026-12-11: `import:images` copies the PDFs to our server (1.26 GB), to run on the production host | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| MIG-001 | high | PDFs are served from the legacy host and cannot be mirrored locally as-is | same as LEG-001; 2026-12-11: `import:images` copies the PDFs to our server (1.26 GB), to run on the production host | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| ARCH-002 | medium | Content and list pages are not cached; ISR claim only holds for home and timeline | edge HTML caching needs the owner Cloudflare cache rule + purge token | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-015 | medium | Every translation write purges all caches; purge may silently fail in the worker | depends on ARCH-002 cache strategy | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| DATA-003 | medium | Taxonomy is the journal's column list; no place/period/theme facets; history topic holds 4.6% of articles | subject/place/period vocabulary needs editor approval | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-004 | medium | 142 articles (15.6%) uncategorised, concentrated in issues 18-28; junk and credit-line columns; 18 of 48 columns hold 2 or fewer articles | 142 uncategorised articles need editors | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-006 | medium | Author identity: 19 candidate duplicate pairs, role inside name (24 articles), 6 non-person authors, 88 honorific prefixes in name, 0 bios | author identity merges need editor decisions | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-007 | medium | Events stop at 2024-11-26 and forum at 2024-10-12; structured event fields are empty; 2025-2026 events exist only as news | event data after 2024-11 must be supplied by the Center | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| LEG-004 | medium | Forum brochure PDF (S3) is missing from /forum | the brochure PDF is on S3 and timed out; needs the file from the Center | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| LEG-010 | medium | Legacy site shows a spam news item (/news/10300), indicating a possible content-system compromise | tell the Center: the legacy site published a spam news item (possible compromise) | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| MIG-008 | medium | Domain cutover prerequisites are not in place | domain cutover plan, Search Console and change of address need the owner | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| DATA-018 | low | Timeline: 6 unreviewed entries, authored outside the Center's review, no linked studies | timeline entries need the Center scientific review | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| LEG-008 | low | New /about text contains claims absent from the legacy source ("دراسات محكَّمة", translation definition) | About page wording must be confirmed by the Center | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| MIG-011 | low | Forum brochure PDF on S3 not migrated | same as LEG-004 | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| DATA-021 | info | No model for documentation assets (photographs, manuscripts, documents) or for article series | new content types need scope approval | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |

## Done

| ID | Severity | Title | Note | Source |
|---|---|---|---|---|
| LEG-009 | low | Video 2 has no playable source (legacy also broken) | 2026-12-11: the original link was in the old database: a Facebook reel, shown as a button | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| LEG-002 | high | Issue and article dates are the legacy upload month, not publication dates; they feed citations and JSON-LD | 2026-12-11: same as DATA-001 | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| DATA-001 | high | Article and magazine "publication dates" are cover-upload months (713 articles show 2023) | 2026-12-11: real dates taken from the Center's own database export (959 rows) | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| MIG-003 | high | Backups exclude the legacy-media cache | backup includes legacy-media (verified in the deploy log: archive taken before each deploy) | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |
| ARCH-003 | medium | Production runs a build older than HEAD | Redesign v3 and the hardening pass deployed 2026-10-19 (PR #12, #13); production verified | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-004 | medium | Public Payload REST API has no depth/limit ceiling | REST limit<=100 / depth<=2 (src/proxy.ts), GraphQL disabled; verified live and in CI smoke | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-005 | medium | getDoc/getAuthor turn every error into a 404 | only Payload 404/403 map to not-found (src/lib/errors.ts); implausible ids 404 | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-007 | medium | ESLint ignores project rules for all .tsx and has no React/Next/a11y plugins | ESLint rules apply to .tsx; no React/Next/a11y plugins yet | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-013 | medium | Backup can silently omit i18n bundles and always omits the image cache | backup includes legacy-media and fails loudly; off-server copy still needed (see OPS-1) | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| DATA-002 | medium | 714 of 909 article excerpts start with a reference boilerplate; it becomes meta/OG/JSON-LD description | citation line stripped from descriptions, cards, JSON-LD, feeds (714/714 real excerpts); stored text unchanged | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| DATA-010 | medium | Migrations 3-6 are not applied on the live database and auto-run at start; migration 4 deletes rows irreversibly | migrations 3-6 applied at the 2026-10-19 deploys after pre-deploy backups; rehearsal was local | [doc](../architecture/DATA_MODEL_AND_TAXONOMY.md) |
| LEG-006 | medium | Production is behind local master; several "Improved" rows exist only in source | production now runs master (deploys 2026-10-19) | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| LEG-007 | medium | Staging robots.txt names hadramout.center; redirect, canonical and citation hosts depend on SITE_URL at cutover | runtime robots/sitemap use the production host; flip SITE_URL at cutover (MIG-008) | [doc](../audit/LEGACY_SITE_INVENTORY.md) |
| RES-001 | medium | Magazine-article citations and citation_journal_title use the issue title as the journal name | periodical name constant used in citations and JSON-LD; verified live (article 690) | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| ARCH-023 | low | Health endpoint leaks error text and whether any user exists; first-user bootstrap is open when users = 0 | health no longer discloses user existence or error text | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| ARCH-024 | low | search_queries grows without bound and feeds public "popular searches" | search_queries: only successful short queries stored, 120-day pruning | [doc](../architecture/SYSTEM_ARCHITECTURE.md) |
| RES-009 | low | RSS feeds are not language-aware and carry little metadata | RSS channel title follows the feed language; checked in CI smoke | [doc](../research/COMPETITOR_AND_BEST_PRACTICES_REVIEW.md) |
| MIG-007 | medium | No automated test of the legacy redirect map | 2026-10-27: `scripts/redirect-matrix.mjs` checks every legacy id (1,454) plus listings, trailing slash, cookie language and unknown URLs; runs inside `npm run smoke` (CI); 0 failures | [doc](../migration/CONTENT_MIGRATION_PLAN.md) |

## Tasks that are not audit findings

| ID | Task | Status | Note |
|---|---|---|---|
| OPS-1 | Copy backups off the server | BLOCKED | needs a destination chosen by the owner |
| OPS-2 | Exercise `restore.sh` and the rollback path on a scratch host | READY | never exercised in this pass |
| OPS-3 | Dependabot and `npm audit` in CI | DONE | Dependabot weekly (Payload grouped; actions and Docker monthly); **2026-10-29:** `npm audit --omit=dev --audit-level=critical` gate in CI, the critical `dompurify` and `fast-uri` fixed via `overrides`, zizmor workflow lint and CodeQL added (SEC-015). Remaining `happy-dom` waits for Payload (SECURITY_REVIEW SEC-008) |
| QA-1 | Manual keyboard and screen-reader pass on the main journeys | READY | only axe/Lighthouse so far |
| QA-2 | Full per-route SEO matrix and Search Console readiness | PARTIAL | 2026-11-20: 26 live routes audited (title, description, canonical, h1, OG image, JSON-LD) and the plan written: [SEO_PLAN](SEO_PLAN.md); Search Console waits for the domain |
| SEO-1..3 | Event JSON-LD for dated announcements; `Book.offers` for store books; `ItemList` on `/partners` | READY | [SEO_PLAN](SEO_PLAN.md) §3, items 7–9 |
| QA-E2E-OFFLINE | `e2e.mjs` «an unsaved page shows the offline page» fails in the Playwright image's Chromium 133 (also against the live site on the old code); passes in CI's Chrome (Live check green) | READY (low) | environment quirk, not a regression; check whether older Chrome serves the page from its HTTP cache when offline |
| DEP-NEXT | Next.js 16.4.1 had three medium advisories (cache poisoning / leaks in Cache Components and `use cache`; this site uses neither) and `next build` began refusing to run | DONE 2026-11-20 | 16.4.5 (Dependabot #58), full check/build/smoke/e2e after the bump |
| QA-3 | Redirect matrix test (all seven legacy types, query strings, trailing slash) | DONE 2026-10-27 | see MIG-007 |
| PERF-T1..T6 | T1 profile and T5 CI measurement **done** (clean-runner evidence in the plan); T2 RSC payload demoted (no measured benefit); T3 search off the event loop and T4 Cloudflare HTML cache stay high; T6 field data | READY / BLOCKED (T4, T6) | see [PERFORMANCE_PLAN](../quality/PERFORMANCE_PLAN.md) §0 |
| SEC-1 | Nonce-based CSP to remove `script-src 'unsafe-inline'` | READY | needs dynamic rendering of every page; evaluate cost first |
| SEC-2..9 | Open security items (public REST internal fields, staff can read all users, admin 2FA, root deploy user, translation budget, off-server backups, dependency advisories, privacy wording) | READY / BLOCKED | see [SECURITY_REVIEW](../security/SECURITY_REVIEW.md) §4 |
| FEAT | Feature list and build order | see [FEATURE_PLAN](FEATURE_PLAN.md) | the single list of promised features with verified status |
