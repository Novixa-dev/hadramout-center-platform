# تدقيق وخطة توحيد تخزين الصور والملفات (Media & Files Storage Audit)

**التاريخ:** 2026-12-18  
**الحالة:** خطة معمارية معتمدة للتنفيذ (Issue / Architecture Plan)  
**الهدف:** توضيح أين تُرفع وتُخزَّن الصور والملفات حالياً في منصة مركز حضرموت، ولماذا وُجد هذا التوزّع، وما المخاطر المترتبة عليه، وما الحل الاحترافي الموحّد المقترح.

---

## 1. الوضع الحالي: أين تُرفع وتُخزَّن الملفات اليوم ولماذا؟

تُخزَّن الملفات حالياً في **أربعة مسارات منفصلة**:

| النوع | مكان الرفع والتخزين الفعلي | رابط الخدمة | لماذا وُضع هنا؟ |
|---|---|---|---|
| **1. الوسائط المرفوعة عبر لوحة التحكم (صور، PDF، صوتيات)** | مجلد محلي داخل Docker Volume (`hc_data:/data/media` عبر `MEDIA_DIR`) | `/api/media/file/<filename>` | الإعداد الافتراضي السريع لـ Payload CMS (`src/collections/Media.ts`) مع توليد 3 أحجام WebP (`thumb`, `card`, `large`) |
| **2. وسائط وكتب الموقع القديم (Legacy Media)** | تُجلب كسولاً من `https://files.hadramout.center/media/` و`https://media.hadramout.center/` وتُخزَّن محلياً في `hc_data:/data/legacy-media` | `/legacy-media/<path>` | ضمان عدم انقطاع صور وملفات PDF الموروثة من WordPress بعد إغلاق الاستضافة القديمة، وتجنّب مشاكل Mixed Content وCORS (`src/lib/legacy-media.ts`) |
| **3. سندات الدفع الخاصة (Payment Receipts)** | مجلد خاص داخل Volume (`hc_data:/data/receipts`) | `/api/receipts/file/<filename>` (`private, no-store`) | ملفات حساسة للموظفين فقط لا يجوز تخزينها في CDN عام (`next.config.ts`) |
| **4. أصول الهوية والخطوط الثابتة** | داخل صورة Docker (`public/brand`, `public/icons`, `public/fonts`) | `/brand/...`, `/icons/...`, `/fonts/...` | أصول ثابتة صغيرة تُبنى مع التطبيق |

---

## 2. لماذا يسبّب الوضع الحالي مشاكل تقنية وتشغيلية؟

1. **ضغط متزايد على قرص خادم Contabo VPS (استهلاك القرص 83%+):**
   - أعداد مجلة حضرموت والكتب تصل إلى **65 MB للملف الواحد**، ومع تراكم ملفات `media` + `legacy-media` + النسخ الاحتياطية اليومية على نفس القرص، يرتفع خطر امتلاء القرص وتوقف SQLite أو Docker.
2. **ازدواجية المسارات (`/api/media/file/...` مقابل `/legacy-media/...`):**
   - جزء من الملفات مخزّن محلياً وجزء آخر مُخزّن كنسخة مخبأة (cache) من R2 القديم، مما يعقّد الجرد، ويضاعف حجم أرشيف النسخ الاحتياطي (`backup.sh`).
3. **مرور الملفات الكبيرة عبر حاوية Next.js/Node.js:**
   - تقديم ملفات PDF بسعة 50–65 MB عبر Node.js يستهلك الذاكرة (RAM) وزمن المعالج (CPU) على الخادم المشترك، بينما الشبكات السحابية (CDN / R2) تقدّمها بسرعة أعلى وتكلفة نقل (egress) صفرية.
4. **صعوبة التوسع الأفقي أو نقل الخادم:**
   - ربط الملفات بـ Docker Volume محلي يعني أن أي نقل خادم يتطلب نقل غيغابايتات من الوسائط يدوياً.

---

## 3. أين يجب أن تُرفع وتُخزَّن الملفات؟ (المعمارية الاحترافية الموصى بها)

**الحل الموحّد والاحترافي:** اعتماد **Cloudflare R2** (تخزين كائنات متوافق مع S3، بدون رسوم نقل Egress، ومتكامل أصلاً مع Cloudflare DNS/CDN المستخدم لدى المركز):

- **Bucket 1 (عام عبر CDN):** `hadramout-media-prod` مرتبط بنطاق مخصّص مثل `https://cdn.hadramout.center` (مع تفعيل Cache Rules وHTTPS):
  - جميع وسائط Payload (`media`: الصور المرفوعة، ملفات PDF للكتب والمجلات وأبحاث المؤتمرات والندوات، الصوتيات).
  - جميع ملفات `legacy-media` بعد ترحيلها لمرة واحدة.
- **Bucket 2 (خاص 100% — Private):** `hadramout-receipts-prod` (بدون وصول عام):
  - سندات الدفع (`receipts`) وتُقدَّم فقط عبر Payload بتحقق جلسة الموظفين أو روابط موقّتة (Signed URLs).
- **Bucket 3 (معزول للبيئة التجريبية):** `hadramout-media-staging` لبيئة `staging.hadramout.center` حتى لا تختلط ملفات الاختبار بملفات الإنتاج.
- **Bucket 4 (نسخ احتياطي خارجي):** `hadramout-backups-prod` يُربط مباشرة بـ `BACKUP_RCLONE_REMOTE` أو `BACKUP_S3_URI` المجهَّزين بالفعل في `deploy/scripts/backup.sh`.

---

## 4. خطة التنفيذ والترحيل بدون أي توقف (Zero-Downtime Migration Plan)

### المرحلة 1: التجهيز في حساب Cloudflare (العميل / Novixa)
1. إنشاء الـ Buckets المذكورة أعلاه في Cloudflare R2.
2. ربط `hadramout-media-prod` بنطاق مخصّص `cdn.hadramout.center`.
3. إصدار مفتاح R2 API Token مقصور على هذه الـ Buckets فقط (`R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`).

### المرحلة 2: الربط البرمجي في Payload CMS
1. تثبيت المحوّل الرسمي `@payloadcms/storage-s3` المتطابق مع إصدار Payload (`3.96.0`).
2. تفعيله في `src/payload.config.ts` مشروطاً بوجود متغيرات `S3_BUCKET` و`S3_ENDPOINT` (مع بقاء التخزين المحلي fallback تلقائياً للتطوير المحلي وCI).
3. ضبط `generateFileURL` لتوجيه الملفات العامة مباشرة إلى `https://cdn.hadramout.center/<prefix>/<filename>` مع إبقاء `receipts` خاصة عبر `disableLocalStorage: true` وبدون وصول عام.

### المرحلة 3: ترحيل الملفات الحالية والتحقق
1. مزامنة `/data/media` و`/data/legacy-media` إلى R2 باستخدام `rclone copy` مع التحقق بالـ Checksums.
2. تحديث روابط `legacy-media` لتشير إلى `cdn.hadramout.center` (أو الإبقاء على `/legacy-media/*` كـ 301 Redirect مؤقت نحو R2).
3. التحقق من عمل جميع الصور وملفات PDF عبر `scripts/site-sweep.mjs` و`scripts/cutover-check.mjs`.
4. تحرير مساحة القرص على VPS بعد التأكد الكامل ووجود نسخة احتياطية خارجية.
