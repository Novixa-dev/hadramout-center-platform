# Changelog

## [5.23.4] - 2026-12-15
### hadramout.center ready on the server
- nginx site blocks for `hadramout.center`, `www`, `docs` and `staging` next to the review address; shared proxy settings in one include; port 80 served too, so the site works under any Cloudflare SSL mode.
- `deploy/scripts/go-live.sh`: checks the domain reaches this app, switches `SITE_URL`/`SITE_ENV=production`, recreates the container, redirects the review address; `--undo`.
- Workflows take the public address from the repository variable `SITE_URL`. Runbook: `docs/05-deploy/07-go-live-ar.md`.

## [5.23.3] - 2026-12-14
### Old site: datelines on imported news
- News taken from the old database kept «المكلا / إعلام المركز» as the text's first line, where every crawled news item has it as its **dateline**; 10340 and 10344, brought over by hand, had lost it. The importer now splits it off by the crawl's own rule (`takeDateline`), and `20261214_130000_legacy_datelines` fixes the 15 rows already live (untouched imported rows only). Openings like «تريم - إعلام المركز» stay in the text, as on the 4 older items that use them.

## [5.23.2] - 2026-12-14
### Old site: second sync (export of 2026-12-13)
- **23 news items** published on the old site since the last export (10339, 10343, 10345–10365) are added, with their old links redirecting (`src/migrations/20261214_120000_legacy_database_sync.ts`). Nothing on the old site was removed, retitled or rewritten; 10338, 10340, 10341 and 10344 were already here.
- **No twins:** an item staff had already typed in by hand (10342, same title) gets the old id instead of a second copy; its text stays the editor's (`applyLegacyDb`, `linked` in its report).
- **Reader:** newer `wrangler d1 export` files declare `sqlite_sequence`, which SQLite refuses to create; `npm run legacy:db` skips that line.

## [5.23.1] - 2026-12-12
### The dashboard on a phone
- **Sections menu:** on a phone Payload opened it as a screen-wide grid column that squeezed the page to 0 px (in Arabic the menu itself slid off screen, leaving a blank strip). Up to 768 px it is now a drawer over the page from the side of the ☰ button, with a backdrop; Escape, the backdrop and ✕ close it, focus moves in and back, the page behind neither scrolls nor takes focus, the bottom bar steps aside. The backdrop sits inside `.template-default`, which Payload isolates.
- **Lists:** each row is a card on a phone (title, then the other columns; the whole card opens the document, the checkbox still selects). Payload widened the table into the margins with a physical `left`, and in Arabic the page scrolled sideways.
- **Overflows found by the stricter checks:** the chart's screen-reader table (a table ignores a 1 px width), the long English «last modified · created» line, the profile settings' rules: each widened an English phone page.
- **Tablets and Arabic desktops (found by running the checks with real scrollbars, as CI's Chrome draws them):** the list table overflowed two page gutters to the left in Arabic at every width above a phone (Payload's left-to-right `left`), 80 px on a tablet with the sidebar open; the account chip pushed a narrow header 9 px past the page (it now shrinks to the initial by the header's own width, a container query, not the window's).
- **Backups page:** the header controls and the bottom bar (a custom view passes the header actions itself); full-size buttons and fields on a phone.
- **Tests (`admin-e2e`, 75 → 124 checks; real scrollbars like CI; failures are GitHub annotations):** the phone overflow check measured against `innerWidth`, which grows with the overflow on a phone, so it could not fail; it now measures against 390 px on 9 pages in both languages. New journeys: the drawer in Arabic and English (open from the bar and from ☰, on screen and from the right side, links tappable above the backdrop, Escape/backdrop/✕/link close it, focus, scroll lock), list cards (fit, tap opens, checkbox selects), the backups page, header controls apart, and the sidebar as a column on tablet and desktop.

## [5.23.0] - 2026-12-11
### Launch night: countdown, backups from the dashboard, the platform book
- **Launch bar:** «official launch soon/in progress» with a live countdown to Monday 14 December 06:00 (Mukalla time); decided again in the browser, falls back to the preview notice after the window (`LAUNCH_START` / `LAUNCH_READY`). Phones get a short line. Checks look for `data-site-notice`.
- **Backups from the dashboard** (Settings → Backups, admins): retention (default 10 days, newest 3 always kept), a database snapshot before staff edits, uploads and deletions (at most one per window, default an hour), «back up now», and the list of database snapshots and the server's full archives (mounted read-only). The server script reads the same retention (`deploy/scripts/backup.sh`). `src/lib/backups.ts`, `src/collections/backup-hook.ts`, `/api/hc/backups` (admins, same origin).
- **Dashboard:** «Waiting for the Center's review» (`src/admin/center-review.ts`), a link to backups; staff tools no longer branded with sparkles.
- **The platform book:** `docs-site/` → `public/docs` (Arabic and English, chapters, search, light/dark, full book, PDF); served at `/docs/`, ready for `docs.hadramout.center`. `npm run docs:build`.
- **Novixa page** rewritten from Novixa's public site (Arabic and English), facts only.
- **Deploy:** the app container gets `cpus: 2` (`APP_CPUS`); nginx upload limit 100 MB applied on the server.
- **Launch-week promotions:** `scripts/demo-promotions.mjs` (every format, page, device and time window; `--remove`).

## [5.22.0] - 2026-12-11
### The old database, the meeting of 2026-11-28, a phone-first dashboard
- **Old database:** `npm run legacy:db -- <dump.sql>` compares the Center's D1 export with the platform by id (1,454 shared items, 0 conflicts) and regenerates the migration's data. Migration `20261211_150000_legacy_database`: 7 missing items, 5 conference pages, 959 real publication dates (most articles showed «2023», the month their covers were uploaded), the missing video link. Guide: `docs/migration/LEGACY_DATABASE_MIGRATION.md`.
- **PDF upload** for books and issues (`pdfFile`; fills `pdf`). Uploads up to 100 MB: the field alone would have failed for most issues, because four separate limits cut them (Next's proxy at 10 MB, Payload at 20 MB a file and 50 MB a request, nginx/Caddy at 25 MB). Staff uploads skip the proxy (`src/proxy.ts`); verified with a 65 MB file from upload to the issue's page. Container memory cap 1 → 2 GB (`APP_MEM_LIMIT`).
- **Videos:** any YouTube link is accepted and stored as its id; anything else is refused with an explanation. A link to another platform shows as a button (`embedUrl` was never shown).
- **Audio:** `.mpeg` sound (recognised by its bytes), `.m4a`, `.aac`, `.flac` and Opus recordings are accepted.
- **News:** categories (with a filter) and people mentioned, listed under the item and on each person's page.
- **Home page:** the Ameed Al-Wafa forum with its newest recorded meeting. «Add to calendar» only on what is still to come, and on announcements. Dates in the admin are written with the month's name.
- **Dashboard:** phone first; create grid, a card per section with its count, drafts and last addition, one list of what waits. Payload's card list is gone (every section appeared three times). 3,901 → 2,624 px long on a phone. A bottom bar on phones on every admin page. The sidebar is grouped by kind of work (`src/admin/sections.ts`, one tested list).
- **Old files:** second source host (`media.hadramout.center`), streamed from disk with byte ranges instead of read into memory, and the five PDFs whose names carry direction marks now open.
- **Dependencies:** Payload 3.94.2, tiptap 3.35, SDK 1.14; `cross-spawn` (critical), `dompurify` and `ws` (high) advisories closed.

## [5.21.0] - 2026-11-20
### Forms, sign-in and sign-out, events in search
- **Show/hide password** on every password field: the member sign-in, sign-up, change-password and delete-account forms (`PasswordInput`), and every Payload password field in the admin, sign-in included (`PasswordReveal`, an admin provider that attaches to Payload's own markup). A real toggle: `aria-pressed`, named for what it does next, focus and caret stay in the field, and the button sits at the end of the left-to-right value.
- **Directions and validation:** e-mail, phone and URL fields read left to right everywhere, while an empty field keeps its Arabic hint right to left; the admin's password field too. Fields turn red only after the visitor has touched them or tried to send (`:user-invalid`), never on arrival. Contact form: e-mail and phone keyboards on phones.
- **Motion, restrained:** a press effect on buttons, and disclosures (filters, FAQ, menu groups) open smoothly where the browser can animate to an automatic height. All of it is off under reduced motion.
- **Sign-out:** the platform checks now prove that member sign-out clears the session cookie and the account is no longer recognised; the admin sign-out was already checked by `admin-e2e` (70/70) and is checked again in a real browser.
- **SEO:** dated announcements are schema.org `Event`s on `/announcements` (SEO_PLAN item 7).

## [5.20.0] - 2026-11-20
### Social previews, staff accounts on the live site
- **Open Graph:** the first `og:image` (the one WhatsApp, Facebook, X and Telegram show in a 1.91:1 frame) is the 1200×630 card unless the content image is known to be landscape; book covers no longer lead and get cropped to a strip (the card frames them, the cover follows for pickers). `twitter:image` follows the same rule. Direction controls from imported titles (U+2066–U+2069, LRM/RLM) are stripped from every meta text. A description that only repeated the title (many imported events) is built from the page's own facts: type, title, date, place, the Center.
- **Staff accounts on the server without shell access:** a manual Deploy run with `with_tools` and `create_staff` creates the accounts in the `STAFF_ACCOUNTS` secret that do not exist, with `STAFF_PASSWORD` (`deploy/scripts/staff-ensure.sh`): values go over stdin into the one-off tools container's environment only, never into `.env`, a command line or the log (counts only, `STAFF_QUIET`). A first design (start-up hook reading `.env`) was dropped after the security review: the running container would have kept the password and recreated deleted accounts on every restart.

## [5.19.0] - 2026-11-20
### Mobile-first pass, staff accounts from the environment, seed options that work, `main` mirror
- **Mobile audit** (23 page types × 360/390 px, light/dark; then the admin at 390/1440): the footer newsletter was 27 px wider than a 360 px screen on every page (single grid column without `minmax(0, 1fr)`; its inline styles became classes); sort menus were 15 px, so iOS Safari zoomed the page on tap (every field is ≥ 16 px on phones and touch screens, set in the utilities layer because the page layer sized some fields smaller); one-word topic labels on cards and sub-topic links were under 24 px (WCAG 2.5.8); utility-bar buttons and toolbar menus are 44 px on touch screens; chip counts no longer drop under 12 px; a separator no longer opens the article tool row; an empty store cart takes one line on phones. Admin: Payload's row-selection bar was 422 px wide on a 390 px phone and shifted every list 32 px sideways (title clipped); URL, email and slug fields read left to right («/donate», not «donate/»). Result: 69 page loads, 0 horizontal scroll, 0 fields under 16 px, 0 text under 12 px, 0 real targets under 24 px.
- **Staff accounts:** `npm run staff:ensure` creates the accounts in `STAFF_ACCOUNTS` (email[:role[:name]]) with `STAFF_PASSWORD`; `db:seed` does the same when they are set. Passwords only ever come from the environment (the repository is public).
- **Seed:** `payload run` drops command-line arguments, so `-- --defaults-only` never worked; options are now `SEED_DEFAULTS_ONLY`, `SEED_FILE`, `SEED_EXAMPLE_PROMOTIONS` (four draft promotions pointing at the site's real services).
- **`main`** mirrors `master` (CI runs on it; deploys stay on `master`); `scripts/sync-branches.mjs` keeps it fast-forwarded.

## [5.18.0] - 2026-11-20
### Promotions ("ads"), the meeting minutes checked, SEO pass, Next.js 16.4.5
- **Promotions** (new `promotions` collection, «الإعلانات الترويجية»): the Center's own campaigns in four formats (top bar, in-page card on the home page and at the end of reading pages, popup that is a bottom sheet on phones, corner notice), each with a start and end **date and time**, target pages and devices, priority, close and frequency rules, and a purpose label (event, new release, call for papers, donation, project, store, volunteering, partner, notice). A pre-paint script built from the same rule function keeps start/end exact to the minute on cached pages with no layout shift; overlays never appear on arrival. Anonymous daily view/click/close counts (`POST /api/hc/promo`, no cookie or IP, Do-Not-Track respected) and a statistics panel in the edit view; schedule chips in the list; a quick-create chip and a row on the dashboard. Public REST shows only started promotions. Design: `docs/planning/PROMOTIONS_DESIGN.md`. Migration `20261119_235429_promotions` (also drops two unused receipt columns left by a schema drift; down restores them).
- **Meeting of 2026-11-06:** every point and recommendation compared with the code and the live site: `docs/client/07-meeting-2026-11-06-traceability-ar.md`. The «دعم أنشطة المركز» page no longer says donations are "under construction" (migration `20261120_010000_support_page_links`, only where the seeded text is untouched).
- **SEO:** live audit of 26 routes and `docs/planning/SEO_PLAN.md`; breadcrumb JSON-LD on announcements, partners, testimonials and audio; the home page's image alt text no longer repeats the site name.
- **Accessibility:** the floating corner notice keeps keyboard focus clear of itself (WCAG 2.4.11); popup is a native modal dialog (focus in, Escape, focus back); contrast tests cover the new colour pairs.
- **Dependencies:** Next.js 16.4.1 → 16.4.5 (three medium advisories in Cache Components / `use cache`, unused here; `next build` had started refusing to run).
- **Tests:** 15 unit tests (rules, pre-paint script parity, links, counts), `scripts/promo-check.mjs` in `npm run smoke` (19 checks), real-Chrome checks of every format at 390/1440 px in light and dark with axe.

## [5.17.0] - 2026-11-08
### Admin dashboard redesign, mobile first
- **Icons:** the dashboard used emoji as icons; replaced by one inline SVG set (`src/admin/icons.tsx`, stroke icons in `currentColor`, theme-aware, `aria-hidden`).
- **Quick actions:** a single swipeable row on phones (44 px targets), wrapping from 769 px; the always-pulsing dot was removed (motion without meaning).
- **Attention cards:** icon tile per card, steady hover (no lift), visible focus ring; today's date under the greeting.
- **Content overview:** compact rows on phones (the add button shrinks to a 44 px icon with an accessible label), the same real `<table>` on wide screens.
- **Accessibility:** axe (WCAG 2.2 AA + best practice) reports 0 violations on the dashboard in light/dark at 390 and 1440 px; the duplicate banner landmark was removed.
- **Public site (WCAG 2.5.8 target size):** the footer credit link (22 px) and the author link in the article byline now reach 24 px; checked at 390 px on home, lists, article, books, events (e2e 55/55).
- **Admin drawer:** sidebar group toggles are 44 px tall. Still open (Payload's own sizes, needs a header redesign): the phone hamburger (22 px), sign-out icon and a few list controls under 24 px.
- **Sweep:** 25 public route shapes × light/dark at 390 px in real Chrome: axe WCAG 2.2 AA (with contrast) 0 violations, no horizontal overflow.
- **CSS:** duplicate `.hc-card` rules and the pulse keyframes removed; reduced-motion respected.

## [5.16.0] - 2026-11-06
### Client feedback applied, author data fixed, WCAG audit fixes, docs rebuilt
- **Header menu grouped as the Center proposed** (client report): About the Center · Media Center · Research & Studies · Programs & Projects · Contact. Dropdowns are disclosure buttons (Esc, outside click, keyboard); overflow still folds into "More"; the phone drawer shows the same groups as sections. Sections without material (governance, digital platforms) are left out until they exist.
- **Seven institutional pages from the Center's tenth-anniversary book** (vision, mission and values; strategic goals; organisation; a decade of achievements; 2026–2030 plan; Hadrami Digital Library; partnerships): `src/seed/center-pages.ts`, added to existing databases by migration `20261106_130000_add_center_pages`. Figures are read from printed pages and need the Center's confirmation (CF-24).
- **Events:** new fields *supporters* and *attendance* (in person / virtual / both) with migration `20261106_140000`; "Add to Google Calendar" next to the .ics button (`googleCalendarUrl`, unit-tested).
- **Light theme:** a faint gold tint behind the header (client request) — contrast tests unchanged.
- **Fixed — author titles:** migration `20261106_120000_split_author_honorifics` moves titles into `honorific` and merges authors cut in two by the legacy import (159 "أ.م.د", 78 "الشيخ"); the seeder uses the same rules (`src/lib/author-names.ts`), so a fresh seed equals the live database (272 authors, 88 titles).
- **Accessibility (axe, 184 page loads: 2 viewports × 2 themes × 2 languages):** warning-badge contrast, 24 px radio targets, sub-topic link overlap, author links distinguishable without colour, topic facet without a control inside `<summary>`.
- **Dependencies:** Payload 3.92.1, tiptap 3.32.1, typescript-eslint 8.72.1, sass 1.107.1, puppeteer-core 25.16.0; `happy-dom` 21.0.4 via `overrides` (two high advisories).
- **Quality report:** new "Authors" section (names that are only a title or not a person).
- **Docs:** `docs/client/` (analysis, book digest, action plan), `docs/manual/` (designed Arabic manual + PDF, `npm run manual:pdf`), `HANDOVER.md`, `IDEAS_AND_ROADMAP.md`; README and index rewritten.

## [5.15.0] - 2026-10-29
### Supply chain and CI hardening, smaller build
- **CI workflows hardened** (zizmor: 33 findings → 0): every action pinned to a full commit SHA (Dependabot keeps them current); `permissions: contents: read` on CI and Lighthouse; `persist-credentials: false` on every checkout; the deploy's rollback `tag` and `with_tools` inputs and Lighthouse's `desktop` input go through the environment instead of being expanded into shell (template injection), and a rollback tag must match `sha-<hex>`.
- **New checks in CI:** a `workflows` job (zizmor, offline) and `npm audit --omit=dev --audit-level=critical`; a CodeQL workflow (JavaScript/TypeScript and Actions, `security-extended`, weekly and on every change; skipped while the repository is private, where it would need Advanced Security).
- **Dependencies:** `dompurify` 3.4.17 (critical DOM-XSS advisory; pulled in by the admin's code editor) and `fast-uri` 3.1.9 (moderate) through `overrides` — `npm audit fix` would have downgraded `monaco-editor`. Production audit: 1 critical / 4 high → 0 critical / 3 high (all three are `happy-dom` under Payload's Lexical, waiting for Payload; triaged in SECURITY_REVIEW).
- **Node:** `engines` now `>=24.22.1` (what Payload 3.92 requires); CI uses the newest Node 24 (`check-latest`) — runners had 24.21.0 and printed `EBADENGINE`.
- **Build:** the five Turbopack "dynamic filesystem access traces the whole project" warnings are gone (`turbopackIgnore` on the runtime data and upload paths): standalone output 199 MB → 158 MB.
- **Scripts:** shellcheck-clean deploy and smoke scripts (array for the images shipped, `cd … || exit`).
- **Fixed — found by the first CodeQL scan (SEC-016):** `sanitizeText` decoded `&amp;` before `&lt;`, turning the literal text `&lt;b&gt;` into `<b>`; sitemap attributes did not escape quotes; BibTeX escaping existed twice and one copy left `\` raw (now one single-pass `bibEsc`, `\` → `\textbackslash{}`); the UI-string store refuses any value that is not a language tag before building a file path, and no longer checks-then-reads. Four regression tests.
- **Dependencies:** undici 8.12.3 (five advisories: TLS validation bypass, cache poisoning, DoS — Dependabot #47), Anthropic SDK 1.3.0 (#43).
- **Repository:** secret scanning with push protection, Dependabot alerts and security updates, private vulnerability reporting (`SECURITY.md`); `master` refuses force-pushes and deletion.

## [5.14.0] - 2026-10-28
### Admin: the Center's identity, a real overview, both languages throughout, fixes found by testing every role
- **Fixed — author names stuck on "Loading…" in admin lists** whenever the admin was opened on a host other than `SITE_URL` (a new domain during the move, localhost): the REST clamp answered Payload's own `limit=250` lookups with an absolute redirect to `SITE_URL`, which CORS blocked. The redirect is now relative (built on the request URL; Next relativizes it) — also one fewer cross-host hop on the live site.
- **Fixed — admin and REST API could be framed by other sites** (clickjacking a signed-in editor, SEC-011): `X-Frame-Options: SAMEORIGIN` and `frame-ancestors 'self'` on `/admin` and `/api`.
- **Fixed — rich-text body field:** its label, description, required mark and locale tag were missing (the bilingual label object was ignored); a reviewer could type into the read-only Arabic body; toolbar states (bold, undo…) went stale under Tiptap 3; toolbar and prompts were Arabic-only. Now built on Payload's `FieldLabel`/`FieldDescription`/`FieldError`, read-only aware, bilingual.
- **Fixed — Arabic phone header:** the content-language picker covered the breadcrumb (Payload positions it with `right` only); `margin-right` on the header actions mirrored too.
- **Fixed — SVG uploads** (script in a same-origin file, a path from an editor account to an administrator's session, SEC-013): the media library accepts JPEG, PNG, WebP, AVIF, GIF and PDF only.
- **Fixed — phone breadcrumb** on edit pages could not shrink and ran under the language picker.
- **Fixed — "forgot password"** promised an email that no mail provider sends: the screen now explains the real procedure, and the operation is refused (a users `beforeOperation` hook, so every path spelling is covered) until `MAIL_PROVIDER` is set (SEC-012).
- **Fixed — CSP precedence** (SEC-014): a config header replaces a route's own CSP, so `/legacy-media/*` had lost its sandbox; it is now excluded from the public CSP, and uploaded files keep `script-src 'none'` under the new anti-framing header.
- **Fixed — untranslated admin labels:** "Source" on every content type, «ISBN», social network names; a unit test now walks every collection and the site settings and fails on any label, option or description without Arabic and English.
- **Admin identity:** the Center's mark and name on the sign-in screen, in the header and the browser tab; warm-paper/deep-green palette and brand-green primary actions derived from the site tokens at Payload's own lightness steps (contrast preserved, help texts raised to AA); the site's Arabic UI face (IBM Plex Arabic) and Naskh for titles.
- **Dashboard:** greeting with role badge; "needs attention" cards; content status per section (published / drafts / archived, each a filtered link, with "add"); the last eight edits; today's machine-translation budget; shortcuts. Every number is a live count with the user's own access.
- **Languages:** the admin is Arabic by default whatever the browser language; a one-click Arabic ⇄ English switch in the header and on the sign-in screen (saved); the header picker reads «لغة المحتوى» / "Content language" so it is no longer confused with the interface language; dates as «28 أكتوبر 2026 · 20:05».
- **Tests:** `scripts/admin-e2e.mjs` — real-browser journeys with admin, editor and reviewer (sign-in errors, dashboard numbers vs the database, language switch, list pages, create → publish → delete, role limits, phone layouts, sign-out); runs in CI's smoke tier. Smoke also asserts the relative clamp redirect, the anti-framing headers, the refused reset endpoint and the Arabic default.

## [5.13.0] - 2026-10-27
### Editorial dashboard, article lead image, tidy titles, dependency updates
- **Admin dashboard:** a "what needs attention" panel per role — pending reader reviews, new messages, published articles without a topic, drafts per section, latest event date; every number opens the filtered list. Counts run with the user's own access; reviewers see only reported translation errors. Arabic RTL, light/dark and phone checked.
- **Articles:** an optional lead image (sidebar "Image"), shown at the top of the article and used first by its share card and JSON-LD. Migration `20261026_234603_article_lead_image` (rehearsed up/down/up).
- **Titles and names** are tidied on every write: invisible direction controls and decorative kashida runs removed, the hijri «هـ» kept. Migration `20261027_120000_tidy_titles` cleans the 11 stored ones (RES-008).
- **Dependencies:** Payload 3.92.0 (no migration needed), Anthropic SDK 1.1.0, react-dom 19.3.1 (now matches react), typescript-eslint 8.72, node-html-parser 9.0.5 (Dependabot #41–#45).

## [5.12.0] - 2026-10-27
### Article cards with their own illustration, redirect matrix in CI, role hardening
- **Social cards:** an article without a cover shows its first card-worthy illustration (framed beside the title; thumbnails, title strips and tall scans skipped); article JSON-LD always has an image; author pages are `og:type profile`; the magazine card no longer repeats the issue number; card revision `?d=4`.
- **Legacy URLs:** `scripts/redirect-matrix.mjs` checks every legacy id and the other old URL shapes and runs inside `npm run smoke`; the legacy rewrite moved to `next.config.ts` (the proxy rewrite occasionally answered 500); `/magazine` redirects to the issues list.
- **Security:** the translation reviewer role can no longer publish, unpublish or re-file documents (SEC-010); editors and reviewers can read only their own user account (SEC-003).
- **Docs:** access and roles guide, test runbook, project review and release readiness of 2026-10-27.

## [5.11.0] - 2026-10-25
### Undated bucket in the year facet, social cards v3, parity and peer review
- **Year facet:** an "Undated" option (with its count) so documents without a reliable date no longer vanish from the filter (RES-011); `?year=undated`.
- **Social cards v3:** over a photo the title is confined to the lower two or three lines so the picture stays visible; card URLs carry the design revision (`?d=3`) so 30-day edge caches fetch the new look.
- **Docs:** [parity and peer review](docs/research/PARITY_AND_PEER_REVIEW_2026-10-24.md) — legacy-site parity, what peers do, guard rails, next ideas.

## [5.10.0] - 2026-10-24
### Clearer social cards, loading feedback, responsive guard, dead-code clean-up
- **Social cards (OG):** photos are no longer blurred or dimmed (only the header and the title area are shaded) and the title sits at the bottom so the picture stays visible; book and issue covers are larger (318×477).
- **Loading feedback:** every busy button (contact, newsletter, review forms) shows a spinner and `aria-busy`.
- **Responsive guard:** a browser journey checks 20 pages at 320, 360, 768 and 1024 px for horizontal overflow; it found and fixed the English header at 320 px.
- **Clean-up:** knip (configured entry points) finds no unused files or dependencies; 17 dead exports/types and their imports removed (language negotiation duplicate, engine factory, unused date/html helpers…); `npm run knip` runs in CI.
- **Tooling:** `scripts/sync-branches.sh` fast-forwards every `claude/*` branch to `master` and refuses to touch unmerged work.

## [5.9.0] - 2026-10-24
### Books list view, "About" sections, light-theme review, footer and 404 polish
- **Books:** a list view (rows with cover, author, year, PDF badge and the first lines of the description) next to the grid; book and issue pages get an "About this book / issue" section heading.
- **Light theme:** every page type reviewed at 390 and 1440 px; no changes needed.
- **Footer:** the two WhatsApp numbers show their city so they are told apart; the 404 page's English line is quieter.

## [5.8.0] - 2026-10-24
### Search and filters in every section, modern sidebar, loading states, UI review fixes
- **Search inside every section:** a prominent search bar above the results of news, articles, books, issues, events, forum and videos (issues and videos had no search at all). Enter or the button applies it, a chip and a clear button show it, `/` and the global search are unchanged.
- **Filters panel:** a card with an active-filter badge and a "clear" link, highlighted selected options, count pills, find-as-you-type inside long lists (authors, now the top 40), phone bottom sheet unchanged. Fix: the sort menu and search box live outside the filter form and are now handled through their `form` attribute (clean URLs, no `sort=newest`).
- **Motion and loading:** result cards rise in with a short stagger, a progress bar at the top while a page or filter loads (disabled by the reduced-motion rule). A `loading.tsx` skeleton was tried and rejected: streaming sends status 200 before `notFound()` runs, which made missing pages soft 404s (caught by the smoke tier).
- **UI review of 26 page types (390/1440 px):** article byline icons, centred reading column, videos list layout, contact form width, theme-aware cover placeholder, authors index, topics card, hero skyline, `/en` phone overflow.
- **SEO/OG:** per-author social card; sitemap without `<priority>` (tested builder); video pages `og:type video.other`.
- **Tests and CI:** browser journeys (52 checks incl. section search) and a sitemap sweep run in CI; a live-check workflow after every deploy and daily.
- Books still have no category facet: none of the 52 books has a category yet (editorial input needed).

## [5.7.0] - 2026-10-21
### Browser tests run in CI
- CI's smoke tier now runs `scripts/e2e.mjs` (41 checks in real Chrome) and `scripts/site-sweep.mjs` (77 sampled pages, 120 links) against the built server; server logs are uploaded when it fails. Locally: `RUN_E2E=1 npm run smoke`.
- e2e page loads allow a cold server 45 s and retry once on a timeout (the first request to a page renders and caches it).

## [5.6.0] - 2026-10-21
### Browser tests, search fix, social previews, book page
- **Fix:** pressing Enter or the button in the header search panel did nothing (the panel closed and unmounted the form before its native submit). The form now navigates explicitly. Found by the new browser journeys.
- **Browser tests:** `scripts/e2e.mjs` (puppeteer-core, real Chrome): defaults and theme, search, article tools and offline reading through the service worker, mobile menu focus, skip link, language switch, contact and admin login pages, clean console on 12 pages. `scripts/site-sweep.mjs`: stratified sitemap sample (status, title, description, canonical, one h1, lang/dir, alt text, JSON-LD, og:image, leaked text) plus a link check.
- **Social previews:** video pages are `og:type video.other` with `og:video` (privacy-friendly embed) only when the item really has a YouTube id. `scripts/seo-audit.mjs` now verifies that generated cards are real 1200x630 PNGs, og:type per template, twitter:image and article:modified_time.
- **Book pages:** a labelled WhatsApp request button, a plain "publication year not stated" text instead of the bibliographic "د.ت." on cards and in the facts list (citations keep "n.d."), smaller cover on phones.

## [5.5.0] - 2026-10-21
### Deploy hardening, honest performance reporting, review notices
- **Fix:** the Docker image build failed because the new `prepare` hook script needed repo files that the `deps` stage does not have (staging was never affected: the build failed before shipping). `prepare` is now self-contained; CI builds the production image on every PR so Docker-only failures are caught before merge.
- **Preview notices:** About, privacy and terms say they await the Center's approval (preview only).
- **Workflow:** `CLAUDE.md`, pre-commit gate (`npm run check`), `security-reviewer` and `arabic-ux-reviewer` subagents, `hadramout-release` skill, research note on official Claude Code and Google guidance.
- **Performance:** Lighthouse workflow on a clean runner (median of 3). Finding: the site scores 92–95 with TBT < 100 ms; the "LCP ≈ 3 s" is Lighthouse's model (observed ≈ 0.2 s) — the report now shows both and judges only measured values. A font-preload experiment was A/B tested and rejected.
- **Roadmap:** launch gates G1–G11 with owners and verification.

## [5.4.0] - 2026-10-21
### Staging safety and the move to a new host/domain
- **Staging-safe by default:** `SITE_ENV` (unset = staging) → `X-Robots-Tag: noindex, nofollow, noarchive` on every response, meta robots noindex, robots.txt without sitemap and without `Disallow`, visible "preview version" banner. `SITE_ENV=production` is the explicit launch switch. Both modes are asserted in the smoke tests.
- **`scripts/cutover-check.mjs`:** verifies a deployment from outside (host consistency of canonical/hreflang/OG/sitemap/RSS, indexing mode, redirects, headers, health, REST cap); runs in CI against the production-mode server.
- **Docs:** move runbook (Arabic) with decisions, couplings, phases, rollback; `deploy/standalone-host/` Caddy templates (untested until the first real host); client requirements checklist and meeting agenda (Arabic).
- **Tooling:** the smoke script clears runtime page caches before running.

## [5.3.0] - 2026-10-20
### Dark default, researcher tools, offline, quality tooling
- **Defaults:** dark theme rendered by the server (no flash, works without JS; visitor choice persists); Arabic stays the default regardless of the browser language.
- **Researchers:** copy with attribution, open catalogue export (`/api/hc/catalog`, CSV/JSON), saved list exports RIS/BibTeX/CSL-JSON, per-topic and per-author RSS.
- **Accessibility:** high-contrast mode (`prefers-contrast: more`, AAA tokens) and forced-colors support.
- **Operations:** maintenance mode (`MAINTENANCE_MODE=1`), offline support for saved articles (service worker), `npm run quality` editorial report.
- **Fix:** `/api/hc/catalog?type=constructor` returned a 500 (now 400).
- **Docs:** feature plan, security review, launch asset drafts.

## [5.2.0] - 2026-10-20
### Runtime test tier, search, dependencies
- **CI:** seeds a throwaway database from the snapshot, starts the standalone server and runs the smoke script (routes, regression checks, SEO audit) — previously CI only built the app.
- **Search:** 60 s result cache cleared on every index write; typeahead validates `lang` and is rate-limited.
- **SEO:** Event JSON-LD only with a start date (+ address), otherwise CreativeWork; real `/favicon.ico`; RSS channel title follows the feed language.
- **Dependencies:** Payload 3.90.2 → 3.91.0 (production advisories 17 → 12); additive migration for `*_locales(_parent_id)` indexes (up/down tested).
- **Docs:** consolidated backlog (101 findings) and roadmap; performance profile.

## [5.1.0] - 2026-10-19
### Audit and hardening (see `docs/reports/BASELINE_REPORT.md`, `docs/planning/PROGRESS.md`)
- **Security:** REST reads capped (`limit<=100`, `depth<=2`; previously `limit=1000&depth=3` returned 1.4 MB anonymously); unused GraphQL removed; health endpoint no longer leaks user existence or error text.
- **Reliability:** only a missing/unreadable document renders 404 — database failures now surface as 5xx instead of being cached as "gone"; implausible ids → 404; route error boundary.
- **Operations:** backups include the mirrored legacy images and fail loudly; deploy aborts if the pre-deploy backup fails.
- **SEO/content:** magazine citations name the periodical; video JSON-LD thumbnails valid; the migrated "المرجع … اضغط هنا" line is dropped from descriptions, cards, JSON-LD and feeds; importer keeps titles with names.
- **Tooling:** ESLint covers `.tsx`; stray `node_modules` recovery copies ignored.
- **Docs:** audit of legacy parity, architecture, data model/IA, migration and redirects; benchmark review.

## [5.0.0] - 2026-10-16
### Redesign v3 — scholarly-editorial UI, discovery, SEO (see `docs/09-redesign/`)
- **SEO/social:** runtime `robots.txt`/manifest (live robots.txt pointed at the legacy domain), title template, correct `og:site_name`, `og:image:alt`, article/book OG fields, branded per-page 1200×630 social cards with correct Arabic shaping (`/og/...`), Organization/WebSite/CollectionPage/ProfilePage JSON-LD, topic and author sitemap entries, `scripts/seo-audit.mjs`.
- **Design system:** new tokens and components (Naskh display + Plex UI), text-first article lists, cover shelves, event/date blocks; contrast of every token pair tested in light and dark.
- **Discovery:** header search with typeahead on every page; faceted lists with exact counts, URL state, chips and phone bottom-sheet; two-level **topics** with landing pages; search v2 with type/year/author facets.
- **Reading:** TOC with scroll-spy, progress bar, reader settings, permalink + citation box, related and previous/next, issue contents, add-to-calendar (.ics).
- **Community:** moderated reader reviews (admin approval; aggregate rating published only with ≥3 approved reviews).
- **Timeline:** era groups, unambiguous year ranges, scientific-review status per entry.
- **Data:** migrations for topics/reviews/timeline fields; safe editorial corrections (see `docs/09-redesign/02-editorial-issues.md`).
- **Fixes:** English plural fallback showed Arabic for 1-minute reads; filtered/paginated list canonicals.

## [4.0.0] - 2026-10-15
### Rebuild on Next.js 16 + Payload CMS 3
- Full rewrite: bilingual RTL/LTR responsive site, admin CMS with roles, AI auto-translation (~90 languages, Arabic source), FTS5 Arabic search, scholarly citations, JSON-LD/SEO, RSS, legacy URL redirects.
- Migrated 1,454 items from hadramout.center.
- Docker + Caddy + GitHub Actions (CI, deploy, rollback), backup/restore scripts, deployment/QA/handover docs.

All notable changes to the Hadhramout Center Digital Platform are documented here.

## [3.0.0] - 2026-10-11
### Enterprise Academic Release V3.0 (Live Portal Parity & 5000% Architectural Leap)
- **Live Portal Parity:** Audited and synchronized live data from `https://hadramout.center/` including Issue 41, peer-reviewed articles by notable Hadhrami scholars, UNESCO heritage coverage, Ba-Huraiz and Bakathir cultural forums, and the latest published dictionaries.
- **Dedicated News Engine:** Added `#news` route, breaking news ticker banner, institutional press releases, and high-resolution event cards.
- **Peer-Reviewed Studies Engine:** Added `#articles` route and academic studies catalog covering archaeology, linguistics, diaspora, and literature.
- **Academic Article Reader:** Implemented rich reading modal with reading progress indicator bar, dynamic font scaling, estimated reading time, and instant citation generators.
- **Command Palette (`Ctrl + K` / `Cmd + K`):** Implemented instant keyboard-driven search and navigation across all views, books, and articles.
- **Digital Sharing & Dynamic OpenGraph Suite:** Created interactive OpenGraph and Twitter card live preview modal with instant clipboard copying, social direct sharing, and dynamic DOM `<meta>` synchronization.
- **Interactive Heritage Media:** Responsive 16:9 modal video player for symposium recordings and dedicated heritage audio player.
- **Rare Archival Manuscripts Vault:** Added `#manuscripts` view and interactive folio inspector modal (`#folio-viewer-modal`) with zoom levels (up to 3x), contrast inversion for faded carbon inks, and codicological cataloging.
- **Historical Geography & Landmarks Map:** Added `#map` view with categorized heritage sites (ports, mud skyscraper citadels, royal palaces) with GPS coordinates and architectural descriptions.
- **PWA Offline Service Worker:** Implemented `sw.js` with Cache-First asset persistence and Network-First dynamic caching for seamless offline research across remote valleys.
- **Scholarly Newsletter Dispatch:** Integrated subscription engine for journal announcements, conferences, and new monograph releases.
- **Academic Citation & Exporters:** Direct export for APA 7th, Chicago 17th, MLA 9th, BibTeX (`.bib`), RIS (`.ris`), and Markdown (`.md`).
- **Catalog Layout Flexibility:** Added Grid vs. List view switcher with dynamic sorting by Year, Title, and Popularity.
- **Audio Haptics:** Subtle Web Audio API acoustic micro-feedback on primary interactive controls.
- **Validation Suite:** Updated `scripts/validate.js` to assert data integrity for news, articles, manuscripts, landmarks, and PWA assets.

## [1.1.0] - 2026-10-07
### Autonomous Engineering Standards, Arabic Master Playbook & Verification Suite
- **Added:** Workspace autonomous agent rules suite in `.agents/rules/` (`engineering-standards.md`, `autonomous-workflow.md`, `git-workflow.md`, `quality-assurance.md`).
- **Added:** Top-level agent directives and architecture manual in `AGENTS.md`.
- **Added:** Master Arabic platform manual, outreach playbook, client directory, and step-by-step UAT testing guide in `MANUAL_AND_AUDIT_ARABIC.md`.
- **Added:** Comprehensive multi-viewport browser testing covering dark mode, font scaling, bookmarks, RIS/BibTeX export, and bilingual transitions.
- **Enhanced:** Production readiness test suite running with 100% pass rate.

## [1.0.0] - 2026-09-25
### Initial Production Release (Novixa Flagship Pro Bono Contribution)
- **Added:** Full institutional knowledge platform with bilingual (Arabic/English) support.
- **Added:** Comprehensive `/about` institutional view fixing legacy 404 error.
- **Added:** Publications catalog with multi-category filtering and academic citation generator (APA, Chicago, MLA).
- **Added:** *Majallat Hadramout Al-Thaqafiyyah* periodicals showcase with Issue 40 feature.
- **Added:** Interactive historical timeline of Hadhramout covering ancient, Islamic, and modern eras.
- **Added:** Sub-50ms unified instant search across all assets.
- **Added:** *Muntada 'Ameed Al-Wafa* cultural forum archive and upcoming event alerts.
- **Added:** Direct WhatsApp routing for book orders and research inquiries.
- **Added:** Schema.org JSON-LD structured data for Google Scholar and institutional SEO.
- **Added:** Full documentation suite in `/docs` (research, strategy, ux, content, design, technical, qa, handover).

