# MIGRATION_PLAN.md — خطة تحويل مستودع `mhamad-code/design` إلى الموقع الشخصي الرسمي

> المرحلة: **الأولى (التحليل فقط)**. لم يُعدَّل أي ملف من ملفات المشروع.
> المصدر: `https://github.com/mhamad-code/design` — الفرع `main` — آخر التزام `43df59b` — 64 ملفاً.
> تاريخ الفحص: 26 ديسمبر 2026.

---

## 1. ملخص المشروع الحالي

المستودع موقع ثابت عربي (RTL) كامل لمنصة **«هوجاس ستوديو»**: أداة مونتاج فيديو بالذكاء الاصطناعي تعمل مع Claude Code، ونشر على تيك توك. الموقع **ليس** مشروع React/Vue ولا فيه `package.json` ولا خطوة بناء. هو:

- **HTML ثابت** (صفحات `.html` جاهزة) + **CSS** + **JavaScript** خام (IIFE داخل `assets/`).
- الهيدر والفوتر ونظام الثيم (فاتح/داكن) مكتوبان نصاً في كل صفحة (لا يوجد محرك قوالب).
- **عرض المحتوى الديناميكي** يعتمد على دوال Supabase (Edge Functions) خارجية:
  - `ideas-api` لصفحة «أسئلتك/أفكار المتابعين».
  - `feed-api` لصفحة «الـAI» ولإحصاءات الزيارات (`site-track`).
  - `learn-catalog` لصفحات الشهادات/الدروس في `learn/files.html`.
  - `site-track` وخانة الآراء في الصفحة الرئيسية.
  - `ac_main_popup` لإعلانات لوحة الأدمن (`launch.js`).
  - Edge Functions خاصة بـ Montag (`montag/assets/config.js`).
- **مصادر التصميم**: خطوط محلية `Hojas Sans / Hojas Serif Display / Hojas Serif Text` + خط `IBM Plex Mono` منسوخ محلياً في `_external/`، ونظام «زجاج» (Glass) بألواح شفافة وضبابية ولون تمييز أحمر، مع وضع فاتح وداكن.
- **الأصول**: شعار SVG، أيقونات، صور لقطات، PDF دليل، أيقونات Montag.

**العنوان الحالي في الصفحة الرئيسية**: «هوجاس ستوديو: منتج مقطعك مع Claude» — الإصدار 4.70.
**الصفحات المنشورة في المستودع**: الرئيسية، تحديثات (نسخة مطابقة للرئيسية)، تجاربي، الـAI، الملفات، أسئلتي، الدليل، العقل الجماعي، Montag + سياسة خصوصية Montag + لوحة العقل الجماعي.
**لا يوجد**: GitHub Actions، `.nojekyll`، `package.json`، `data/`، صفحات مشاريع، 404، sitemap، اختبارات.
**حالة GitHub Pages**: غير مفعّلة (`has_pages = false`)، الفرع الافتراضي `main`.

### حساب GitHub `mhamad-code` — المستودعات العامة (غير Fork)
ظهر 30 مستودعاً عاماً، منها **7 Fork** (تُستثنى حسب طلبك): `Amplify`, `astra-mobile-apps`, `hugeicons-compose`, `jlatexmath-android`, `markdown`, `mcp-kotlin-sdk`, `sqlite-android`.
الباقي (23) تشمل: `agent`, `Ai-toll`, `Apk`, `aura-player`, `claude-code-cloud-template`, `design`, `developer-hub-storage`, `docs`, `Download-Apk`, `download_sakina`, `Freecode`, `Glasmio-Music`, `hamra`, `luminara-js`, `md`, `meta-web`, `meta-website-Mohamed-Hamra`, `mhamad-code`, `mhamad-code.github.io`, `Mm`, `Mohamed-Hamra-`, `Mohamed-Hamra-Portfolio`, `Motiva`, `music_design-`, `Nexora`, `Nexora-docs`, `Noon-Story`, `noon_study`, `social-web`, `VEXORA`.
بعضها فيه `homepage` على GitHub Pages (مثل `Ai-toll`, `Glasmio-Music`, `mhamad-code.github.io`, `Nexora-docs`, `social-web`, `Mohamed-Hamra-`, `meta-website-Mohamed-Hamra`). هذه مفيدة لصفحة «التجارب» و«المشاريع».

---

## 2. البنية التقنية والاعتماديات

| العنصر | الحالة |
|---|---|
| التقنية | HTML5 + CSS3 + JavaScript (ES2020+, IIFE) بدون أطر عمل |
| البناء | لا يوجد. الملفات تُنشر كما هي |
| الاعتماديات الخارجية | Supabase Edge Functions (قديم)، `learn.hojas.store`، `hojas-play.netlify.app`، `github.com/rakaga66/hojas-studio` |
| الخطوط | `assets/fonts/hojas.css` (6 ملفات woff2) + `_external/fonts.googleapis.com/css2__q5820b0d1.css` (IBM Plex Mono، 12 woff2 محلية) |
| الثيم | `localStorage["hojas-theme"]` + `data-theme="light|dark"` على `<html>`، الافتراضي داكن |
| الحركة | `assets/motion.js` (نظام حركة خاص: ظهور، تايم لاين حي في الهيرو، أزرار مغناطيسية) + `assets/glass.js` (WebGL: حقل ضوء + ألواح زجاج) |
| الصفحات المشتركة | هيدر `.site-header` + زر ثيم + زر قائمة + `nav#nav` + زر «حمّل الأداة» + فوتر `.site-footer` مكرّرة في كل HTML |
| روابط حساسة للمسار | `site.js` يستخدم `/assets/img/board.jpg` و`/#new` و`/downloads/...`، `lab.js` يستخدم `/lab/...`، `render.js` يستخدم `BASE='/learn'` → تحت GitHub Pages بمستوى فرعي (`/design/`) ستنكسر، وتحت نطاق مخصص أو مستودع `*.github.io` تعمل |

---

## 3. نظام التصميم المستخرج من الملفات

> كل القيم أدناه مأخوذة حرفياً من `assets/style.css` ثم `assets/glass.css` (الذي يُحمّل بعده ويتجاوز المتغيرات، فهو الطبقة الفعلية للهوية).

### 3.1 الخطوط
- `--font`: `"Hojas Sans", "IBM Plex Sans Arabic", "Segoe UI", Tahoma, Arial, sans-serif`
- `--display`: `"Hojas Serif Display", "Hojas Sans", "Segoe UI", Tahoma, serif`
- `--mono`: `"IBM Plex Mono", Consolas, "Courier New", monospace`
- أوزان Hojas Sans: 400 / 500 / 600–700. Hojas Serif Display: 500 / 600–700. Hojas Serif Text: 400.
- `--label: 80px` (وأصبح `0px` في `@media (min-width:1100px)` حسب السياق) و`--header-h: 80px` (في glass.css؛ 64px في style.css).

### 3.2 الألوان الفعلية (glass.css)
**الداكن (الافتراضي)** — `[data-theme="dark"]` / `:root` عند غياب prefers-color-scheme:
- خلفية `--bg: #0A0A0C`، ورقة `--paper: #0A0A0C`، سطح زجاجي `--white: rgba(255,255,255,.075)`، `--surface: rgba(255,255,255,.1)`، `--card: rgba(255,255,255,.075)`
- نص `--ink: #F6F3ED`، ثانوي `--muted: #C6C1B8`، خفيف `--faint: #9C978E`
- حدود `--line: rgba(255,255,255,.15)`، `--line2: rgba(255,255,255,.24)`
- تمييز `--accent: #D83A41`، مرور `--accent-hover: #E4484F`، نص التمييز `--accent-ink: #FF9A93`، `--on-accent: #FFFFFF`
- نجاح `--good: #9BDCAB`، خطر `--danger: #FFA79C`
- حقول `--field: rgba(0,0,0,.28)`، `--field-on: rgba(0,0,0,.4)`، `--well: rgba(0,0,0,.26)`
- نافذة `--dlg: rgba(20,20,25,.66)`، حجاب `--backdrop: rgba(4,4,6,.5)`
- زجاج: `--g-face` (تدرّج 158deg أبيض شفاف)، `--g-edge`، `--g-lift`، `--g-lift-s`، `--g-glint`، `--g-pill`، `--g-btn`، `--g-main` (تدرّج أبيض → عاجي `#D8D2C6`)، `--g-main-ink: #131216`، `--well-in`

**الفاتح** — `[data-theme="light"]`:
- `--bg: #ECEAE6`، `--paper: #F4F2EE`، `--white: rgba(255,255,255,.62)`، `--surface: rgba(255,255,255,.5)`، `--card: rgba(255,255,255,.62)`
- `--ink: #17161A`، `--muted: #4C4952`، `--faint: #6B6870`
- `--line: rgba(23,22,26,.13)`، `--line2: rgba(23,22,26,.22)`
- `--accent: #CF333A`، `--accent-hover: #B92A31`، `--accent-ink: #A8232A`
- `--good: #1F6B3A`، `--danger: #A02A20`
- `--g-main` داكن: `linear-gradient(180deg, #3A3840, #1D1C21 55%, #121115)`

**طبقة style.css الأصلية (ما زالت متغيرات مشتركة)**: `--paper`, `--white`, `--surface`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-hover`, `--accent-ink`, `--on-ink`, `--on-ink-muted`, `--ink-line`, `--danger`, `--g-bg/#747775` (زر جوجل)، `--gl-bg`, `--gl-bg2`, `--gl-well`, `--gl-head`, `--gl-band`, `--gl-dlg`, `--gl-hi`.

> ملاحظة مهمة: `style.css` وحده فيه لوحة ترابية (`#D97757`, `#FAF9F5`, `#141413`) لكن `glass.css` يُحمّل بعده على كل الصفحات ويحوّل الهوية إلى الزجاج + الأحمر. عند أي تعديل يجب استخدام **قيم glass.css** لأنها الظاهرة فعلياً، مع الحفاظ على متغيرات style.css كما هي.

### 3.3 الحواف والظلال والزجاج
- `--radius: 14px` (glass) / `12px` `--radius-lg: 22px`، `--pill: 999px`
- `--glass: blur(22px) saturate(170%)`
- الظلال/اللمعات: `--g-lift`, `--g-lift-s`, `--g-main-lift`, `--g-glint`, `--g-edge`
- بدون تدرّجات لونية زخرفية للخلفيات: التدرّج مستخدم فقط في أسطح الأزرار/الألواح (`--g-face`, `--g-pill`, `--g-btn`, `--g-main`)

### 3.4 الحركة
- `--t-fast:120ms`, `--t:160ms`, `--t-slow:240ms`, `--t-enter:560ms`, `--t-scene:760ms`, `--stagger:60ms`
- منحنيات: `--ease: cubic-bezier(.2,.7,.2,1)`، `--ease-out: cubic-bezier(.16,1,.3,1)`، `--ease-in-out`، `--ease-spring`، ودالة `--spring: linear(...)` في glass.css
- `@keyframes` موجودة: `rise`, `panel-in`, `fade-in`, `pop-in`, `card-in`, `row-in`, `word-in`, `chip-in`, `layer-in`, `bar-in`, `mask-up`, `wipe`, `settle`, `tick`, `drop`, `scan`, `type-c`, `like-pop`, `idea-pulse`, `lb-in`, `focus-in`, `draw-x`, `seg-close`, `sil`, `cut-in`, `fan`, `note-in`, `fill-to`, `ask`, `spin`, `login-shake`

### 3.5 الشبكة والتجاوب
- `.wrap` حاوية المحتوى، `.section` أقسام، `.section-head` (eyebrow + h2 + وصف)، `.band` شريط غامق
- نقاط التوقف المستخدمة: `360px` (متغير الجوال الصغر في glass.css)، `640px`, `720px`, `768px`, `820px`, `860px`, `1000px`, `1024px`, `1100px`
- اتجاه RTL دائم (`dir="rtl"` و`lang="ar"`)

### 3.6 المكتبة المكوّناتية (CSS) الجاهزة لإعادة التوظيف
- `style.css`: `.btn` بأنواعه (`btn-primary`, `btn-ghost`, `btn-line`, `btn-big`, `btn-stack`), `.hero`, `.section`, `.section-head`, `.steps/.step`, `.cards/.card` (+ motifs), `.get/.get-opt`, `.code/.copy`, `.feat` (`details`), `.faq`, `.page-head`, `.site-footer`, `.to-top`, `.share-btn`, `.lightbox`, `.toast`, `.hs-dialog`, `.upd` (نافذة تحديث), `.idea-*` (بطاقات/نماذج/فلترة), `.feed/.post`, `.gal`, `.filter-btn`, `.gbtn`, `.chapters`, `.theory`
- `glass.css`: `.site-header`, `.bar`, `.brand`, `.nav`, `.theme-btn`, `.nav-toggle`, `.to-top`, ألواح زجاجية، أزرار عاجية، نوافذ
- `guide.css`: صفحة الدليل (`.doc`, `.toc`, `.steps`, `.legend`, `.note`, `.warn`, `.code`, `.grid`, `.cover`)
- `lab.css`: شبكة التجارب والبطاقات و `.filter-btn` و `.lab-chips` و مشغّل `.play`
- `learn.css`: بطاقات وشريط تقدّم وملفات (`.file-row`, `.file-list`, `.filter-btn`)
- `brain/brain.css`: صفحة منتج مستقلة بهوية خاصة (`.b-*`) لا تخص الموقع الرئيسي
- `montag/assets/montaq.css`: هوية Montessori دافئة مستقلة (`--cream #E8DCC8`, `--orange #E8892B`)

---

## 4. خريطة المجلدات والملفات

```
design/
├── README.md
├── index.html            ← الصفحة الرئيسية لهوجاس ستوديو (هبوط المنتج)
├── updates.html          ← نسخة مطابقة بالبايت من index.html (md5 متطابق)
├── ai.html               ← «كل شي عن الـAI» (تغريدات من feed-api)
├── lab.html              ← «تجاربي» (يحمّل lab.js — يعرض الألعاب/المواقع)
├── ideas.html            ← «أسئلة المتابعين وأفكارهم» (نموذج + قائمة ideas-api)
├── guide.html            ← «الدليل» صفحة واحدة 625KB تتضمن 577KB CSS داخلي
├── brain.html            ← هبوط منتج «العقل الجماعي» (MCP)
├── montag.html           ← هبوط Montag (قائمة انتظار) بهوية مختلفة
├── favicon.ico
├── _external/            ← نسخة محلية من خطوط Google (IBM Plex Mono): CSS + 12 woff2
├── assets/
│   ├── style.css / glass.css / guide.css / lab.css
│   ├── site.js / motion.js / glass.js / launch.js
│   ├── ideas.js / feed.js / lab.js
│   ├── favicon.svg / apple-touch-icon.png / og.png
│   ├── img/board.jpg / img/studio.jpg
│   ├── fonts/hojas.css + 6 woff2
│   └── brain/ (app.js, brain.css, land.js)
├── brain/app.html        ← لوحة العقل الجماعي
├── downloads/hojas-studio-guide.pdf   ← دليل PDF (576KB)
├── learn/
│   ├── files.html        ← صفحة «الملفات» لهوجاس
│   └── assets/ (learn.css, render.js, supabase.min.js)
└── montag/
    ├── privacy.html      ← سياسة خصوصية Montag
    ├── assets/ (config.js, montaq.css, montaq.js, favicon, apple-touch, wordmark)
    └── media/og.jpg
```

---

## 5. جرد الملفات الكامل (64 ملفاً)

> الأعمدة: المسار | الوظيفة الحالية | الارتباطات | الوظيفة الجديدة المقترحة | الإجراء | سبب الاقتراح | التأثير.
> الرموز: **إبقاء** = كما هو، **إعادة توظيف** = نفس الملف بوظيفة جديدة، **تعديل** = تعديل محتواه، **تعطيل مؤقت** = يبقى في المستودع ويُزال من التنقل/التحميل مع تعليق واضح.

### 5.1 الجذر

| المسار | الوظيفة الحالية | الارتباطات | الوظيفة الجديدة | الإجراء | سبب الاقتراح | التأثير |
|---|---|---|---|---|---|---|
| `README.md` | سطر واحد: `# design` | لا شيء | وصف الموقع الشخصي + طريقة تشغيله محلياً + بنية `data/` + آلية النشر | تعديل (مرحلة لاحقة) | لا يوجد شرح للمستودع | توثيق فقط |
| `index.html` | الصفحة الرئيسية لهوجاس ستوديو (هيرو + تايم لاين حي + الجديد + التحميل + الخطوات + الميزات + الآراء) | `style.css`, `glass.css`, `lab.css`, `fonts`, `glass.js`, `motion.js`, `site.js`, `launch.js`, `lab.js`, `assets/img/*`, `downloads/hojas-studio.zip` (مفقود!) | الصفحة الرئيسية الشخصية: التعريف + نبذة + آخر المشاريع + آخر المنشورات والتحديثات + التنبيهات | إعادة توظيف + تعديل | نفسها الهيكل العام للهيرو/الأقسام؛ نبدّل المحتوى ونربطه بـ`data/*.json` | كل الصفحات تشبه هيدر/فوتر هذه الصفحة؛ ربط «حمّل الأداة» يتغير |
| `updates.html` | نسخة **مطابقة تماماً** لـ`index.html` (md5 نفسه) — غير مرتبطة بأي رابط في الموقع (تبدو أثراً من محاولة سابقة) | كما index | صفحة **«التحديثات»** الرسمية: قائمة تحديثات المشاريع من `data/projects.json` (إصدارات مرتبطة بكل مشروع) | إعادة توظيف + تعديل | الملف موجود ومكرر، ويمكن تحويله لصفحة التحديثات المطلوبة دون إنشاء ملف جديد | رابط «التحديثات» في التنقل والرئيسية |
| `ai.html` | صفحة «كل شي عن الـAI»: تعرض منشورات/تغريدات مع إعجاب وردود من `feed-api` (بدون حساب) | `glass.js`, `motion.js`, `site.js`, `launch.js`, `feed.js`, `style.css`, `glass.css` | صفحة **«منشوراتي»**: منشورات من ملفات JSON مستقلة في `content/posts/*.json` | إعادة توظيف + تعديل | نفس النمط: قائمة منشورات ببطاقات + عرض صورة + مشاركة؛ نستبدل مصدر Supabase بـJSON ثابت | `feed.js` يستبدل بمنطق قراءة JSON (داخل `site-json.js` الجديد) |
| `lab.html` | «تجاربي»: شبكة ألعاب/مواقع/مقاطع من `feed-api` مع فتح اللعبة داخل الصفحة (`hojas-play.netlify.app`) | `lab.css`, `lab.js`, `motion.js`, `site.js`, `launch.js` | صفحة **«التجارب»**: تجارب مواقع ومشاريع قابلة للتجربة (روابط تجربة حقيقية من بيانات المشاريع + روابط Pages الفعلية) | إعادة توظيف + تعديل | الصفحة والمكوّنات جاهزة للفلترة والعرض؛ نستبدل المصدر | `lab.js` يحتاج مصدراً جديداً |
| `ideas.html` | «أسئلة المتابعين وأفكارهم»: نموذج إرسال + إعجابات + تعليقات + ترتيب + مسودة محلية (عبر `ideas-api`) | `ideas.js`, `style.css`, `glass.css`, `motion.js`, `site.js`, `launch.js` | صفحة **«اقتراحات الزوار»**: استقبال الاقتراحات بدون تسجيل دخول (انهيار مقترح: نموذج `mailto:` — انظر §8) | إعادة توظيف + تعديل | النموذج والتحقق وعداد الأحرف والـhoneypot كلها موجودة؛ المصدر والتخزين يتغيران | `ideas.js` يُستبدل بمنطق نموذج بسيط |
| `guide.html` | «الدليل» الشامل لهوجاس ستوديو (هبوط، متطلبات، تثبيت، أول مقطع، جولة استوديو، اختصارات، جوال، نشر، خصوصية، مشاكل، تحديث/إزالة) — 625KB مع 577KB CSS داخلي | `glass.css`, `guide.css`, `glass.js`, `site.js`, `launch.js`, CSS داخلي ضخم | **«الدليل»**: أدلة تثبيت التطبيقات واستخدامها (كل دليل من `content/guides/*.json` أو أقسام مبنية على بيانات المشاريع) | إعادة توظيف + تعديل جوهري | الصفحة والمكوّنات (`.doc`, `.toc`, `.steps`) قابلة للاستخدام، لكن المحتوى كله خاص بهوجاس | الـCSS الداخلي 577KB يجب عزله لملف أو استبدال محتوى الـbody؛ `site.js` يفهرس `.toc` |
| `brain.html` | هبوط منتج «العقل الجماعي» (MCP لدمج وكلاء AI) | `brain/brain.css`, `brain/land.js`, `learn/assets/supabase.min.js`, `glass.js`, `site.js` | **تعطيل مؤقت** (يبقى كصفحة منتج قديمة غير مربوطة) أو إعادة توظيفه لاحقاً ضمن «المشاريع» كمشروع قديم | تعطيل مؤقت | منتج سابق غير تابع للموقع الشخصي؛ لا بيانات مشروع كافية | إزالة رابطه من التنقل فقط |
| `montag.html` | هبوط Montag: استبيان 4 خطوات + قائمة انتظار (Supabase) + أسئلة شائعة | `montag/assets/*`, `config.js`, `montaq.js`, `montaq.css` | **تعطيل مؤقت** كمشروع منفصل بهوية دافئة مختلفة، أو إدراجه كمشروع في `data/projects.json` برابط | تعطيل مؤقت | هويته البصرية مغايرة لهوية الموقع (لا تستخدم الزجاج/الأحمر)؛ لا يجب مزجها بالموقع الرئيسي | لا رابط في التنقل |
| `favicon.ico` | أيقونة الموقع (32x32) | تستخدمه كل الصفحات عبر `<link rel="icon">` | يبقى أيقونة الموقع الرسمي | إبقاء | أصل موجود ولا يحتاج تغيير | لا شيء |

### 5.2 `_external/` (خطوط Google منسوخة محلياً)

| المسار | الوظيفة الحالية | الارتباطات | الوظيفة الجديدة | الإجراء | سبب الاقتراح | التأثير |
|---|---|---|---|---|---|---|
| `_external/fonts.googleapis.com/css2__q5820b0d1.css` | تعريفات `@font-face` لخط IBM Plex Mono (أوزان 400/500/…) من ملفات محلية | ملفات woff2 المجاورة في `../fonts.gstatic.com/...` | تعريف الخط البرمجي `--mono` للموقع الشخصي (شعار/أكواد/تواريخ) | إبقاء | خط معتمد في نظام التصميم؛ لا يجوز إضافة خطوط | يلزمه `.nojekyll` لأنه داخل مجلد يبدأ بـ`_` |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F63fjptAgt5VM-kVkqdyU8n1i8q1w.woff2` | شكل حرفي (subset) من IBM Plex Mono | CSS أعلاه | نفس الدور | إبقاء | أصل خطّي ضروري | لا شيء |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F63fjptAgt5VM-kVkqdyU8n1iAq129k.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F63fjptAgt5VM-kVkqdyU8n1iEq129k.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F63fjptAgt5VM-kVkqdyU8n1iIq129k.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F63fjptAgt5VM-kVkqdyU8n1isq129k.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F63fjptAgt5VM-kVkqdyU8n1pUL8lJdhg.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F6qfjptAgt5VM-kVkqdyU8n3twJwl1FgtIU.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F6qfjptAgt5VM-kVkqdyU8n3twJwl5FgtIU.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F6qfjptAgt5VM-kVkqdyU8n3twJwl9FgtIU.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F6qfjptAgt5VM-kVkqdyU8n3twJwlBFgg.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F6qfjptAgt5VM-kVkqdyU8n3twJwlRFgtIU.woff2` | subset | « | « | إبقاء | « | « |
| `_external/fonts.gstatic.com/s/ibmplexmono/v23/-F6qfjptAgt5VM-kVkqdyU8n3twJwupkp-8tFQ.woff2` | subset | « | « | إبقاء | « | « |

### 5.3 `assets/` — التنسيقات

| المسار | الوظيفة الحالية | الارتباطات | الوظيفة الجديدة | الإجراء | سبب الاقتراح | التأثير |
|---|---|---|---|---|---|---|
| `assets/style.css` | نظام الموقع الأساسي: متغيرات، هيدر، أزرار، بطاقات، هيرو، تايم لاين، ميزات، أسئلة، تحديث، بطاقات أسئلة/منشورات، لايت بوكس، توست، نوافذ | يُحمّل في كل صفحة أولاً؛ `glass.css` يتجاوزه جزئياً | **يبقى كما هو** — مرجع الهوية والمكوّنات (بطاقات، أزرار، نوافذ، تنبيه/تحديث) | إبقاء | هوية التصميم لا تُمس | أي تعديل هنا يغيّر كل الصفحات |
| `assets/glass.css` | طبقة «الزجاج» الفعلية: متغيرات الثيمين، الهيدر العائم، الأزرار العاجية، الألواح، النوافذ، تجاوب | يُحمّل بعد style.css في كل الصفحات | **يبقى كما هو** | إبقاء | هوية الموقع الحقيقية؛ لا نضيف ألواناً | — |
| `assets/guide.css` | أنماط إضافية لصفحة الدليل (`.doc`, `.toc`, `.legend`, `.note`, `.warn`, `.code`, `.grid`) | `guide.html` | إعادة استخدامها لصفحات **الدليل** و**الدروس** و**صفحات تفاصيل المشاريع** (نص طويل + فهرس + ملاحظات) | إبقاء | مكوّنات جاهزة لنصوص طويلة وفهرس | لا شيء |
| `assets/lab.css` | أنماط شبكة التجارب والبطاقات والفلترة ومشغّل اللعب | `lab.html`, `index.html` (شريط التجارب) | إعادة توظيفها لصفحة **المشاريع** (شبكة + شرائح فلترة `.lab-chips`/`.filter-btn`) و**التجارب** | إبقاء | نفس الشكل (شبكة بطاقات + فلترة) | — |

### 5.4 `assets/` — السكربتات

| المسار | الوظيفة الحالية | الارتباطات | الوظيفة الجديدة | الإجراء | سبب الاقتراح | التأثير |
|---|---|---|---|---|---|---|
| `assets/site.js` | ثيم فاتح/داكن مع حفظ، تنقّل الجوال، زر للأعلى، فهرس الدليل النشط، فتح أقسام الميزات، **نافذة «تحديث جديد»** (مرة لكل نسخة عبر `localStorage["hs-seen-ver"]`)، زر النسخ، إحصاءات زيارة، خانة الآراء لـSupabase | كل الصفحات تقريباً؛ `motion.js` (`window.hsMotion`) | إعادة توظيف: يبقى للثيم/القائمة/للأعلى/النسخ، وتُزال أجزاء هوجاس (نافذة التحديث الثابتة، الآراء→Supabase، `site-track`). يُستفاد من نمط «عدم التكرار بعد الإغلاق» في **نظام التنبيهات** | تعديل | أجزاء كثيرة عامة ومفيدة، وأجزاء مربوطة بهوجاس/Supabase يجب ألا ترسل بيانات لجهة قديمة | الرئيسية والصفحات كلها؛ نافذة التحديث الحالية تستبدل بنظام `data/alerts.json` |
| `assets/motion.js` | نظام الحركة: ظهور تدريجي (`reveal`)، أزرار مغناطيسية، خط تحت رابط التنقل، حبة الترتيب، تايم لاين حي في الهيرو، عدّادات، دخول النصوص | `index.html` (هيرو/تايم لاين)، `ideas.js` (حبة الترتيب)، `site.js` | **إبقاء** للحركات العامة (ظهور الأقسام، أزرار، قائمة، ترتيب). التايم لاين الحي يبقى غير مستخدم افتراضياً | إبقاء (مع تعديل بسيط اختياري لاكتشاف العناصر الجديدة) | الحركة جزء من الهوية ولا يجب اختراع حركة جديدة | الرئيسية/المشاريع |
| `assets/glass.js` | WebGL: حقل ضوء الشعار خلف الصفحة + ألواح زجاجية (`window.GLASS.slabs`) | يقرأ `data-theme`, `prefers-reduced-motion`, `.tl`/الألواح | **إبقاء** كخلفية/هوية بصرية على كل الصفحات (بدون تغيير) | إبقاء | الهوية البصرية | — |
| `assets/launch.js` | جلب إعلان من لوحة الأدمن القديمة (`ac_main_popup` على Supabase) وعرضه كنافذة/شريط، مع تذكّر أُظهر | `glass.js`, `localStorage["hojas-launch"]` | **تعطيل مؤقت** (يبقى الملف، يُزال `<script>` من الصفحات) واستبدال وظيفته بـ`assets/alerts.js` الذي يقرأ `data/alerts.json` | تعطيل مؤقت | يعتمد على خدمة خارجية قديمة ولوحة أدمن غير موجودة، ومنطق «مرة واحدة» مطلوب في التنبيهات الجديدة | إزالة طلب الشبكة القديم من كل الصفحات |
| `assets/ideas.js` | صفحة الأفكار: إرسال/جلب/إعجاب/تعليق/ترتيب عبر `ideas-api` مع مسودة محلية | `ideas.html` | **تعطيل مؤقت** (الملف يبقى) واستبداله بمنطق نموذج الاقتراحات الجديد (`mailto:` أو `suggestions.json`) | تعطيل مؤقت | يعتمد كلياً على API قديم قد لا يستمر؛ لا تسجيل دخول مطلوب لكن يحتاج خادماً | صفحة الاقتراحات |
| `assets/feed.js` | جلب منشورات من `feed-api` + إعجاب/رد + معرض صور + لايت بوكس | `ai.html` | **تعطيل مؤقت** واستبدال منطق «منشوراتي» بقراءة JSON مستقل (`content/posts/*.json`) | تعطيل مؤقت | مصدر خارجي قديم؛ المطلوب منشورات من JSON مستقلة | صفحة المنشورات |
| `assets/lab.js` | تجارب: جلب من `feed-api`، عرض شبكة/صفحة تجربة، تشغيل اللعبة من `hojas-play.netlify.app`، مسارات `/lab/<slug>` | `lab.html`, `index.html#lab-strip` | **تعطيل مؤقت** واستبدال صفحة التجارب ببيانات `data/projects.json` (حقل `demo`) وروابط تجربة مباشرة | تعطيل مؤقت | يعتمد على API ومسارات قديمة، ومساره `/lab/` ينكسر على Pages الفرعي | صفحة التجارب وشريط الرئيسية |

### 5.5 `assets/` — الأصول، الخطوط، ومجلد `brain/`

| المسار | الوظيفة الحالية | الارتباطات | الوظيفة الجديدة | الإجراء | سبب الاقتراح | التأثير |
|---|---|---|---|---|---|---|
| `assets/fonts/hojas.css` | تعريفات @font-face لخطوط Hojas (Sans/Serif Display/Serif Text) | 6 ملفات woff2 في نفس المجلد | يبقى خط الموقع الرسمي | إبقاء | هوية الخطوط | — |
| `assets/fonts/HojasSans-Regular.woff2` | وزن 400 | hojas.css | « | إبقاء | « | — |
| `assets/fonts/HojasSans-Medium.woff2` | وزن 500 | « | « | إبقاء | « | — |
| `assets/fonts/HojasSans-Bold.woff2` | وزن 600–700 | « | « | إبقاء | « | — |
| `assets/fonts/HojasSerifDisplay-Medium.woff2` | عناوين كبيرة 500 | « | « | إبقاء | « | — |
| `assets/fonts/HojasSerifDisplay-Bold.woff2` | عناوين كبيرة 600–700 | « | « | إبقاء | « | — |
| `assets/fonts/HojasSerifText-Regular.woff2` | نص سيريف 400 | « | « | إبقاء | « | — |
| `assets/favicon.svg` | أيقونة SVG بشعار HJS | كل الصفحات | يبقى | إبقاء | أصل هوية | — |
| `assets/apple-touch-icon.png` | أيقونة iOS | كل الصفحات | يبقى | إبقاء | « | — |
| `assets/og.png` | صورة مشاركة 1200x630 (شعار هوجاس) | meta og:image | يستخدم مؤقتاً، ويُذكر أن نصّه «هوجاس ستوديو» يحتاج نسخة بتسمية الموقع الشخصي (توليد من نفس الأصل لا يخترع هوية) | تعديل لاحقاً/إبقاء | لا يمكن إنشاء صورة نصية بهوية جديدة دون موافقة | المشاركة الاجتماعية |
| `assets/img/board.jpg` | لقطة من منتج هوجاس (1600x800) | `index.html#new`, نافذة التحديث في site.js | إعادة توظيفها كلقطة شاشة لمشروع هوجاس إن أُدرج كمشروع (المستودع `rakaga66/hojas-studio` ليس من حسابك؛ قرار لك) | إبقاء/تعطيل | لا نخترع صوراً؛ تبقى إن استُخدمت بياناتها | — |
| `assets/img/studio.jpg` | لقطة استوديو هوجاس (1600x960) | `index.html#new` | كما أعلاه | إبقاء/تعطيل | « | — |
| `assets/brain/brain.css` | أنماط منتج العقل الجماعي (`.b-*`) | `brain.html`, `brain/app.html` | تعطيل مؤقت | تعطيل مؤقت | صفحة منتج سابقة | — |
| `assets/brain/land.js` | منطق هبوط العقل الجماعي (خطط/أسعار/إعداد) | `brain.html` | تعطيل مؤقت | تعطيل مؤقت | « | — |
| `assets/brain/app.js` | لوحة العقل الجماعي (تسجيل/غرف/أعضاء عبر Supabase) | `brain/app.html`, `supabase.min.js` | تعطيل مؤقت | تعطيل مؤقت | يحتاج دخول/خادم، والمطلوب حالياً بدون حساب | — |

### 5.6 `brain/` و `downloads/` و `learn/` و `montag/`

| المسار | الوظيفة الحالية | الارتباطات | الوظيفة الجديدة | الإجراء | سبب الاقتراح | التأثير |
|---|---|---|---|---|---|---|
| `brain/app.html` | لوحة العقل الجماعي | `glass.js`, `site.js`, `supabase.min.js`, `brain/app.js` | تعطيل مؤقت | تعطيل مؤقت | « | — |
| `downloads/hojas-studio-guide.pdf` | دليل PDF لهوجاس ستوديو 576KB | رابط في الفوتر (وبعض الصفحات) | يبقى كملف تحميل ضمن **التحميلات** إن أدرجته في `data/downloads.json`، أو يبقى غير مرتبط | إبقاء + تعطيل الارتباط | لا يُحذف؛ يمكن عرضه كتحميل | صفحة التحميلات |
| `learn/files.html` | هيكل صفحة «الملفات»؛ `render.js` يرسم محتواها من `learn-catalog` | `learn.css`, `render.js`, `superscript`? لا | إعادة توظيفها كصفحة **«التحميلات»** (قائمة ملفات متاحة من `data/downloads.json`: APK، كود مصدري، PDF، ZIP) | إعادة توظيف + تعديل | المكوّنات نفسها: `.file-row`, `.file-list`, `.filter-btn`, `.folder-head` | استبدال `render.js` |
| `learn/assets/learn.css` | أنماط قائمة الملفات/البطاقات/شريط التقدم | `learn/files.html` | إبقاء واستخدام أنماط الملفات/البطاقات في صفحتي التحميلات والدروس | إبقاء | مكوّنات جاهزة | — |
| `learn/assets/render.js` | يرسم صفحات `/learn` من `learn-catalog` + يضيف auth | `learn/files.html` (يستدعيها؟ يُحمّل كسكربت) | تعطيل مؤقت، والاستفادة من دوال `esc`/`SAFE_URL` كنمط عند كتابة `assets/content.js` | تعطيل مؤقت | يعتمد على `learn-catalog` و`BASE='/learn'` | — |
| `learn/assets/supabase.min.js` | مكتبة Supabase JS (111KB) | `brain.html`, `brain/app.html`, `render.js` | تعطيل مؤقت (تبقى في المستودع) | تعطيل مؤقت | لا حاجة لها في موقع بدون تسجيل دخول | — |
| `montag/privacy.html` | سياسة خصوصية Montag | `montag/assets/montaq.css`, `site-track` | **الأساس** لصفحة **سياسة الخصوصية** الجديدة لنموذج الموقع الشخصي (مع الإبقاء على الملف كما هو) | إعادة توظيف/مرجع + إنشاء `privacy.html` مستقلة | الملف موجود، لكن نصه خاص بـMontag; نستخدمه كهيكل ونص سياسة الخصوصية الجديدة يعكسه | لا |
| `montag/assets/config.js` | تعريف `window.MONTAQ_API` (Supabase URL عام) | `montag.html` | تعطيل مؤقت | تعطيل مؤقت | خاص بـMontag | — |
| `montag/assets/montaq.js` | منطق استبيان Montag والتسجيل + تتبع | `montag.html` | تعطيل مؤقت | تعطيل مؤقت | « | — |
| `montag/assets/montaq.css` | هوية Montag الدافئة | `montag.html`, `montag/privacy.html` | تعطيل مؤقت | تعطيل مؤقت | هوية بصرية مختلفة لا تخلط بهوية الموقع | — |
| `montag/assets/brand/montag-wordmark.png` | شعار Montag | `montag.html`, `montag/privacy.html` | تعطيل مؤقت مع بقائه | تعطيل مؤقت | « | — |
| `montag/assets/favicon-32.png` | أيقونة Montag 32 | `montag.html` | تعطيل مؤقت | تعطيل مؤقت | « | — |
| `montag/assets/favicon-64.png` | أيقونة Montag 64 | `montag.html` | تعطيل مؤقت | تعطيل مؤقت | « | — |
| `montag/assets/apple-touch-icon.png` | أيقونة Montag | `montag.html` | تعطيل مؤقت | تعطيل مؤقت | « | — |
| `montag/media/og.jpg` | صورة مشاركة Montag | `montag.html` | تعطيل مؤقت | تعطيل مؤقت | « | — |

---

## 6. الملفات التي تبقى كما هي (بدون تغيير)

- **كل الخطوط**: `assets/fonts/hojas.css` + 6 ملفات `.woff2`، `_external/fonts.googleapis.com/css2__q5820b0d1.css` + 12 `.woff2`.
- **هوية التصميم**: `assets/style.css`، `assets/glass.css`، `assets/glass.js`، `assets/motion.js`، `assets/guide.css`، `assets/lab.css`، `learn/assets/learn.css`.
- **الأصول**: `favicon.ico`، `assets/favicon.svg`، `assets/apple-touch-icon.png`، `assets/og.png`، `assets/img/board.jpg`، `assets/img/studio.jpg`، `downloads/hojas-studio-guide.pdf`.
- **ملفات المشاريع القديمة** التي ستُعطَّل دون حذف: `ai.html`? لا — تُعاد توظيفها؛ والمُعطَّل فقط: `brain.html`, `brain/app.html`, `assets/brain/*`, `learn/assets/supabase.min.js`, `learn/assets/render.js`, `assets/feed.js`, `assets/ideas.js`, `assets/lab.js`, `assets/launch.js`, `montag.html`, `montag/*`.

---

## 7. الملفات التي تحتاج إعادة توظيف (المحتوى يتغير والملف يبقى)

| الملف | من | إلى |
|---|---|---|
| `index.html` | هبوط هوجاس | الصفحة الرئيسية الشخصية (تعريف، نبذة، آخر المشاريع، آخر المنشورات والتحديثات) |
| `updates.html` | نسخة من الرئيسية | صفحة «التحديثات» |
| `ai.html` | تغريدات الـAI | صفحة «منشوراتي» من JSON |
| `lab.html` | تجارب من Supabase | صفحة «التجارب» من `data/projects.json` |
| `ideas.html` | أسئلة المتابعين | صفحة «اقتراحات الزوار» |
| `guide.html` | دليل أداة هوجاس | صفحة «الدليل» (أدلة التطبيقات) |
| `learn/files.html` | ملفات من السحابة | صفحة «التحميلات» من `data/downloads.json` |
| `montag/privacy.html` | مرجع هيكل سياسة خصوصية | تبقى كما هي؛ وتُنشأ `privacy.html` جديدة بنفس أسلوبها |
| `README.md` | سطر واحد | توثيق كامل |

---

## 8. الملفات التي تحتاج تعديلاً

| الملف | التعديل المطلوب | السبب |
|---|---|---|
| `assets/site.js` | إزالة `site-track` وخانة الآراء (Supabase) ونافذة التحديث الثابتة لنص هوجاس؛ الإبقاء على الثيم، القائمة، زر الأعلى، الفهرس، النسخ، فتح الأقسام | لا إرسال بيانات لخدمة قديمة، ولا محتوى هوجاس |
| جميع ملفات HTML المعاد استخدامها | توحيد الهيدر/الفوتر: تسمية الموقع الشخصي، روابط الأقسام الجديدة (14 صفحة)، الشعار (يبقى الشعار الحالي)، إزالة روابط هوجاس الخارجية أو نقلها لصفحة المشاريع | التنقل والتسمية |
| `guide.html` | استخراج/إزالة الـCSS الداخلي 577KB وتطبيق نفس الهوية (`assets/guide.css` + `glass.css`)، وتغيير المحتوى | الملف الحالي يحمل نص هوجاس وCSS ضخماً مضمّناً؛ نُبقيه في المستودع ونعيد توظيف الصفحة |
| الصفحات | تصحيح المسارات المطلقة (`/assets/...`, `/downloads/...`, `/#new`) إلى نسبية (`assets/...`) | GitHub Pages على مسار فرعي أو نطاق مخصص |

---

## 9. الملفات الجديدة المقترح إضافتها

### 9.1 بنية البيانات (بدون خادم)
| الملف | الغرض |
|---|---|
| `data/projects.json` | فهرس المشاريع المولَّد من GitHub (لا يُحرَّر يدوياً؛ يُحدَّث يومياً) |
| `data/projects.manual.json` | (اختياري) تصحيحات يدوية فوق التوليد: نوع المشروع (تطبيق/موقع)، رابط APK، رابط تجربة، وصف مختصر، صورة غلاف — حتى لا نفقد التخصيص عند التحديث اليومي |
| `data/alerts.json` | التنبيهات: `{id, title, text, url, expires, active}` |
| `data/downloads.json` | التحميلات: APK / ZIP / PDF / كود مصدري مع حجمه ومصدره ومشروعه |
| `data/guides.json` | فهرس أدلة التثبيت/الاستخدام (العنوان، المشروع، الملف/الرابط، الترتيب) |
| `content/posts/*.json` | منشورات مستقلة (كل منشور ملف JSON: id, title, date, tags, body/paragraphs, media) |
| `content/lessons/*.json` | دروس مستقلة (id, title, level, project, sections, date) |
| `content/coming-soon.json` | مشاريع وميزات قادمة (بدون اختلاق؛ يُملأ فقط بما تقدمه أنت) |
| `projects/<slug>/ABOUT.md` | تفاصيل كل مشروع (إن وُجدت)؛ وإلا يُقرأ `README.md` من GitHub |
| `projects/<slug>/screenshots/*` | لقطات اختيارية لكل مشروع |

### 9.2 الصفحات الجديدة
| الملف | الصفحة المطلوبة |
|---|---|
| `projects.html` | المشاريع: عرض الكل + فلترة (تطبيق/موقع) + بحث |
| `project.html` | صفحة تفاصيل مشروع واحدة ديناميكية: `project.html?slug=...` (أو `p/<slug>.html` مولّدة) — الاسم، الوصف، المعلومات، الصور/اللقطات، الإصدارات، APK، الكود المصدري، زر التجربة، إخفاء الفجوات |
| `posts.html` | (أو إعادة استخدام `ai.html`) «منشوراتي» |
| `suggestions.html` | (إعادة استخدام `ideas.html`) «اقتراحات الزوار» |
| `experiments.html` | (إعادة استخدام `lab.html`) «التجارب» |
| `guides.html` | (أو `guide.html`) «الدليل» |
| `request.html` | «اطلب مشروعك»: نموذج يفتح رسالة بريد إلكتروني جاهزة (`mailto:` مع subject/body منسّقين) |
| `downloads.html` | (إعادة استخدام `learn/files.html`) «التحميلات» |
| `lessons.html` + `lesson.html` | الدروس: قائمة + صفحة درس (JSON مستقل) — أو قسم واحد داخل `lessons.html` |
| `updates.html` | (إعادة استخدام الملف الحالي) «التحديثات» |
| `coming-soon.html` | «قريباً» من `content/coming-soon.json` |
| `privacy.html` | سياسة الخصوصية مستقلة (جديدة، تعكس البيانات الجديدة: نموذج البريد والتنبيهات المحلية) |
| `404.html` | صفحة عدم وجود (اختياري، بنفس الهوية) |

### 9.3 السكربتات الجديدة
| الملف | الوظيفة |
|---|---|
| `assets/data.js` | طبقة قراءة بيانات موحّدة: `fetchJson(path)`, `loadProjects()`, `loadPosts()`, `loadLessons()`, `loadAlerts()`, `loadDownloads()` مع معالجة أخطاء وإخفاء الأقسام الفارغة |
| `assets/projects.js` | `projects.html` + `project.html`: الفلترة، البحث، بناء صفحة المشروع، إخفاء الأقسام غير المتوفرة، جلب `ABOUT.md`/`README.md` وتحويلهما إلى HTML آمن (markdown بسيط) |
| `assets/alerts.js` | قراءة `data/alerts.json` + شرط التاريخ `expires` + عدم التكرار (`localStorage["site-alerts-seen"]` بمفاتيح `id`) + إعادة استخدام نمط نافذة/شريط `launch.js`/`.upd` |
| `assets/content.js` | عرض المنشورات والدروس من JSON (بديل `feed.js`/`ideas.js`/`render.js`) |
| `assets/request.js` | تحقق من نموذج «اطلب مشروعك» ثم فتح `mailto:` |
| `assets/markdown.js` (اختياري) | محوّل Markdown صغير آمن (بدون مكتبات خارجية) أو دمج داخل `projects.js` |

### 9.4 النشر والتشغيل
| الملف | الوظيفة |
|---|---|
| `.github/workflows/update-projects.yml` | يعمل يومياً (cron) + يدوياً (`workflow_dispatch`): `curl` إلى GitHub API بلا توكن سرّي في الواجهة (يستخدم `GITHUB_TOKEN` الافتراضي داخل الـAction فقط)، يعالج `topics`/`language`/`description`/`html_url`/`homepage`/`default_branch`/`pushed_at`/`releases`، يستثني `fork=true` والمستودع `design`، ثم يدمج `projects.manual.json` ويكتب `data/projects.json` ويعمل commit إن تغيّر |
| `.github/workflows/pages.yml` | نشر GitHub Pages عبر `actions/upload-pages-artifact` + `deploy-pages` (مع صلاحيات `pages: write`, `id-token: write`, `contents: read`) |
| `.nojekyll` | ضروري لأن `_external/` يبدأ بشرطة سفلية |
| `PROJECT_SCHEMA.md` / قسم في README | وصف حقول `projects.json`/`posts/*.json`/`lessons/*.json`/`guides.json`/`downloads.json`/`alerts.json` لإضافة محتوى مستقبلاً |

---

## 10. طريقة تنفيذ الصفحات المطلوبة (14 صفحة)

| # | الصفحة المطلوبة | المصدر/الملف | كيف تُبنى |
|---|---|---|---|
| 1 | الرئيسية | `index.html` | هيرو مبني على `.hero` الحالي (بدون تايم لاين حي؛ أو مع بطاقات مشتقة من نفس الزجاج)، نبذة `.section`، «آخر المشاريع» شبكة `.cards`/`lab.css` من `projects.json` (3 أحدث)، «آخر المنشورات والتحديثات» من `content/posts` + `projects.json` + `alerts.js` |
| 2 | المشاريع | `projects.html` (جديد) | شبكة بطاقات + `.lab-chips`/`filter-btn` للفلترة (الكل/تطبيقات/مواقع) + بحث نصي + عدّاد |
| 3 | صفحة مشروع | `project.html?slug=` (جديد) + `projects/<slug>/ABOUT.md` | `projects.js` يقرأ المشروع؛ يعرض الأقسام فقط إذا كانت البيانات موجودة: الوصف (ABOUT ثم README)، المعلومات، اللقطات، الإصدارات (releases أو من manual)، APK (إن يوجد رابط)، الكود المصدري (repo)، تجربة (homepage/demo) |
| 4 | التحديثات | `updates.html` (إعادة توظيف) | تجميع إصدارات كل المشاريع مرتبة بالتاريخ، كل بطاقة `.card` برابط إلى `project.html?slug=#releases` |
| 5 | منشوراتي | `ai.html` → «منشوراتي» | `content.js` يجلب `content/posts/index.json` وملفات المنشورات، يرسم بطاقات `.post` الموجودة |
| 6 | اقتراحات الزوار | `ideas.html` → «اقتراحات» | نموذج موجود (تحقق/عداد/honeypot)؛ الافتراضي: فتح `mailto:` للموقع (بريد تُحدده أنت)، أو بديل: `data/suggestions.json` للقراءة + تعليمات للإرسال عبر بريد/Issue. **قرار مطلوب** |
| 7 | التجارب | `lab.html` → «التجارب» | `projects.js` يستخرج المشاريع من نوع «موقع» مع `homepage`/`demo` ويعرضها كبطاقات تجربة (زر «جرّب» يفتح الرابط في تبويب جديد) |
| 8 | الدليل | `guide.html` → «الدليل» | `guides.json` + `content/guides/*.md` (أو أقسام HTML من JSON) داخل هيكل `.doc`/`.toc` الموجودين؛ أدلة التثبيت (APK) من `downloads.json` |
| 9 | اطلب مشروعك | `request.html` (جديد) | نموذج `.fb-form` الموجود (اسم، بريد، نوع المشروع، وصف) → `mailto:` مع `subject` و`body` مشفرين |
| 10 | التحميلات | `learn/files.html` → «التحميلات» | `data/downloads.json` + أنماط `.file-row` من `learn.css`؛ كل ملف يحمل وسم نوعه (APK/ZIP/PDF/كود) |
| 11 | الدروس | `lessons.html` (+ `lesson.html`) | `content/lessons/*.json` + أنماط `.lesson-*` في `learn.css` |
| 12 | قريباً | `coming-soon.html` (جديد) | `content/coming-soon.json` + بطاقات `.card`؛ إن كان فارغاً تظهر حالة فراغ دون محتوى ملفق |
| 13 | سياسة الخصوصية | `privacy.html` (جديد، مستوحى من `montag/privacy.html`) | نص مستقل يعكس: عدم وجود تسجيل دخول، نموذج البريد يفتح بريد الزائر فقط، التنبيهات تُخزَّن محلياً، لا أدوات تتبع |
| 14 | التنبيهات | `assets/alerts.js` + `data/alerts.json` | يقرأ JSON عند تحميل الصفحة، يتحقق من `expires`، يعرض نافذة/شريطاً بأسلوب `.upd`/`.lb` الحالي، ويخزّن `id` في `localStorage` كي لا يتكرر |

**نظام المشاريع بلا صفحات يدوية**: مصدر واحد `data/projects.json` (مُحدَّث آلياً من GitHub) + `data/projects.manual.json` (تخصيص) + `projects/<slug>/ABOUT.md`. صفحة `project.html` واحدة تتعامل مع كل المشاريع. إضافة مشروع جديد = Push إلى GitHub فقط، ثم يتولّى الـAction التحديث اليومي (أو تشغيل يدوي).

**مصدر الوصف**: `ABOUT.md` إن وُجد في `projects/<slug>/`، وإلا `README.md` من المستودع (عبر `raw.githubusercontent.com` بلا توكن).

**GitHub API والسرية**: الـAction فقط يستخدم `secrets.GITHUB_TOKEN` المدمج في Actions؛ لا يُكتب أي توكن في HTML/JS. الواجهة تقرأ `data/projects.json` المحلي فقط.

---

## 11. النشر على GitHub Pages

- **الفحص الحالي**: لا Pages مفعّلة، فرع واحد `main`، لا بناء، لا Actions.
- **الأنسب**: موقع ثابت يُنشر من `main` عبر Actions (`pages.yml`) أو مباشرة من إعدادات Pages (Source: GitHub Actions). التقنية الأصلية تُحفظ كما هي (HTML/CSS/JS بلا بناء).
- **ملفات مطلوبة**: `.nojekyll` (لأن `_external` يبدأ بـ`_`)، وتصحيح الروابط المطلقة إلى نسبية.
- **عنوان النشر**: إن أُبقي اسم المستودع `design` فالرابط `https://mhamad-code.github.io/design/`. لتشغيل المسارات المطلقة القديمة أو نطاق جذر (`mhamad-code.github.io`) يمكن: (أ) إبقاء المسارات نسبية (مفضّل)، أو (ب) إعادة تسمية المستودع/نطاق مخصص. **قرار مطلوب**.
- **الجداول الزمنية**: `update-projects.yml` له صلاحية كتابة (`permissions: contents: write`) لرفع `data/projects.json`.

---

## 12. قابلية التطوير مستقبلاً (بدون تنفيذ الآن)

- طبقة البيانات `assets/data.js` تفصل القراءة عن العرض: يمكن لاحقاً تبديل `fetchJson` إلى API مع بقاء الصفحات.
- `data/projects.json` و`content/*.json` قابلة للنقل لاحقاً إلى CMS (مثل Supabase أو GitHub Issues) دون تغيير الواجهات.
- نموذج «اطلب مشروعك» و«الاقتراحات» يمكن استبدال `mailto:` لاحقاً بنقطة API مع الحفاظ على نفس عناصر النموذج والتحقق.
- لا تسجيل دخول ولا لوحة تحكم الآن، ولا صلاحيات. أي إضافة لاحقة تكون إضافة صفحات/سكربتات فوق نفس الهوية دون إعادة بناء.

---

## 13. خطة التنفيذ المتدرجة (للمرحلة الثالثة بعد موافقتك)

| المرحلة | العمل | المبرر |
|---|---|---|
| 3.1 | إنشاء `data/` + `.github/workflows/update-projects.yml` + `.nojekyll` + توليد أول `data/projects.json` من حسابك | جوهر نظام المشاريع ويعمل خارج الواجهة |
| 3.2 | `assets/data.js` + `assets/alerts.js` + `data/alerts.json` + `privacy.html` | البنية التحتية للبيانات والتنبيهات وسياسة الخصوصية |
| 3.3 | تحويل الهيدر/الفوتر/التسمية وبناء `index.html` الشخصية | الهوية تبقى، والمحتوى يتغير |
| 3.4 | `projects.html` + `project.html` + `assets/projects.js` (+ صفحة مشروع نموذجية بـABOUT.md) | أهم وظيفة مطلوبة |
| 3.5 | `updates.html` + `ai.html` (منشورات) + `content/posts/*.json` الأولي | المحتوى والتحديثات |
| 3.6 | `lab.html` (تجارب) + `learn/files.html` (تحميلات) + `data/downloads.json` | التجارب والتحميلات |
| 3.7 | `ideas.html` (اقتراحات) + `request.html` (اطلب مشروعك) | النماذج بلا تسجيل دخول |
| 3.8 | `guide.html` (دليل) + `lessons.html` + `coming-soon.html` + `404.html` | بقية الصفحات |
| 3.9 | تحديث `README.md` + توثيق مخططات البيانات | التوثيق |
| 4 | اختبار: الروابط، الأزرار، التنقل، صفحات المشاريع، التحميل، الفلترة/البحث، JSON/Markdown، إخفاء الأقسام الفارغة (بمشروع بلا APK/صور/إصدارات)، التنبيهات (ظهور/انتهاء/عدم تكرار)، Pages، أخطاء الكونسول، عرض 360px والشاشات الأكبر | حسب طلبك |

---

## 14. قرارات مطلوبة منك قبل التنفيذ

1. **اسم الموقع الرسمي ونص التعريف والنبذة** (لم تُحدَّد في الطلب، ولا نخترعها). وما الظاهر في `README` من اسم «محمد حمرة» في بعض مستودعاتك — أكّد الاسم المستخدم.
2. **بريد «اطلب مشروعك» و«اقتراحات الزوار»** (البريد الحالي الظاهر في المستودع `SND.Zah.26@gmail.com` خاص بـMontag — هل نستخدمه أم بريداً آخر؟).
3. **اقتراحات الزوار**: (أ) `mailto:` فقط، أم (ب) `mailto:` + عرض قائمة ثابتة من `data/suggestions.json`، أم (ج) إبقاء Supabase الحالي (يحتاج مشروع Supabase فعّالاً)؟ المقترح: (أ) لأنه يعمل بلا خادم ولا تسجيل دخول.
4. **مشاريع «العقل الجماعي» و«Montag» و«هوجاس ستوديو»**: هل تبقى معطّلة مؤقتاً فقط أم تُدرج كمشاريع (هوجاس مستودعه `rakaga66` ليس من حسابك — هل يُضاف يدوياً في `projects.manual.json`؟).
5. **نوع التصنيف**: نعتمد حقل `app`/`web` في `projects.manual.json` (لأن GitHub لا يوفّره)، مع استنتاج أولي من `language`/`homepage`/`topics`. هل توافق؟
6. **نطاق النشر**: نطاق مخصص، أم `mhamad-code.github.io` (إعادة تسمية المستودع إلى `mhamad-code.github.io`)، أم يبقى `mhamad-code.github.io/design/` مع مسارات نسبية؟
7. **صورة `assets/og.png`**: أصلها نص «هوجاس ستوديو»؛ نتركها أم نولّد منها نسخة بتسمية الموقع الشخصي (بنفس الألوان والخطوط)؟
8. **`updates.html` المكرر**: نعيد توظيفه لصفحة التحديثات كما هو مقترح — موافق؟

---

## 15. سجل التنفيذ الفعلي والاختلافات عن الخطة

> أُضيف هذا القسم بعد التنفيذ. الخطة أعلاه بقيت كما هي، وهنا ما اختلف أو اتضح في الواقع.

| البند | الخطة | الواقع/التنفيذ | السبب |
|---|---|---|---|
| نشر GitHub Pages | إضافة `.github/workflows/pages.yml` | لم يُضف workflow نشر، وبقيت إعدادات Pages دون تغيير | الطلب: عدم تغيير إعدادات النشر قبل المراجعة، والهدف `https://mhamad-code.github.io/` يتعارض مع وجود مستودع `mhamad-code.github.io` منفصل. خطوات النشر موثقة في README |
| أنماط الصفحات الجديدة | إعادة استخدام CSS الموجود فقط | أُضيف `assets/site.css` بمتغيرات `glass.css`/`style.css` فقط (بدون ألوان أو خطوط أو ظلال جديدة) | بطاقات المشاريع/التفاصيل/النماذج/محتوى Markdown تحتاج تخطيطاً غير موجود في الملفات الأصلية |
| محوّل Markdown | `assets/markdown.js` اختياري | أُضيف `assets/markdown.js` (آمن، بدون مكتبات) | وصف المشاريع من `ABOUT.md`/`README.md` وملاحظات الإصدارات والمنشورات |
| ملف `data/downloads.json` في الخطة | APK / ZIP / PDF | PDF الدليل موجود؛ ZIP القديم `hojas-studio.zip` محذوف من المستودع قبل التحويل (آخر commit `43df59b`)، والـAPK يُجمع تلقائياً من إصدارات GitHub في `projects.json` | عدم اختراع ملفات؛ صفحة التحميلات تعرض الموجود فعلاً |
| محتوى الدروس | `content/lessons/*.json` جديد | استُخرج من دليل هوجاس ستوديو الأصلي في `guide.html` إلى 8 دروس JSON؛ DRSVG diagrams (2) حُذفت لأنها مربوطة بـCSS الداخلي المحذوف، والنصوص والجداول والملاحظات بقيت | الحفاظ على محتوى حقيقي بدون اختلاق |
| صفحة الدليل | `guide.html` بنفس الهيكل القديم | `guide.html` صار صفحة أدلة ومصادر (بطاقات) تقود للدليل PDF والدروس والتحميلات والتجارب؛ وأُزيل CSS الداخلي (577KB) من الصفحة | CSS الداخلي كان يحتوي خطوطاً مضمّنة base64 وتنسيق خاص بالدليل القديم |
| صفحة «قريباً» | `content/coming-soon.json` | عنصر واحد فقط: Montag (مصدره صفحة Montag الأصلية: تنطلق قريب، بلا تاريخ محدد) | عدم اختلاق محتوى |
| المنشورات الأولية | `content/posts/*.json` | 3 منشورات منقولة من محتوى الموقع السابق (هوجاس ستوديو 4.70، Montag، العقل الجماعي) بتاريخ نشر 2026-12-26 | صفحات غير فارغة بمحتوى حقيقي |
| المشاريع القديمة | إدراج هوجاس ستوديو وMontag والعقل الجماعي | أُدرجت في `data/projects.manual.json` (ليست من حساب GitHub) مع `projects/hojas-studio/ABOUT.md` | الطلب: عرض المشاريع السابقة ودعم المشاريع غير الموجودة على GitHub |
| صفحات المنتجات القديمة | تعطيل مؤقت | بقيت `brain.html`, `brain/app.html`, `montag.html`, `montag/privacy.html`، وأُضيف `noindex` وعُلّقت سكربتات الخدمات القديمة (Supabase/Montag) فيها | عدم الحذف + عدم إرسال أي طلب لخدمة قديمة |
| `assets/img/board.jpg` و`studio.jpg` | تُستخدم إن أُدرج هوجاس كمشروع | مستخدمة كصور مشروع هوجاس ستوديو | موجودة في المستودع وأصلية |
| صورة `assets/og.png` | تبقى كما هي | بقيت كما هي | طلب صريح: الاحتفاظ بها دون تعديل |
| زر «تحميل الأداة» القديم | — | أُزيل لأن `hojas-studio.zip` غير موجود؛ التثبيت/الدليل مربوط بصفحة المشروع والدليل PDF | لا روابط مكسورة |
| `404.html` | اختياري | أُضيف بمسارات من جذر النطاق (`/assets/...`) | مناسب للنشر على `https://mhamad-code.github.io/`؛ ملاحظة المسار الفرعي في README |
| التنبيهات | `data/alerts.json` | `{"alerts": []}` بلا أي تنبيه مخترع؛ جرى اختبار النظام ببيانات تجريبية مؤقتة ثم أُعيد الملف فارغاً | الطلب: عدم اختراع رسائل |
