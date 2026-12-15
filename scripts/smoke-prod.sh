#!/usr/bin/env bash
# Starts the built standalone server (as Docker does) against an existing seeded DB and checks key routes.
# Usage: DB_DIR=./.smoke/data ./scripts/smoke-prod.sh   (after `npm run build`)
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SMOKE="${SMOKE_DIR:-${TMPDIR:-/tmp}/hc-smoke}"; APP="$SMOKE/app"; DB_DIR="${DB_DIR:-$SMOKE/data}"; PORT="${PORT:-3100}"
# run in place (copying breaks the symlinks in .next/node_modules on Windows); static assets are build artifacts
APP="$ROOT/.next/standalone"; mkdir -p "$SMOKE"
rm -rf "$APP/.next/static" "$APP/public" && cp -r "$ROOT/.next/static" "$APP/.next/static" && cp -r "$ROOT/public" "$APP/public"
rm -rf "$APP/.next/server/route-cache"   # pages cached at runtime by earlier runs: they bake in the host, port and SITE_ENV they were rendered with
cd "$APP" || exit 1
# start_server PORT [SITE_ENV]: the standalone server exactly as Docker runs it; prints the pid. SITE_ENV unset = staging behaviour.
start_server() {
  local port="$1" site_env="${2:-}"
  env NODE_ENV=production PAYLOAD_SECRET="${PAYLOAD_SECRET:-0123456789abcdef0123456789abcdef0123}" DATABASE_URL="file:$DB_DIR/payload.db" DATA_DIR="$DB_DIR" \
    MEDIA_DIR="$DB_DIR/media" SITE_URL="http://localhost:$port" TRANSLATION_PROVIDER=none PORT="$port" HOSTNAME=127.0.0.1 ${site_env:+SITE_ENV=$site_env} \
    node server.js > "$SMOKE/server-$port.log" 2>&1 &
  echo $!
}
wait_healthy() { for _ in $(seq 1 40); do curl -s -o /dev/null "http://127.0.0.1:$1/api/hc/health" && return 0; sleep 1; done; return 1; }
# the main run is a production-mode server (indexable): every route/SEO check below assumes it; staging behaviour is asserted at the end
STAGING_PID=""
PID=$(start_server "$PORT" production); trap 'kill $PID $STAGING_PID 2>/dev/null' EXIT
wait_healthy "$PORT"
fail=0
check() { code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT$1"); [ "$code" = "$2" ] && echo "ok   $1 $code" || { echo "FAIL $1 $code (want $2)"; fail=1; }; }
check /api/hc/health 200; check /ar 200; check /en 200; check /ar/articles 200; check /ar/articles/909 200; check "/ar/search?q=%D8%AD%D8%B6%D8%B1%D9%85%D9%88%D8%AA" 200
check /ar/authors 200; check /ar/timeline 200; check /ar/about 200; check /ar/contact 200; check /ar/saved 200; check /sitemap.xml 200; check /robots.txt 200
check /api/hc/waiting 401   # staff's notification counts: nothing for a visitor
check /feeds/ar/all.xml 200; check /articles/9597 301; check /admin 200; check /ar/nope 404; check /nope 307; check /de 200

# regression checks for fixed defects (see docs/planning/PROGRESS.md)
check /api/graphql 404                                   # GraphQL is disabled
check "/api/news?limit=1000&depth=3" 307                  # REST page size/depth are clamped by redirect
check /ar/articles/99999999999999999999 404              # implausible id is a 404, not a 500
check /ar/articles/2147483648 404
check "/ar/articles?page=9999" 404                       # page beyond the last one does not exist
check /ar/articles/0 404
check /feeds/zz/all.xml 404
# per-topic and per-author feeds, open catalogue export
check /feeds/ar/topic-54.xml 200
check /feeds/ar/author-146.xml 200
check /feeds/ar/author-99999999.xml 404
check /feeds/ar/topic-abc.xml 404
items=$(curl -s "http://127.0.0.1:$PORT/feeds/ar/author-146.xml" | grep -o '<item>' | wc -l)
[ "$items" -gt 0 ] && echo "ok   author feed has $items items" || { echo "FAIL author feed is empty"; fail=1; }
check "/api/hc/catalog?type=books&format=csv" 200
check "/api/hc/catalog?type=nope" 400
check "/api/hc/catalog?type=constructor" 400     # inherited object keys are not catalogue types
check "/api/hc/catalog?type=__proto__" 400
rows=$(curl -s "http://127.0.0.1:$PORT/api/hc/catalog?type=books&format=csv" | wc -l)
[ "$rows" -ge 40 ] && echo "ok   catalogue csv has $rows lines" || { echo "FAIL catalogue csv too short ($rows)"; fail=1; }
curl -s "http://127.0.0.1:$PORT/api/hc/catalog?type=magazines&format=json" | grep -q '"count":4[0-9]' && echo "ok   magazine catalogue json" || { echo "FAIL magazine catalogue json"; fail=1; }
check /favicon.ico 200
# offline support: the worker is served as JavaScript and always revalidated; the offline page is static
check /sw.js 200
check /offline.html 200
sw_headers=$(curl -s -D - -o /dev/null "http://127.0.0.1:$PORT/sw.js" | tr -d '\r')
case "$sw_headers" in *[Cc]ontent-[Tt]ype:*javascript*) echo "ok   sw.js is JavaScript";; *) echo "FAIL sw.js content-type"; fail=1;; esac
case "$sw_headers" in *[Cc]ache-[Cc]ontrol:*no-cache*) echo "ok   sw.js is always revalidated";; *) echo "FAIL sw.js cache-control"; fail=1;; esac
# defaults: Arabic regardless of Accept-Language, dark theme server-rendered (no flash, no JS needed)
lang_redirect=$(curl -s -o /dev/null -w '%{redirect_url}' -H 'Accept-Language: en-US,en;q=0.9' "http://127.0.0.1:$PORT/")
case "$lang_redirect" in */ar) echo "ok   default language ar (Accept-Language en ignored)";; *) echo "FAIL default language: $lang_redirect"; fail=1;; esac
home=$(curl -s "http://127.0.0.1:$PORT/ar")
case "$home" in *'<html lang="ar" dir="rtl" data-theme="dark"'*) echo "ok   dark theme is the server-rendered default";; *) echo "FAIL html element is not dark by default"; fail=1;; esac
case "$home" in *'id="hc-theme-color" name="theme-color" content="#0e1815"'*) echo "ok   theme-color meta is dark";; *) echo "FAIL theme-color meta"; fail=1;; esac
curl -s "http://127.0.0.1:$PORT/manifest.webmanifest" | grep -q '"theme_color":"#0e1815"' && echo "ok   manifest colors are dark" || { echo "FAIL manifest colors"; fail=1; }
# one retry on an empty answer: the first request to a freshly built server (cold caches) once came back empty and failed a check that passes on rerun
body() { local r; r=$(curl -s "http://127.0.0.1:$PORT$1"); if [ -z "$r" ]; then sleep 2; r=$(curl -s "http://127.0.0.1:$PORT$1"); fi; printf '%s' "$r"; }
clamp=$(curl -s -o /dev/null -w '%{redirect_url}' "http://127.0.0.1:$PORT/api/news?limit=1000&depth=3")
case "$clamp" in *limit=100*depth=2*) echo "ok   clamp target $clamp";; *) echo "FAIL clamp target '$clamp'"; fail=1;; esac
# the clamp redirect is relative: an absolute one (built on SITE_URL) sent the admin's own requests to another origin on any other host
clamp_loc=$(curl -s -D - -o /dev/null -H 'Host: other.example' "http://127.0.0.1:$PORT/api/authors?limit=250&depth=0" | tr -d '\r' | grep -i '^location:')
case "$clamp_loc" in [Ll]ocation:\ /api/authors\?*) echo "ok   clamp redirect is relative";; *) echo "FAIL clamp redirect is not relative: '$clamp_loc'"; fail=1;; esac
# the admin and the REST API cannot be framed by another site (clickjacking a signed-in editor)
for path in /admin/login /admin /api/news; do
  case "$(curl -s -D - -o /dev/null "http://127.0.0.1:$PORT$path" | tr -d '\r')" in *[Xx]-[Ff]rame-[Oo]ptions:\ SAMEORIGIN*frame-ancestors*|*frame-ancestors*[Xx]-[Ff]rame-[Oo]ptions:\ SAMEORIGIN*) echo "ok   no foreign framing of $path";; *) echo "FAIL $path can be framed"; fail=1;; esac
done
# no mail provider: the password-reset endpoint would only write reset tokens to the log (SEC-012)
reset=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -d '{"email":"nobody@example.org"}' "http://127.0.0.1:$PORT/api/users/forgot-password")
[ "$reset" = 403 ] && echo "ok   password reset by email is refused without a mail provider" || { echo "FAIL forgot-password answered $reset"; fail=1; }
reset_case=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -d '{"email":"nobody@example.org"}' "http://127.0.0.1:$PORT/api/users/Forgot-Password")
[ "$reset_case" = 403 ] && echo "ok   the refusal also holds for a case-changed path" || { echo "FAIL Forgot-Password answered $reset_case"; fail=1; }
case "$(curl -s -D - -o /dev/null "http://127.0.0.1:$PORT/api/media/file/nope.png" | tr -d '\r')" in *script-src\ \'none\'*frame-ancestors*) echo "ok   uploaded files keep a script ban";; *) echo "FAIL /api/media/file CSP lacks script-src 'none'"; fail=1;; esac
# a missing file at the root (an old link, a bot probing /wp-login.php) reaches the [locale] route: it must be a 404, not a crash
for missing in /nope.js /nope.png; do
  code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT$missing")
  [ "$code" = 404 ] && echo "ok   a missing file $missing answers 404" || { echo "FAIL a missing file $missing answered $code"; fail=1; }
done
# the admin is Arabic until staff pick a language, whatever the browser asks for
case "$(curl -s -H 'Accept-Language: en-US,en;q=0.9' "http://127.0.0.1:$PORT/admin/login")" in *'lang="ar"'*) echo "ok   admin sign-in is Arabic by default";; *) echo "FAIL admin sign-in follows the browser language"; fail=1;; esac
# capture first: `grep -q` quits at the first match, the 34 KB feed then hits a closed pipe and `pipefail` reported a failure at random
en_feed=$(body /feeds/en/all.xml)
case "$en_feed" in *'<title>Hadhramout'*) echo "ok   English feed channel title";; *) echo "FAIL English feed channel title"; fail=1;; esac
sug=$(body "/api/hc/suggest?q=%D8%AD%D8%B6%D8%B1%D9%85%D9%88%D8%AA&lang=")
case "$sug" in *'"href":"/ar/'*) echo "ok   typeahead falls back to ar and returns hits";; *'"href":"//'*) echo "FAIL typeahead produced a protocol-relative href"; fail=1;; *) echo "FAIL typeahead returned no hits: $sug" | cut -c1-160; fail=1;; esac
body /api/hc/health | grep -q '"users"' && { echo "FAIL health discloses user existence"; fail=1; } || echo "ok   health body"
body /ar/articles | grep -q "المرجع : مجلة" && { echo "FAIL citation boilerplate leaked into the list"; fail=1; } || echo "ok   no citation boilerplate in cards"

# the Center's feedback (2026-10-27) and decade book: every menu destination answers, the new pages and filters work
nav_paths=$(cd "$ROOT" && node --input-type=module -e "const m = await import('./src/lib/nav.ts'); console.log(m.navPaths().join('\n'))")
nav_bad=0; nav_n=0
for path in $nav_paths; do
  nav_n=$((nav_n + 1)); code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/ar${path%/}")
  [ "$code" = 200 ] || { echo "FAIL menu link /ar$path $code"; nav_bad=1; fail=1; }
done
[ "$nav_bad" = 0 ] && echo "ok   all $nav_n menu and utility-bar destinations answer 200"
check /en/about/identity 200; check /ar/about/no-such-page 404; check /ar/about/Bad_Slug 404; check /ar/governance 200
case "$(body /ar/about/identity)" in *'عقد من المنجزات والتحديات'*'الأهداف الاستراتيجية'*) echo "ok   identity page carries the decade-book text and source";; *) echo "FAIL identity page content"; fail=1;; esac
# the decade book's records (src/seed/book-records-data.ts): new rows exist, papers render, p. 67's shifted lecturer column stays out
case "$(body '/ar/events?kind=conference')" in *'المؤتمر العلمي الرابع'*'المؤتمر العلمي السابع'*|*'المؤتمر العلمي السابع'*'المؤتمر العلمي الرابع'*) echo "ok   book: conferences 4 and 7 listed";; *) echo "FAIL book: conferences 4 and 7 missing"; fail=1;; esac
case "$(body /ar/about/achievements)" in *'/ar/events?kind=panel'*) echo "ok   book: achievements page links the panels";; *) echo "FAIL book: achievements page"; fail=1;; esac
case "$(body /ar/about/media-work)" in *'حلوى السيد'*'5:57'*|*'حوارات ثقافية'*'حلوى السيد'*) echo "ok   book: film list on the media page";; *) echo "FAIL book: film list missing"; fail=1;; esac
case "$(body /ar/about/outreach)" in *'المعهد'*|*'جامعة حضرموت'*) echo "ok   book: outreach page";; *) echo "FAIL book: outreach page"; fail=1;; esac
case "$(body /ar/about)" in *'class="child-pages"'*'/ar/about/chairman-message'*) echo "ok   about lists its sub-pages";; *) echo "FAIL about hub has no sub-page list"; fail=1;; esac
partners=$(body /ar/partners | grep -o 'class="partner-card"' | wc -l)
[ "$partners" -ge 14 ] && echo "ok   partners page lists $partners institutions" || { echo "FAIL partners page lists $partners"; fail=1; }
case "$(body '/ar/events?kind=conference')" in *'<h1'*'المؤتمرات'*) echo "ok   events filtered by type carry the type as title";; *) echo "FAIL /ar/events?kind=conference title"; fail=1;; esac
case "$(body /ar/submit)" in *'8000'*|*'DEC-09'*|*'hadramout-center.org'*) echo "FAIL /submit still shows invented rules or contacts"; fail=1;; *) echo "ok   /submit has no invented publishing rules";; esac
case "$(body /sitemap.xml)" in *'/ar/about/identity'*) echo "ok   sitemap lists editor pages";; *) echo "FAIL sitemap misses /ar/about/identity"; fail=1;; esac
case "$(body /sitemap.xml)" in *'/ar/about/advisors'*) echo "FAIL sitemap lists a noindex page"; fail=1;; *) echo "ok   sitemap leaves out noindex pages";; esac
check /og/ar/platforms.png 200; check /og/ar/store.png 200; check /og/ar/constructor.png 404
# the digital platforms: accounts, requests and their walls. Writes rows, so only here on this throwaway copy, never against a live site.
(cd "$ROOT" && node scripts/platform-check.mjs "http://127.0.0.1:$PORT" --db "$DB_DIR/payload.db") || fail=1
# promotions ("ads"): schedule, targeting, pre-paint script, anonymous counter and its walls (writes and removes its rows)
(cd "$ROOT" && node scripts/promo-check.mjs "http://127.0.0.1:$PORT" --db "$DB_DIR/payload.db") || fail=1
# security fixes of this pass: staff-only assistant, no draft leaks through ?preview=1 or calendar files, dead route gone
assist=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'content-type: application/json' -d '{"action":"translate","title":"x","targetLang":"en"}' "http://127.0.0.1:$PORT/api/hc/editorial-assist")
[ "$assist" = 401 ] && echo "ok   editorial assistant refuses visitors" || { echo "FAIL editorial-assist answered $assist without a session"; fail=1; }
check /api/hc/calendar/events/1 404
node -e "const { DatabaseSync } = require('node:sqlite'); const db = new DatabaseSync(process.argv[1]); db.exec(\"INSERT INTO pages (slug, status) SELECT 'smoke-draft', 'draft' WHERE NOT EXISTS (SELECT 1 FROM pages WHERE slug = 'smoke-draft'); INSERT INTO pages_locales (title, body, _locale, _parent_id) SELECT 'draft', '<p>smoke-secret-draft</p>', 'ar', id FROM pages WHERE slug = 'smoke-draft' AND NOT EXISTS (SELECT 1 FROM pages_locales l WHERE l._parent_id = pages.id)\")" "$DB_DIR/payload.db"
draft=$(curl -s -w '\n%{http_code}' "http://127.0.0.1:$PORT/ar/smoke-draft?preview=1")
case "$draft" in *smoke-secret-draft*) echo "FAIL ?preview=1 shows a draft to a visitor"; fail=1;; *404) echo "ok   ?preview=1 does not show drafts to visitors";; *) echo "FAIL draft preview answered $(echo "$draft" | tail -1)"; fail=1;; esac
# production mode is indexable and has no preview banner (also on the prerendered 404 page)
prod_headers=$(curl -s -D - -o /dev/null "http://127.0.0.1:$PORT/ar" | tr -d '\r')
case "$prod_headers" in *[Xx]-[Rr]obots-[Tt]ag:*) echo "FAIL production sends X-Robots-Tag"; fail=1;; *) echo "ok   production has no X-Robots-Tag";; esac
prod_home=$(curl -s "http://127.0.0.1:$PORT/ar")
case "$prod_home" in *'data-site-notice="preview"'*) echo "FAIL production shows the preview banner"; fail=1;; *) echo "ok   production has no preview banner";; esac
case "$(curl -s "http://127.0.0.1:$PORT/ar/nope")" in *'data-site-notice="preview"'*) echo "FAIL preview banner frozen into the 404 page"; fail=1;; *) echo "ok   404 page has no preview banner";; esac
case "$prod_home" in *'name="robots" content="index, follow'*) echo "ok   production pages are indexable";; *) echo "FAIL production meta robots"; fail=1;; esac
case "$(curl -s "http://127.0.0.1:$PORT/robots.txt")" in *"Sitemap: http://localhost:$PORT/sitemap.xml"*) echo "ok   production robots.txt advertises the sitemap";; *) echo "FAIL production robots.txt"; fail=1;; esac

# pages with unapproved wording carry a notice in the preview only
case "$(curl -s "http://127.0.0.1:$PORT/ar/about")" in *data-review-notice*) echo "FAIL production shows the draft-approval notice"; fail=1;; *) echo "ok   production has no draft-approval notice";; esac

# the cutover check (used for the move to a new host/domain) must pass against this production-mode server
cc=$(node "$ROOT/scripts/cutover-check.mjs" "http://localhost:$PORT" --expect production 2>&1); cc_status=$?
[ "$cc_status" = 0 ] && echo "ok   cutover-check: $(echo "$cc" | tail -1)" || { echo "FAIL cutover-check"; echo "$cc" | grep -E "^(FAIL|cutover)"; fail=1; }

# staging mode (SITE_ENV unset): noindex everywhere, banner, no sitemap advertised, nothing blocked by Disallow (it would hide the noindex)
STAGING_PORT=$((PORT + 1)); STAGING_PID=$(start_server "$STAGING_PORT")
if wait_healthy "$STAGING_PORT"; then
  S="http://127.0.0.1:$STAGING_PORT"
  for path in /ar /ar/articles/909 /sitemap.xml /feeds/ar/all.xml /api/hc/health /favicon.ico; do
    case "$(curl -s -D - -o /dev/null "$S$path" | tr -d '\r')" in *[Xx]-[Rr]obots-[Tt]ag:*noindex*) echo "ok   staging X-Robots-Tag on $path";; *) echo "FAIL staging X-Robots-Tag missing on $path"; fail=1;; esac
  done
  # a dynamically rendered page: the home page is cached on disk per build directory and both test servers share it
  staging_home=$(curl -s "$S/ar/articles")
  case "$staging_home" in *'name="robots" content="noindex, nofollow'*) echo "ok   staging meta robots noindex";; *) echo "FAIL staging meta robots"; fail=1;; esac
  case "$staging_home" in *'data-site-notice='*) echo "ok   staging shows the preview banner";; *) echo "FAIL staging banner missing"; fail=1;; esac
  for page in about privacy terms; do
    case "$(curl -s "$S/ar/$page")" in *data-review-notice*) echo "ok   staging marks /ar/$page as awaiting approval";; *) echo "FAIL staging notice missing on /ar/$page"; fail=1;; esac
  done
  staging_robots=$(curl -s "$S/robots.txt")
  case "$staging_robots" in *[Ss]itemap:*) echo "FAIL staging robots.txt advertises a sitemap"; fail=1;; *) echo "ok   staging robots.txt has no sitemap";; esac
  echo "$staging_robots" | grep -q -i -E '^disallow: */ *$' && { echo "FAIL staging robots.txt blocks everything (noindex would be invisible)"; fail=1; } || echo "ok   staging robots.txt does not disallow the site"
else
  echo "FAIL staging server did not start"; fail=1
fi
kill "$STAGING_PID" 2>/dev/null

# the editorial quality report must run against the seeded database
qr=$(DATA_DIR="$DB_DIR" DATABASE_URL="file:$DB_DIR/payload.db" node "$ROOT/scripts/quality-report.mjs" 2>&1)
case "$qr" in *"## Articles"*"## Books and issues"*) echo "ok   quality report runs";; *) echo "FAIL quality report: $(echo "$qr" | head -3)"; fail=1;; esac
case "$qr" in *"## Skipped checks"*) echo "FAIL quality report skipped checks (schema changed?)"; fail=1;; esac
# metadata, canonical, JSON-LD, robots and sitemap on every route type (fails on errors, not warnings)
if [ "${SEO_AUDIT:-1}" = 1 ]; then
  (cd "$ROOT" && node scripts/seo-audit.mjs "http://localhost:$PORT" | tail -8) || fail=1
fi
# every legacy id of the old site must 301 to its new page (MIG-007); the other old URL shapes must not soft-404
(cd "$ROOT" && node scripts/redirect-matrix.mjs "http://127.0.0.1:$PORT" --db "$DB_DIR/payload.db" --follow 40 | tail -6) || fail=1
# real-browser journeys and a sitemap-sample sweep (needs Chrome: CI runners have it; locally set RUN_E2E=1)
if [ "${RUN_E2E:-0}" = 1 ]; then
  (cd "$ROOT" && node scripts/e2e.mjs "http://localhost:$PORT" --expect production | tail -14) || fail=1
  (cd "$ROOT" && node scripts/site-sweep.mjs "http://localhost:$PORT" --sample 60 --links 120 --expect production | tail -14) || fail=1
  # admin journeys with every staff role; they write (and then delete) a news item and two accounts, so only on this throwaway copy
  if [ -n "${ADMIN_EMAIL:-}" ] && [ -n "${ADMIN_PASSWORD:-}" ]; then
    (cd "$ROOT" && node scripts/admin-e2e.mjs "http://localhost:$PORT" | tail -16) || fail=1
  else
    echo "skip admin-e2e (set ADMIN_EMAIL and ADMIN_PASSWORD of the seeded admin)"
  fi
fi
exit $fail
