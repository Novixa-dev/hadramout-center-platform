# توثيق منصة مركز حضرموت (`docs.hadramout.center`)

فرع مستقل (Orphan Branch) مخصّص لبناء ونشر الدليل الرقمي الرسمي لمنصة **مركز حضرموت للدراسات التاريخية والتوثيق والنشر** باللغتين العربية والإنجليزية.

## البنية المعمارية
- `docs-site/content/ar/` و`docs-site/content/en/`: فصول الكتاب المرجعي (10 فصول بكل لغة).
- `docs-site/lib/`:
  - `config.mjs`: بيانات الهوية والكلمات المفتاحية (SEO Keywords) لكل لغة وفصل.
  - `render.mjs`: تحويل Markdown وحساب زمن القراءة واستخراج عناوين الفصول.
  - `seo.mjs`: توليد JSON-LD (`Book` / `TechArticle` / `BreadcrumbList` / `Organization`)، `sitemap.xml` متعدد اللغات (`xhtml:link`)، `robots.txt`، `site.webmanifest`، و`llms.txt`.
  - `templates.mjs`: قوالب HTML متجاوبة بـ RTL/LTR وبطاقات Open Graph وTwitter Cards.
  - `og-and-pdf.mjs`: توليد بطاقات المشاركة الاجتماعية (`og-ar.png`, `og-en.png` بمقاس `1200×630`) وملفَي PDF (A4) باستخدام الخطوط العربية المضمّنة.
- `docs-site/assets/`: الأصول الثابتة (الخطوط، الشعار، CSS، JS مع بحث فوري ونسخ روابط الأقسام).
- `scripts/verify-dist.mjs`: فحص آلي قبل بناء Docker يتحقق من جميع الصفحات، ووسوم SEO/OG، وصحة JSON-LD، وتوقيع صور PNG، وملفات PDF.
- `Dockerfile` و`nginx/default.conf` و`docker-compose.yml`: حاوية `nginx:1.27-alpine` خفيفة تستمع على المنفذ الداخلي `8080` خلف Mailcow Nginx عبر الشبكة `hadramout-center-edge`.
- `.github/workflows/deploy-docs.yml`: بناء ونشر تلقائي عند كل Push إلى فرع `docs` نحو `/opt/hadramout-center-docs`.

## البناء والتحقق المحلي
```bash
npm ci
CHROME_PATH=/usr/bin/google-chrome npm run build:all
npm run verify:all
```
