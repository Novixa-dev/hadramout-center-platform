# AGENTS.md — Hadhramout Center Platform (v2)

Digital archive and knowledge platform for the **Hadhramout Center for Historical Studies, Documentation and Publishing** (Mukalla, Yemen). Built by Novixa.

**Stack:** Next.js 16 + Payload CMS 3 + SQLite (libSQL), TypeScript, Node 24. Arabic-first, auto-translated to any language.
**Start here:** `docs/00-INDEX.md` · rules in `.agents/rules/`.

```bash
npm install
cp .env.example .env     # set PAYLOAD_SECRET etc.
npm run payload migrate  # create the database
npm run db:seed          # content snapshot + admin (ADMIN_EMAIL / ADMIN_PASSWORD)
npm run dev              # http://localhost:3000  (admin at /admin)
npm run check            # typecheck + lint + unit tests
npm run knip             # unused files / dependencies / exports (CI runs it)
node scripts/cutover-check.mjs <url>   # post-deploy / post-move verification of host, indexing mode, sitemap, redirects, headers
npm run quality                  # read-only editorial report from the databases (DATA_DIR / DATABASE_URL)
npm run build && npm run smoke   # runtime tier: probes the built standalone server (needs a seeded DB: DB_DIR=...); CI runs it on a fresh snapshot seed, with real-Chrome journeys and a sitemap sweep (`RUN_E2E=1` locally; needs Chrome)
```

Layout: `src/app` (routes) · `src/collections` · `src/i18n` (languages, translation engine) · `src/lib` · `src/components` · `src/styles` · `messages/` (UI strings) · `content/` (legacy snapshot) · `docs/`.

## Pitfalls (verified)
- **This site is a staging copy until launch.** `SITE_ENV` unset = `noindex` everywhere + preview banner; only `SITE_ENV=production` (set on the final host at launch) makes it indexable. After changing `SITE_URL`/`SITE_ENV` recreate the container (`docker compose up -d --force-recreate app`): pages cached at runtime keep the host and mode they were rendered with. Move procedure: `docs/05-deploy/03-move-to-new-host-and-domain.md`; verify a deployment with `node scripts/cutover-check.mjs <url> [--expect staging]`.
- **Pushing to `master` deploys** (today to the staging/review site, later to the live host). Owner's rule since 2026-10-24: no pull requests; verify locally (`npm run check`, build, `RUN_E2E=1 npm run smoke`), fast-forward push to `master` (never force), watch the Deploy workflow, run `node scripts/cutover-check.mjs https://hadramout-center.novixa.dev --expect staging` and `scripts/e2e.mjs` against the live URL, then fast-forward every `claude/*` branch to `master` (`bash scripts/sync-branches.sh`). CI re-runs the same checks on every push; the deploy rolls back by itself when the health check fails.
- **Local `next build`:** run with `TRANSLATION_PROVIDER=none` — production mode rejects the `.env.example` value `mock` (`src/config.ts`).
- **A broken `node_modules`** shows up as hundreds of `TS7016`/"Cannot find module 'next'" errors: run `npm ci`; never commit recovery copies (`.node_modules.recovery-*` is git/docker/eslint-ignored).
- **`/api/*` reads are capped** (`limit<=100`, `depth<=2`, via `src/proxy.ts`); paginate in scripts. GraphQL is disabled.
- **npm lifecycle scripts (`prepare`, `postinstall`) run inside Docker's `deps` stage, where only `package*.json` exist and there is no `.git`:** never make them depend on repo files or git; CI builds the production image on every PR for this reason (a `prepare` that called `scripts/setup-hooks.mjs` broke the first deploy attempt).
- **Not found vs failure:** only Payload 404/403 means "no such page" (`src/lib/errors.ts`); do not catch-all into `null`.
- **Backups must include `legacy-media`**; `deploy.sh` aborts if the pre-deploy backup fails.
- **A new collection** must be added to `src/admin/sections.ts` (sidebar group, dashboard card; unit-tested). **Never commit a database export:** the repository is public; `npm run legacy:db -- <dump.sql>` reads one from outside it.
- Current state, audits and next steps: `docs/planning/PROGRESS.md`.
