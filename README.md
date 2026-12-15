# توثيق منصة مركز حضرموت (`docs.hadramout.center`)

فرع مستقل (Orphan Branch) مخصّص لبناء ونشر موقع التوثيق الرسمي لمنصة مركز حضرموت للدراسات التاريخية والتوثيق والنشر باللغتين العربية والإنجليزية.

## البنية
- `docs-site/content/ar/` و`docs-site/content/en/`: فصول الكتاب المرجعي بصيغة Markdown.
- `docs-site/assets/`: الأصول الثابتة (الخطوط، الشعار، CSS، JS).
- `docs-site/build.mjs`: مولّد الموقع الثابت مع البحث، RTL/LTR، Canonical URLs، Sitemap، وملفات PDF.
- `Dockerfile` و`nginx/default.conf` و`docker-compose.yml`: حاوية `nginx:1.27-alpine` خفيفة تستمع على المنفذ الداخلي `8080` فقط خلف Mailcow Nginx عبر الشبكة `hadramout-center-edge`.
- `.github/workflows/deploy-docs.yml`: النشر التلقائي عند كل Push إلى فرع `docs` نحو `/opt/hadramout-center-docs`.

## البناء المحلي
```bash
npm ci
npm run build
# مع PDF (يتطلب Chrome/Chromium):
CHROME_PATH=/usr/bin/google-chrome npm run build:pdf
```
