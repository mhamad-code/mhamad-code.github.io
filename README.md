# الموقع الشخصي — محمد حمرة

موقع شخصي ثابت (HTML + CSS + JavaScript بدون إطار عمل وبدون خطوة بناء) لمشاريع محمد حمرة وتحديثاتها ومنشوراته ودروسه.
الموقع مبني على نفس هوية التصميم الأصلية للمستودع (الزجاج Glass، الألوان، الخطوط المحلية، الحركات، الوضع الفاتح والداكن).

- البريد: `mhamra148@gmail.com`
- GitHub: <https://github.com/mhamad-code>
- هدف النشر: `https://mhamad-code.github.io/` (كل الروابط في الصفحات نسبية، فتعمل أيضاً على أي مسار فرعي أو نطاق مخصص).

## الصفحات

| الصفحة | الملف | الوصف |
|---|---|---|
| الرئيسية | `index.html` | تعريف، آخر المشاريع، آخر التحديثات، آخر المنشورات، روابط الأقسام |
| المشاريع | `projects.html` | كل المشاريع مع فلترة (تطبيق/موقع/أخرى) وبحث |
| تفاصيل مشروع | `project.html?slug=<slug>` | وصف وصور وإصدارات وتحميلات وروابط، والأقسام الفارغة تُخفى |
| التحديثات | `updates.html` | إصدارات كل المشاريع مرتبة بالتاريخ |
| منشوراتي | `ai.html` | منشورات من ملفات JSON مستقلة |
| التجارب | `lab.html` | المشاريع اللي لها رابط تجربة مباشر |
| الدليل | `guide.html` | أدلة ومصادر (PDF، دروس، تحميلات، تجارب) |
| الدروس | `lessons.html` و`lesson.html?slug=<slug>` | دروس من ملفات JSON مستقلة |
| التحميلات | `learn/files.html` | ملفات `downloads.json` + ملفات الإصدارات المرفقة على GitHub |
| اقتراحات الزوار | `ideas.html` | نموذج يفتح بريد الزائر برسالة جاهزة (`mailto:`) |
| اطلب مشروعك | `request.html` | نموذج طلب مشروع عبر البريد (`mailto:`) |
| قريباً | `coming-soon.html` | المشاريع المعلنة اللي ما نزلت بعد |
| سياسة الخصوصية | `privacy.html` | سياسة الخصوصية |
| 404 | `404.html` | صفحة عدم وجود الرابط |

## البنية

```
data/
  projects.json          يُولَّد آلياً من GitHub (لا يُحرَّر يدوياً)
  projects.manual.json   تصحيحات + مشاريع يدوية خارج GitHub
  alerts.json            التنبيهات (المحتوى الوحيد الذي يتحكم بنظام التنبيهات)
  downloads.json         ملفات التحميل المضافة يدوياً
  guides.json            بطاقات صفحة الدليل
content/
  posts/index.json + *.json       المنشورات (كل منشور ملف مستقل)
  lessons/index.json + *.json     الدروس (كل درس ملف مستقل)
  coming-soon.json                صفحة «قريباً»
projects/<slug>/ABOUT.md          وصف المشروع (إن وُجد يُستخدم بدل README.md من GitHub)
assets/
  data.js     طبقة قراءة البيانات (كل الصفحات تقرأ منها)
  alerts.js   نظام التنبيهات (نفس نافذة .upd الأصلية)
  projects.js قائمة المشاريع وصفحة المشروع والتحديثات والتجارب
  content.js  المنشورات والدروس والدليل وقريباً والتحميلات
  request.js  نماذج البريد (تحقق + mailto)
  markdown.js محوّل Markdown آمن (وصف المشاريع والمنشورات وملاحظات الإصدارات)
  site.css    أنماط الصفحات الجديدة (من متغيرات glass.css/style.css فقط)
  style.css, glass.css, glass.js, motion.js, site.js, lab.css, guide.css ... (نظام التصميم الأصلي)
scripts/build-projects.mjs       مولّد data/projects.json
.github/workflows/update-projects.yml   تحديث يومي لـ data/projects.json
```

## نظام المشاريع

- `scripts/build-projects.mjs` يجلب المستودعات العامة غير الـFork لحساب `mhamad-code` (ويستثني مستودعي `design` و`mhamad-code.github.io`)، ثم يجلب آخر 10 إصدارات لكل مستودع (مع ملفاتها المرفقة)، ثم يدمج `data/projects.manual.json` ويكتب `data/projects.json`.
- التوكن المستخدم هو `secrets.GITHUB_TOKEN` المدمج في GitHub Actions داخل الـworkflow فقط. لا يوجد أي توكن في ملفات الموقع.
- مصدر الوصف في صفحة المشروع: `projects/<slug>/ABOUT.md` إن وُجد، وإلا `README.md` من مستودع GitHub (عبر `raw.githubusercontent.com` بدون توكن).
- الصفحات تقرأ `data/projects.json` فقط. الأقسام الفارغة (وصف/صور/إصدارات/تحميل/روابط) لا تظهر.

### إضافة مشروع غير موجود على GitHub

أضفه في `data/projects.manual.json` داخل `projects`:

```json
{
  "slug": "my-project",
  "name": "اسم المشروع",
  "title": "اسم المشروع",
  "summary": "وصف مختصر",
  "type": "app",
  "language": "Kotlin",
  "repo": "https://github.com/...",
  "demo": "https://...",
  "apk": "https://...",
  "cover": "assets/img/...",
  "images": [{ "src": "assets/img/x.jpg", "caption": "تعليق" }],
  "links": [{ "label": "دليل PDF", "url": "downloads/file.pdf", "download": true }],
  "releases": [{ "tag": "1.0", "name": "الاسم", "date": "2026-01-01", "notes": "ملاحظات", "url": "" }]
}
```

### تعديل مشروع آلي أو إخفاؤه

في `data/projects.manual.json` → `overrides` بمفتاح الـslug، وتدعم الحقول: `title, summary, type (app|web|other), demo, apk, cover, images, links, featured, hidden, releases, updatedAt`. وللاستثناء الكامل أضف الاسم إلى `exclude`.
(الـslug = اسم المستودع بحروف صغيرة وبدل الرموز `-`، مثال `Glasmio-Music` → `glasmio-music`.)

## نظام التنبيهات

- النظام هو نفس نافذة التحديث الأصلية في المشروع: نفس العناصر والتصميم والحركة (`.upd`, `.upd-card`, `.upd-x`, `.upd-body`, `.upd-k`, `.upd-acts`, `.upd-note`) من `style.css` و`glass.css`.
- المنطق في `assets/alerts.js`: يقرأ `data/alerts.json`، يتجاهل غير النشط والمنتهي، ويعرض أول تنبيه غير مغلق. الإغلاق بزر × أو Escape أو الضغط خارج النافذة أو بعد فتح الرابط، ويُسجَّل معرّف التنبيه في `localStorage["site-alerts-seen"]` حتى لا يتكرر.
- للتحكم بالمحتوى: عدّل `data/alerts.json` فقط. الشكل:

```json
{
  "alerts": [
    {
      "id": "unique-id",
      "title": "عنوان التنبيه",
      "text": "نص التنبيه",
      "kicker": "تنبيه",
      "image": "assets/img/example.jpg",
      "imageAlt": "",
      "url": "https://example.com",
      "urlLabel": "شاهد",
      "note": "ملاحظة صغيرة",
      "expires": "2026-12-31",
      "active": true
    }
  ]
}
```

- الحقول الاختيارية: `image, imageAlt, url, urlLabel, note, expires, kicker, closeLabel`. التنبيه بدون `url` يظهر بزر «تمام»، وبدون `image` يظهر نصاً فقط.
- لمعاينة التنبيه بدون تسجيله مقروءاً: أضف `?alert` إلى رابط الصفحة.
- `data/alerts.json` حالياً فارغ (`{"alerts": []}`) ولا يوجد أي تنبيه مخترع.

## المنشورات

- `content/posts/index.json`: `{ "posts": ["content/posts/file.json"] }` (الأحدث أولاً).
- ملف المنشور: `{ "slug", "title", "date": "YYYY-MM-DD", "tags": [], "body": "Markdown", "media": [{ "src": "assets/img/x.jpg", "caption": "" }] }`.

## الدروس

- `content/lessons/index.json`: `{ "lessons": [{ "slug", "title", "summary", "project", "projectSlug", "level", "date", "file" }] }`.
- ملف الدرس: الحقول السابقة + `sections`: `[{ "id", "title", "html" }]`. محتوى الدروس الحالي منقول من دليل هوجاس ستوديو الأصلي.

## التحديثات والتحميلات

- صفحة التحديثات تجمع إصدارات المشاريع من `data/projects.json` تلقائياً.
- صفحة التحميلات تجمع `data/downloads.json` + الملفات المرفقة بإصدارات GitHub.
- الملفات اليدوية في `data/downloads.json`: `{ "title", "summary", "project", "projectSlug", "type": "pdf|apk|zip|file", "url", "size", "date" }`.

## GitHub Action

`.github/workflows/update-projects.yml` يعمل يومياً (03:17 UTC) وعند التشغيل اليدوي (`workflow_dispatch`):
يشغّل `node scripts/build-projects.mjs` ثم يعمل commit لـ `data/projects.json` إن تغيّر. يحتاج فقط صلاحية `contents: write` المذكورة في الملف.

## النشر على GitHub Pages

- الموقع منشور من المستودع `mhamad-code/mhamad-code.github.io` (الفرع `main` / الجذر) على الرابط `https://mhamad-code.github.io/`.
- النشر مباشر من الملفات الثابتة بدون workflow نشر (لا خطوة بناء).
- `.nojekyll` موجود لأن مجلد `_external` يبدأ بشرطة سفلية.
- `404.html` يستخدم مسارات من جذر النطاق (`/assets/...`)، فهو مناسب للنشر على الجذر؛ على مسار فرعي تبقى بقية الصفحات تعمل، وتحتاج `404.html` تعديل المسارات.
- لتحديث الملفات: عدّل في المستودع ثم `git push` إلى `main`، وGitHub Pages يعيد النشر تلقائياً.

## الخدمات القديمة (مفصولة، الملفات محفوظة)

- أُزيل من `assets/site.js`: تتبع الزيارات وخانة الآراء عبر Supabase (`site-track`)، ونافذة تحديث هوجاس الثابتة (`hs-seen-ver`).
- لم تعد الصفحات الحالية تحمّل: `launch.js` (إعلانات Supabase)، `feed.js`، `ideas.js`، `lab.js`، `learn/assets/render.js` (`learn-catalog`)، `learn/assets/supabase.min.js`.
- الصفحات القديمة `brain.html`، `brain/app.html`، `montag.html`، `montag/privacy.html` بقيت في المستودع دون حذف، وأُضيف لها `noindex` وعُطّلت سكربتات الخدمات القديمة فيها بتعليقات، وغير مرتبطة بالموقع الحالي.
- `assets/launch.js` و`assets/ideas.js` و`assets/feed.js` و`assets/lab.js` و`learn/assets/render.js` و`learn/assets/supabase.min.js` و`assets/brain/*` و`montag/assets/*` بقيت كما هي دون تعديل.

## جاهزية Firebase لاحقاً

- كل قراءات البيانات تمر عبر `assets/data.js` فقط. لاحقاً يمكن استبدال `fetchJson` بنداء Firebase (Firestore/Storage) مع إبقاء الصفحات كما هي.
- النماذج (`request.js`) تجهّز `mailto:` فقط؛ يمكن إضافة إرسال إلى Firebase داخل نفس المعالج بعد نفس التحقق، مع بقاء `mailto:` كخيار احتياطي.
- بنية JSON (`projects`, `alerts`, `posts`, `lessons`, `downloads`) جاهزة للنقل كما هي إلى مجموعات Firestore.
- التنبيهات: يمكن جعل `loadAlerts` تقرأ من Firebase، مع بقاء `localStorage["site-alerts-seen"]` للتحكم بعدم التكرار.
