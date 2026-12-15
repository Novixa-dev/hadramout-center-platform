# بنية الفروع والبيئات الثلاث (Production + Staging + Documentation)

تعمل منصة مركز حضرموت للدراسات التاريخية والتوثيق والنشر على ثلاث بيئات معزولة بالكامل على خادم Contabo VPS خلف **Mailcow Nginx Reverse Proxy** (المنافذ 80 و443) و**Cloudflare**:

| البيئة | الفرع | النطاق | المجلد على الخادم | الحاوية | قاعدة البيانات / Volume | Workflow |
|---|---|---|---|---|---|---|
| **Production** | `master` | `hadramout.center` (وحالياً `hadramout-center.novixa.dev` حتى تحويل DNS) | `/opt/hadramout-center` | `hadramout-center-app` (`:3000`) | `hc_data` | `.github/workflows/deploy.yml` |
| **Staging** | `staging` | `staging.hadramout.center` | `/opt/hadramout-center-staging` | `hadramout-center-staging-app` (`:3000`) | `hc_staging_data` | `.github/workflows/deploy-staging.yml` |
| **Documentation** | `docs` (Orphan) | `docs.hadramout.center` | `/opt/hadramout-center-docs` | `hadramout-center-docs-app` (`:8080`) | لا يوجد (موقع ثابت Nginx) | `.github/workflows/deploy-docs.yml` (على فرع `docs`) |

الشبكة المشتركة الوحيدة بين الحاويات وMailcow Nginx هي الشبكة الخارجية `hadramout-center-edge`. لا تُنشر أي منافذ على Host لأي حاوية من حاويات المنصة.

---

## 1. سير العمل اليومي وإدارة الفروع

1. **التطوير والمراجعة (Staging):**
   - تُنشأ التحديثات على فرع عمل ثم تُدمج في `staging`.
   - كل دفع إلى `staging` يشغّل `Deploy to Staging Server` تلقائياً، ويحدّث `hadramout-center-staging-app` فقط دون أي مساس ببيانات الإنتاج.
   - تبقى البيئة التجريبية في وضع `SITE_ENV=staging` (مع ترويسة `X-Robots-Tag: noindex, nofollow, noarchive` وشريط المعاينة، وبدون إرسال بريد حقيقي).
2. **الإطلاق إلى الإنتاج (Production):**
   - بعد التحقق على `staging.hadramout.center`، افتح Pull Request إلى `master` (الفرع المحمي بـ Linear History).
   - بعد نجاح فحوص CI (`check`, `docker`, `workflows`, `CodeQL`) والدمج، يشغّل `Deploy to Production Server` تلقائياً، ويأخذ نسخة احتياطية قبل التحديث، ويتحقق من الصحة مع Rollback تلقائي عند الفشل، يليه `Live check`.
3. **مزامنة `staging` مع أحدث تغييرات `master`:**
   ```bash
   git fetch origin
   git checkout staging
   git rebase origin/master   # أو git merge origin/master
   git push origin staging
   ```
4. **تحديث التوثيق (`docs`):**
   - فرع `docs` هو فرع مستقل (Orphan Branch) يحتوي فقط على ملفات التوثيق (`docs-site/`) وبناء الحاوية الثابتة (`Dockerfile`, `docker-compose.yml`, `nginx/`, `.github/workflows/deploy-docs.yml`).
   - لا يُدمج `docs` في `master` ولا العكس؛ التعديل فيه ينشر تلقائياً إلى `https://docs.hadramout.center`.

---

## 2. بيئات GitHub (Environments, Variables & Secrets)

| البيئة في GitHub | الفرع المسموح له بالنشر | Variables | Secrets |
|---|---|---|---|
| `production` | `master` فقط | `SITE_URL`, `LIVE_EXPECT` | `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` (موروثة أو مخصّصة) |
| `staging` | `staging` فقط | `SITE_URL=https://staging.hadramout.center`, `LIVE_EXPECT=staging` | `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` |
| `docs` | `docs` فقط | `SITE_URL=https://docs.hadramout.center` | `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` |

> **حماية حساب النشر (SEC-005):** يتوفر السكربت `deploy/scripts/setup-deploy-user.sh` لإنشاء مستخدم نشر محدود الصلاحيات `hc-deploy` مع Wrapper مملوك لـ `root` (`/usr/local/bin/hc-deploy-wrapper`) بقائمة أوامر ووسوم صور مسموحة فقط (بدون إضافته إلى مجموعة `docker`).

---

## 3. البريد الإلكتروني (SMTP)

يستخدم التطبيق `@payloadcms/email-nodemailer` عبر `src/lib/email.ts`:
- لا يتفعّل الإرسال الحقيقي إلا عند ضبط `MAIL_PROVIDER=smtp` و`SMTP_HOST` **و** `SITE_ENV=production`.
- في `staging` يبقى الإرسال معطلاً افتراضياً حتى لا تُرسل رسائل حقيقية أثناء الاختبار.
- عند ضبط `CONTACT_NOTIFY_EMAIL` في الإنتاج، تُرسل إشعارات تلقائية للرسائل الواردة عبر `/api/hc/contact` مع بقاء الحفظ في قاعدة البيانات مضموناً حتى لو فشل خادم البريد.

---

## 4. النسخ الاحتياطي والاستعادة

- **الإنتاج:** `/opt/hadramout-center/scripts/backup.sh` (يُشغّل تلقائياً قبل كل نشر ويومياً عبر cron) ويدعم النسخ الخارجي الاختياري عبر `BACKUP_RCLONE_REMOTE` أو `BACKUP_S3_URI` + `BACKUP_S3_ENDPOINT`.
- **البيئة التجريبية:** `/opt/hadramout-center-staging/scripts/backup-staging.sh` (معزول بالكامل عن نسخ الإنتاج، يحتفظ بآخر 3 نسخ فقط).

---

## 5. أوامر الإدارة اليومية والتراجع (Rollback)

```bash
# فحص جميع الحاويات والموارد
docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Image}}'
docker stats --no-stream

# سجلات التشغيل
docker logs -f --tail 100 hadramout-center-app
docker logs -f --tail 100 hadramout-center-staging-app
docker logs -f --tail 100 hadramout-center-docs-app

# التراجع السريع (Rollback) عبر وسم صورة موجودة مسبقاً
cd /opt/hadramout-center && ./scripts/deploy.sh hadramout-center-platform:sha-<COMMIT>
cd /opt/hadramout-center-staging && ./scripts/deploy-staging.sh hadramout-center-staging:sha-<COMMIT>
cd /opt/hadramout-center-docs && ./scripts/deploy-docs.sh hadramout-center-docs:sha-<COMMIT>

# اختبار Nginx وإعادة التحميل بأمان
MAILCOW_NGINX=$(docker ps --filter label=com.docker.compose.service=nginx-mailcow --format '{{.Names}}' | head -n1)
docker exec "$MAILCOW_NGINX" nginx -t && docker exec "$MAILCOW_NGINX" nginx -s reload
```
