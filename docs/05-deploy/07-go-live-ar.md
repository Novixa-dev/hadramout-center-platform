# إطلاق المنصة على hadramout.center

**الحالة (2026-12-15):** الخادم جاهز. ينتظر فقط توجيه النطاق في Cloudflare، ثم أمر واحد على الخادم.
**مرتبط بـ:** [سجلات DNS](05-dns-records.md) · [دليل الانتقال](03-move-to-new-host-and-domain.md)

## ما جُهّز على الخادم

| الاسم | ما يعرضه |
|---|---|
| `hadramout.center` | المنصة (على المنفذين 443 و80، فيعمل مع أي وضع SSL في Cloudflare) |
| `www.hadramout.center` و`staging.hadramout.center` | تحويل 301 إلى `hadramout.center` |
| `docs.hadramout.center` | كتاب المنصة |
| `hadramout-center.novixa.dev` | المنصة كما هي، وتصبح تحويلاً 301 إلى `hadramout.center` عند الإطلاق |

الشهادة: مفتاح خاص وطلب شهادة (CSR) أُنشئا على الخادم ولا يغادرانه
(`/opt/mailcow-dockerized/data/conf/nginx/hadramout-center/origin-hc.{key,csr}`)، ومعهما شهادة مؤقتة موقّعة ذاتياً من المفتاح نفسه
(`origin-hc.pem`). الإعداد من المستودع: `deploy/nginx/` و`deploy/server-setup.sh`.

## 1. على صاحب حساب Cloudflare (بالترتيب)

1. **الموقع القديم إلى `old.hadramout.center`:** يُحذف سجل `old` الحالي (يعطي خطأ 522)، ثم في Workers & Pages ← مشروع الموقع القديم ←
   Settings ← Domains & Routes ← Add Custom domain: `old.hadramout.center`. يُتأكد أنه يفتح الموقع القديم.
2. **التوجيه:** يُزال `hadramout.center` (و`www` إن وُجد) من نطاقات مشروع الموقع القديم، ثم تضاف السجلات (كلها Proxied، السحابة البرتقالية):

   | Type | Name | Content |
   |---|---|---|
   | A | `@` | `161.97.75.64` |
   | AAAA | `@` | `2a02:c207:2363:4844::1` |
   | CNAME | `www` | `hadramout.center` |

   سجلا `staging` و`docs` موجودان ويشيران إلى الخادم.
   **لا تُمس سجلات البريد:** MX وSPF و`MS=` و`google-site-verification`.
3. **SSL/TLS ← Overview:** `Full`. (لـ`Full (strict)` تُصدر شهادة الأصل من الـCSR في الخطوة 5 أولاً، وإلا تظهر 526.)
4. **التخزين المؤقت:** لا قاعدة «Cache Everything» على `/admin` و`/api/*` و`/*/account` ولا على أي طلب فيه ملف الارتباط `hc_member`؛
   وقاعدة تتجاوز التخزين لـ`/sw.js`. تُراجع أي قواعد قديمة بقيت من الموقع السابق. يُوقف Rocket Loader وAuto Minify.
5. **(اختياري، يُنصح به)** SSL/TLS ← Origin Server ← Create Certificate ← «Use my private key and CSR» ← يُلصق
   `origin-hc.csr` (أسماء `hadramout.center` و`*.hadramout.center`، 15 سنة). الشهادة الناتجة تُرسل لنا (ليست سرية)، فتوضع مكان
   `origin-hc.pem` ويُعاد `server-setup.sh`، ثم يُختار `Full (strict)`.

## 2. علينا بعد التوجيه

```bash
ssh root@161.97.75.64 /opt/hadramout-center/scripts/go-live.sh
```

يتأكد أولاً أن `https://hadramout.center` يصل إلى المنصة (وإلا يتوقف دون تغيير شيء)، ثم يضبط `SITE_URL=https://hadramout.center`
و`SITE_ENV=production`، ويعيد إنشاء الحاوية، ويحوّل عنوان novixa.dev إلى النطاق. ثم:

```bash
gh variable set SITE_URL --body https://hadramout.center
gh variable set LIVE_EXPECT --body production
node scripts/cutover-check.mjs https://hadramout.center --expect production
```

ثم Search Console: خاصية النطاق، وتقديم `https://hadramout.center/sitemap.xml`.

**قبل التوجيه وبعده مباشرة:** إن وُجِّه النطاق ولم يُشغَّل `go-live.sh` بعد، فالموقع يعمل على النطاق لكن في وضع المعاينة (لا فهرسة، وشريط
«نسخة تجريبية»)، ولا ضرر في ذلك.

## 3. التراجع

- **عن الإطلاق دون DNS:** `go-live.sh --undo` يعيد `.env` السابق ووضع المعاينة وعنوان novixa.dev، ثم يُعاد متغيرا GitHub.
- **عن التوجيه:** في Cloudflare يُعاد `hadramout.center` نطاقاً لمشروع الموقع القديم (السجلات المحمية تتغير فوراً).
