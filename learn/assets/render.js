// صفحات /learn من السحابة: نفس اللي يطلّعه learn_build.py، بس من المحتوى المنشور في Supabase.
// أي تعديل على المحتوى يطلع هنا على طول بدون نشر. بعد ما ترسم الصفحة، نحمّل auth.js وlearn.js زي الصفحات الثابتة.
(() => {
  const API = 'https://vcndtxyawdqreumhtgqj.supabase.co/functions/v1/learn-catalog';
  const CLOUD_MEDIA = 'https://vcndtxyawdqreumhtgqj.supabase.co/storage/v1/object/public/learn-media/';
  const BASE = '/learn';
  const LEVELS = ['مبتدئ', 'متوسط', 'متقدم'];
  const KINDS = { youtube: 'يوتيوب', instagram: 'إنستقرام', video: 'فيديو', article: 'قراءة' };
  const SAFE_URL = /^(https?:\/\/|\/|#|mailto:)/i;
  const root = document.getElementById('learn-root');

  // ---------- أدوات (نفس learn_build.py) ----------
  const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
  const unesc = (t) => String(t).replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const q = (s) => encodeURIComponent(s);
  const pluralLessons = (n) => (n === 1 ? 'درس واحد' : n === 2 ? 'درسين' : n >= 3 && n <= 10 ? n + ' دروس' : n + ' درس');
  const plain = (src) => String(src || '').replace(/```[\s\S]*?```/g, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#*`>|]/g, ' ').replace(/\s+/g, ' ').trim();
  function humanDuration(sec) {
    sec = Math.floor(sec || 0);
    if (sec <= 0) return '';
    let m = Math.max(1, Math.round(sec / 60));
    if (m < 60) return m + ' د';
    const h = Math.floor(m / 60); m %= 60;
    return h + ' س' + (m ? ' و' + m + ' د' : '');
  }
  const lessonSeconds = (l) => {
    if (l.kind !== 'article' && l.duration) return Math.floor(l.duration);
    const words = plain(l.body).split(' ').filter(Boolean).length;
    return words ? Math.round(words / 150 * 60) : 0;
  };
  function clock(sec) {
    sec = Math.floor(sec || 0);
    if (sec <= 0) return '';
    const h = Math.floor(sec / 3600); const m = Math.floor((sec % 3600) / 60); const s = sec % 60;
    return h ? h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') : m + ':' + String(s).padStart(2, '0');
  }
  function humanSize(n) {
    n = Math.floor(n || 0);
    if (n >= 1024 ** 3) return (n / 1024 ** 3).toFixed(1) + ' قيقا';
    if (n >= 1024 ** 2) return (n / 1024 ** 2).toFixed(1) + ' ميقا';
    return Math.max(1, Math.round(n / 1024)) + ' كيلو';
  }
  // الملفات المرفوعة للسحابة أسماؤها 24 حرف، والقديمة 16 حرف ومكانها على الموقع
  let mediaBase = BASE + '/media';
  const media = (f) => (/^[0-9a-f]{24}\./.test(f) ? CLOUD_MEDIA : mediaBase + '/') + q(f);

  // ماركداون بسيط وآمن: كل شي ينهرب أول، وبعدها الوسوم المسموحة
  function inline(text) {
    text = String(text).replace(/\x00|\x01/g, '');
    const codes = []; const tags = [];
    const stash = (tag) => { tags.push(tag); return '\x01' + (tags.length - 1) + '\x01'; };
    const flat = (s) => s.replace(/\x00(\d+)\x00/g, (_, i) => esc(codes[+i]));
    let t = text.replace(/`([^`\n]+)`/g, (_, c) => { codes.push(c); return '\x00' + (codes.length - 1) + '\x00'; });
    t = esc(t).replace(/&#x27;/g, "'");
    const url = String.raw`\(((?:[^()\s]|\([^()\s]*\))+)\)`;
    t = t.replace(new RegExp(String.raw`!\[([^\]]*)\]` + url, 'g'), (_, a, u) => { const alt = flat(a); const src = flat(u); return SAFE_URL.test(unesc(src)) ? stash('<img src="' + src + '" alt="' + alt + '" loading="lazy">') : alt; });
    t = t.replace(new RegExp(String.raw`\[([^\]]+)\]` + url, 'g'), (_, label, u) => { const href = flat(u); if (!SAFE_URL.test(unesc(href))) return label; const ext = href.toLowerCase().startsWith('http') ? ' target="_blank" rel="noopener"' : ''; return stash('<a href="' + href + '"' + ext + '>') + label + stash('</a>'); });
    t = t.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/\x01(\d+)\x01/g, (_, i) => tags[+i]);
    return t.replace(/\x00(\d+)\x00/g, (_, i) => '<code dir="ltr">' + esc(codes[+i]) + '</code>');
  }
  function md(src) {
    const lines = String(src || '').replace(/\r\n/g, '\n').split('\n');
    const out = []; let i = 0;
    while (i < lines.length) {
      const ln = lines[i];
      if (!ln.trim()) { i++; continue; }
      if (ln.startsWith('```')) {
        i++; const buf = [];
        while (i < lines.length && !lines[i].startsWith('```')) buf.push(lines[i++]);
        i++;
        if (buf.length) out.push('<p>' + esc(buf.join(' ')) + '</p>');
        continue;
      }
      let m = ln.match(/^(#{2,3})\s+(.*)/);
      if (m) { const n = m[1].length; out.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>'); i++; continue; }
      if (ln.trimStart().startsWith('|') && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])) {
        const cells = (s) => s.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
        const head = cells(ln).map((c) => '<th>' + inline(c) + '</th>').join('');
        i += 2; const rows = [];
        while (i < lines.length && lines[i].trimStart().startsWith('|')) rows.push('<tr>' + cells(lines[i++]).map((c) => '<td>' + inline(c) + '</td>').join('') + '</tr>');
        out.push('<div class="table"><table><thead><tr>' + head + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>');
        continue;
      }
      if (/^\s*-\s+/.test(ln) || /^\s*\d+\.\s+/.test(ln)) {
        const ordered = /^\s*\d/.test(ln);
        const pat = ordered ? /^\s*\d+\.\s+(.*)/ : /^\s*-\s+(.*)/;
        const items = [];
        while (i < lines.length && (m = lines[i].match(pat))) { items.push('<li>' + inline(m[1]) + '</li>'); i++; }
        const tag = ordered ? 'ol' : 'ul';
        out.push('<' + tag + '>' + items.join('') + '</' + tag + '>');
        continue;
      }
      if (ln.startsWith('>')) {
        const buf = [];
        while (i < lines.length && lines[i].startsWith('>')) buf.push(lines[i++].slice(1).trim());
        out.push('<blockquote>' + inline(buf.join(' ')) + '</blockquote>');
        continue;
      }
      const buf = [];
      while (i < lines.length && lines[i].trim() && !/^(#{2,3}\s|```|>|\s*-\s|\s*\d+\.\s|\s*\|)/.test(lines[i])) buf.push(lines[i++]);
      if (!buf.length) buf.push(lines[i++]);
      out.push('<p>' + inline(buf.join(' ')) + '</p>');
    }
    return out.join('\n');
  }

  function grouped(c) {
    const by = new Map();
    (c.lessons || []).forEach((l) => { const k = l.section || null; if (!by.has(k)) by.set(k, []); by.get(k).push(l); });
    const out = by.has(null) ? [[null, by.get(null)]] : [];
    return out.concat((c.sections || []).filter((x) => by.has(x.id)).map((x) => [x, by.get(x.id)]));
  }

  // ---------- الصفحات ----------
  const curl = (c) => BASE + '/' + q(c.slug) + '/';
  const lurl = (c, l) => BASE + '/' + q(c.slug) + '/' + q(l.slug) + '/';
  const fileUrl = (f) => BASE + '/files/' + q(f.slug) + '/';
  const thumb = (l) => (l.kind === 'youtube' ? 'https://i.ytimg.com/vi/' + l.youtube + '/hqdefault.jpg' : l.poster ? media(l.poster) : '');

  function track(c, current) {
    const ls = c.lessons;
    if (!ls.length) return '';
    const known = ls.map(lessonSeconds).filter(Boolean);
    const fallback = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 60;
    const firsts = new Set(grouped(c).slice(1).map((g) => g[1][0].id));
    return '<nav class="track" aria-label="دروس السلسلة بالترتيب">' + ls.map((l, i) => {
      const w = Math.max(Math.floor(lessonSeconds(l) || fallback), 1);
      return '<a class="clip' + (firsts.has(l.id) ? ' clip-sec' : '') + '" style="flex-grow:' + w + '" href="' + lurl(c, l) + '" data-lesson="' + esc(l.id) + '"' + (current && l.id === current ? ' aria-current="true"' : '') + ' title="' + esc(l.title) + '"><span class="clip-n">' + (i + 1) + '</span></a>';
    }).join('') + '</nav>';
  }
  function card(c) {
    const ls = c.lessons;
    const dur = ls.reduce((a, l) => a + lessonSeconds(l), 0);
    const meta = [c.level, ls.length ? pluralLessons(ls.length) : '', humanDuration(dur)].filter(Boolean);
    const cover = ls.map(thumb).find(Boolean) || '';
    return '<li class="course-card" data-topic="' + esc(c.topic || '') + '" data-level="' + esc(c.level || '') + '">'
      + (cover ? '<span class="card-cover"><img src="' + esc(cover) + '" alt="" loading="lazy" width="480" height="270"></span>' : '')
      + '<h3><a href="' + curl(c) + '">' + esc(c.title) + '</a></h3><p>' + esc(c.summary || '') + '</p>'
      + '<div class="card-track" data-course="' + esc(c.id) + '" data-total="' + ls.length + '">' + track(c) + '</div>'
      + '<p class="meta">' + meta.map(esc).join(' · ') + '<span class="card-progress" data-course="' + esc(c.id) + '" data-lessons="' + esc(ls.map((l) => l.id).join(',')) + '"></span></p></li>';
  }
  function clipCard(c, l) {
    const t = thumb(l); const d = clock(l.duration);
    return '<li class="clip-card"><a href="' + lurl(c, l) + '"><span class="clip-thumb">' + (t ? '<img src="' + esc(t) + '" alt="" loading="lazy" width="480" height="270">' : '') + (d ? '<span class="clip-time" dir="ltr">' + d + '</span>' : '') + '</span><span class="clip-title">' + esc(l.title) + '</span></a></li>';
  }
  const VIEWABLE = { pdf: 'pdf', png: 'image', jpg: 'image', jpeg: 'image', webp: 'image', gif: 'image', mp4: 'video', webm: 'video', mov: 'video', mp3: 'audio', wav: 'audio', txt: 'text', md: 'text', csv: 'text', json: 'text', py: 'text', js: 'text' };
  const viewButton = (f, box) => { const k = VIEWABLE[fileType(f).toLowerCase()]; return k ? '<button class="btn btn-primary" type="button" data-view="' + esc(media(f.file)) + '" data-view-kind="' + k + '" aria-controls="' + (box || 'file-view') + '" aria-expanded="false">عرض</button>' : ''; };
  const fileInfo = (f) => [['النوع', fileType(f)], ['الحجم', humanSize(f.size)], ['التصنيف', f.category], ['آخر تحديث', f.updated]].filter((x) => x[1]);
  const infoList = (f) => '<dl class="file-info">' + fileInfo(f).map((x) => '<div><dt>' + x[0] + '</dt><dd dir="auto">' + esc(x[1]) + '</dd></div>').join('') + '</dl>';
  const fileType = (f) => ((f.name || f.file).match(/\.([^.]+)$/) || ['', ''])[1].toUpperCase();
  let LOCK = false; // الإعدادات تقول التنزيل يحتاج دخول
  const fileLink = (f, label) => {
    const cls = label === 'نزّل الملف' && !VIEWABLE[fileType(f).toLowerCase()] ? 'btn btn-primary' : 'btn btn-line';
    // مقفل: الزر يودّي لصفحة الدخول، وبعدها يرجع لصفحة الملف وينزل. learn.js يفتحه لو الزائر داخل
    if (LOCK) return '<a class="' + cls + '" href="' + BASE + '/login/?next=' + encodeURIComponent(fileUrl(f) + '?dl=1') + '" data-file="' + esc(f.id) + '" data-login-dl data-href="' + esc(media(f.file)) + '" data-name="' + esc(f.name || f.file) + '" data-label="' + label + '">' + (label === 'نزّل الملف' ? 'سجّل دخول لتنزيل الملف' : 'سجّل دخول للتنزيل') + '</a>';
    return '<a class="' + cls + '" href="' + esc(media(f.file)) + '" download="' + esc(f.name || f.file) + '" data-file="' + esc(f.id) + '">' + label + '</a>';
  };
  const fileVideo = (f) => (f.youtube ? { kind: 'youtube', youtube: f.youtube, title: f.title } : f.video ? { kind: 'video', video: f.video, poster: f.poster, title: f.title } : null);
  function fileRow(f) {
    const meta = [fileType(f), humanSize(f.size)].filter(Boolean).join(' · ');
    const v = fileVideo(f); const t = v ? thumb(v) : '';
    const id = String(f.id).replace(/[^\w-]/g, '');
    return '<li class="file-row">' + (t ? '<a class="file-thumb" href="' + fileUrl(f) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(t) + '" alt="" loading="lazy" width="320" height="180"></a>' : '')
      + '<div><h3><a href="' + fileUrl(f) + '">' + esc(f.title) + '</a></h3>' + (f.summary ? '<p>' + esc(f.summary) + '</p>' : '') + '<p class="meta">' + esc(meta) + '</p></div>'
      // تحت «نزّل» زر «إظهار» يفتح معلومات الملف كاملة بنفس الصف
      + '<div class="file-acts">' + fileLink(f, 'نزّل') + '<button class="btn btn-line btn-reveal" type="button" data-reveal aria-expanded="false" aria-controls="' + 'fd-' + id + '">إظهار</button></div>'
      + '<div class="file-more" id="' + 'fd-' + id + '" hidden>' + infoList(f)
      + '<div class="file-more-acts">' + viewButton(f, 'fv-' + id) + '<button class="btn btn-line" type="button" data-copy-url="' + fileUrl(f) + '">انسخ الرابط</button><a class="btn btn-line" href="' + fileUrl(f) + '">صفحة الملف</a></div>'
      + '<section class="file-view" id="' + 'fv-' + id + '" aria-label="عرض الملف" hidden></section></div></li>';
  }
  function fileGroups(files) {
    const names = [];
    files.forEach((f) => { if (!names.includes(f.category || '')) names.push(f.category || ''); });
    names.sort((a, b) => (a !== '') - (b !== ''));
    return names.map((n) => (n ? '<h3 class="folder-head">' + esc(n) + '</h3>' : '') + '<ul class="file-list">' + files.filter((f) => (f.category || '') === n).map(fileRow).join('') + '</ul>').join('');
  }
  function player(l) {
    if (l.kind === 'youtube') {
      const y = esc(l.youtube);
      return '<div class="player" data-youtube="' + y + '"><button class="yt-facade" type="button" aria-label="شغّل المقطع: ' + esc(l.title) + '"><img src="https://i.ytimg.com/vi/' + y + '/hqdefault.jpg" alt="" width="480" height="360"><span class="yt-play" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span></button></div><p class="player-note"><a class="btn btn-primary btn-sm" href="https://www.youtube.com/watch?v=' + y + '" target="_blank" rel="noopener">افتحه في يوتيوب</a></p>';
    }
    if (l.kind === 'instagram') {
      const r = esc(l.instagram);
      return '<div class="player player-reel"><iframe src="https://www.instagram.com/reel/' + r + '/embed/" title="' + esc(l.title) + '" loading="lazy" allowfullscreen></iframe></div><p class="player-note"><a class="btn btn-primary btn-sm" href="https://www.instagram.com/reel/' + r + '/" target="_blank" rel="noopener">افتحه في إنستقرام</a></p>';
    }
    if (l.kind === 'video') return '<div class="player"><video id="own-video" src="' + esc(media(l.video)) + '"' + (l.poster ? ' poster="' + esc(media(l.poster)) + '"' : '') + ' controls playsinline preload="metadata"></video></div>';
    return '';
  }
  const courseJson = (c) => ({ id: c.id, title: c.title, format: c.format || 'course', url: curl(c), lessons: c.lessons.map((l) => ({ id: l.id, title: l.title, url: lurl(c, l) })) });

  function catalogPage(cat, courses, files) {
    const s = cat.settings || {};
    const title = s.title || 'الشروحات'; const intro = s.intro || '';
    const list = courses.filter((c) => c.format !== 'clips');
    const clipCourses = courses.filter((c) => c.format === 'clips' && c.lessons.length);
    const topics = [...new Set(list.map((c) => c.topic).filter(Boolean))].sort();
    const levels = LEVELS.filter((lv) => list.some((c) => c.level === lv));
    const btn = (k, t) => '<button type="button" class="filter-btn" data-filter="' + k + '" data-value="' + esc(t) + '" aria-pressed="false">' + esc(t) + '</button>';
    const filters = list.length > 1 && topics.length + levels.length > 1 ? '<div class="filters" role="group" aria-label="تصفية المقاطع التعليمية">' + topics.map((t) => btn('topic', t)).join('') + levels.map((t) => btn('level', t)).join('') + '</div>' : '';
    const coursesHtml = list.length ? '<section class="learn-sec" id="courses" aria-labelledby="h-courses"><h2 id="h-courses">المقاطع التعليمية</h2>' + filters + '<ul class="course-grid" id="course-grid">' + list.map(card).join('') + '</ul><p class="empty" id="no-match" hidden>ما فيه سلسلة بهالتصفية.</p></section>' : '';
    const clipsHtml = clipCourses.length ? '<section class="learn-sec" id="clips" aria-labelledby="h-clips"><h2 id="h-clips">مقاطع</h2>' + clipCourses.map((c) => grouped(c).map(([sec, g]) => (sec ? '<h3 class="folder-head">' + esc(sec.title) + '</h3>' : '') + '<ul class="clip-grid">' + g.map((l) => clipCard(c, l)).join('') + '</ul>').join('')).join('') + '</section>' : '';
    const filesHtml = files.length ? '<section class="learn-sec" id="files" aria-labelledby="h-files"><h2 id="h-files"><a class="sec-link" href="' + BASE + '/files/">الملفات</a></h2>' + fileGroups(files) + '</section>' : '';
    const empty = list.length || clipCourses.length || files.length ? '' : '<p class="empty">ما فيه شروحات منشورة للحين.</p>';
    return { title: title + ': هوجاس ستوديو', desc: intro || title, attrs: { page: 'catalog' },
      html: '<section class="page-head"><div class="wrap"><h1>' + esc(title) + '</h1><p>' + esc(intro) + '</p></div></section><div class="wrap learn-body"><a class="continue" id="continue" hidden></a>' + empty + coursesHtml + clipsHtml + filesHtml + '</div>' };
  }
  function coursePage(c) {
    const ls = c.lessons;
    const dur = ls.reduce((a, l) => a + lessonSeconds(l), 0);
    const meta = [c.level, c.topic, ls.length ? pluralLessons(ls.length) : '', humanDuration(dur)].filter(Boolean);
    let i = 0;
    const blocks = grouped(c).map(([sec, group]) => {
      const rows = group.map((l) => {
        i++;
        const parts = [KINDS[l.kind] || '', l.kind !== 'article' ? clock(l.duration) : humanDuration(lessonSeconds(l))].filter(Boolean);
        const t = thumb(l);
        return '<li class="lesson-row" data-lesson="' + esc(l.id) + '"><span class="lesson-n" aria-hidden="true">' + i + '</span>'
          + (t ? '<a class="row-thumb" href="' + lurl(c, l) + '" tabindex="-1" aria-hidden="true"><img src="' + esc(t) + '" alt="" loading="lazy" width="320" height="180"></a>' : '')
          + '<div class="row-text"><a href="' + lurl(c, l) + '">' + esc(l.title) + '</a>' + (l.summary ? '<p>' + esc(l.summary) + '</p>' : '') + '</div><span class="meta">' + parts.map(esc).join(' · ') + '</span></li>';
      }).join('');
      const head = sec ? '<div class="sec-head"><h2>' + esc(sec.title) + '</h2><p class="meta">' + [pluralLessons(group.length), humanDuration(group.reduce((a, x) => a + lessonSeconds(x), 0))].filter(Boolean).join(' · ') + '</p></div>' : '';
      return '<section class="lesson-sec">' + head + '<ol class="lesson-list">' + rows + '</ol></section>';
    }).join('');
    const start = ls.length ? '<a class="btn btn-primary" id="course-start" href="' + lurl(c, ls[0]) + '">ابدأ السلسلة</a>' : '';
    const reel = (c.promo || {}).reel;
    const promo = reel && /^[\w-]{5,40}$/.test(reel) ? '<section class="promo" aria-labelledby="h-promo"><div><h2 id="h-promo">شف وش تتعلم</h2><p>' + esc(c.promo.note || 'مقطع قصير من السلسلة قبل ما تبدأ.') + '</p></div><div class="player player-reel"><iframe src="https://www.instagram.com/reel/' + esc(reel) + '/embed/" title="ريل السلسلة" loading="lazy" allowfullscreen></iframe></div></section>' : '';
    const about = c.about ? '<div class="prose course-about">' + md(c.about) + '</div>' : '';
    return { title: c.title + ': الشروحات', desc: c.summary || c.title, attrs: { page: 'course', course: c.id }, course: courseJson(c),
      html: '<section class="page-head course-head"><div class="wrap"><p class="crumbs"><a href="' + BASE + '/">الشروحات</a></p><h1>' + esc(c.title) + '</h1><p>' + esc(c.summary || '') + '</p><p class="meta">' + meta.map(esc).join(' · ') + '</p><div class="course-actions">' + start + '</div><div class="progress" id="course-progress" hidden><span class="progress-bar"><i></i></span><span class="progress-txt"></span></div>' + track(c) + '</div></section><div class="wrap learn-body">' + promo + about + blocks + (ls.length ? '' : '<p class="empty">ما فيه دروس منشورة في هذي السلسلة للحين.</p>') + '</div>' };
  }
  function lessonPage(c, l, idx) {
    const ls = c.lessons;
    const prev = idx > 0 ? ls[idx - 1] : null; const next = idx + 1 < ls.length ? ls[idx + 1] : null;
    const chapters = l.chapters && l.chapters.length && l.kind !== 'article' ? '<ol class="chapters" aria-label="أجزاء المقطع">' + l.chapters.map((ch) => '<li><button type="button" data-seek="' + Math.floor(ch.t) + '"><span dir="ltr">' + (clock(ch.t) || '0:00') + '</span> ' + esc(ch.title) + '</button></li>').join('') + '</ol>' : '';
    const files = l.attachments && l.attachments.length ? '<section class="attachments" aria-labelledby="h-files"><h2 id="h-files">ملفات الدرس</h2><ul>' + l.attachments.map((a) => '<li><a href="' + esc(media(a.file)) + '" download="' + esc(a.name) + '">' + esc(a.name) + '</a></li>').join('') + '</ul></section>' : '';
    const source = l.source && SAFE_URL.test(l.source.url || '') ? '<p class="source">المصدر: <a href="' + esc(l.source.url) + '" target="_blank" rel="noopener">' + esc(l.source.name || l.source.url) + '</a></p>' : '';
    let n = 0;
    const side = grouped(c).map(([sec, group]) => (sec ? '<h3 class="side-sec">' + esc(sec.title) + '</h3>' : '') + '<ol>' + group.map((x) => { n++; return '<li data-lesson="' + esc(x.id) + '"' + (x.id === l.id ? ' aria-current="true"' : '') + '><a href="' + lurl(c, x) + '"><span class="lesson-n" aria-hidden="true">' + n + '</span><span>' + esc(x.title) + '</span><span class="meta" dir="ltr">' + (x.kind !== 'article' ? clock(x.duration) : '') + '</span></a></li>'; }).join('') + '</ol>').join('');
    let pn = '';
    if (prev) pn += '<a class="pn" rel="prev" href="' + lurl(c, prev) + '"><span>السابق</span>' + esc(prev.title) + '</a>';
    if (next) pn += '<a class="pn pn-next" rel="next" href="' + lurl(c, next) + '"><span>التالي</span>' + esc(next.title) + '</a>';
    const clips = c.format === 'clips';
    const backUrl = clips ? BASE + '/#clips' : curl(c);
    const aside = clips ? '' : '<aside class="lesson-side" aria-label="دروس السلسلة"><h2><a href="' + curl(c) + '">' + esc(c.title) + '</a></h2><div class="progress" id="course-progress" hidden><span class="progress-bar"><i></i></span><span class="progress-txt"></span></div>' + side + '</aside>';
    return { title: l.title + ': ' + c.title, desc: l.summary || plain(l.body).slice(0, 150) || l.title, gate: true, attrs: { page: 'lesson', course: c.id, lesson: l.id, kind: l.kind || '' }, course: courseJson(c),
      html: '<div class="wrap lesson-grid' + (clips ? ' lesson-grid-solo' : '') + '"><article class="lesson-main"><p class="crumbs"><a href="' + BASE + '/">الشروحات</a> / <a href="' + backUrl + '">' + esc(clips ? 'المقاطع القصيرة' : c.title) + '</a></p><h1>' + esc(l.title) + '</h1>'
        + (l.summary ? '<p class="lesson-lead">' + esc(l.summary) + '</p>' : '') + player(l) + chapters + (l.body ? '<div class="prose">' + md(l.body) + '</div>' : '') + files + source
        + '<div class="done-bar"><button class="btn btn-primary" id="mark-done" type="button" aria-pressed="false">خلصت الدرس</button><span id="done-note" role="status" aria-live="polite"></span></div><nav class="pn-row" aria-label="التنقل بين الدروس">' + pn + '</nav></article>' + aside + '</div>' };
  }
  function filesPage(files) {
    return { title: 'الملفات: هوجاس ستوديو', desc: 'ملفات تنزلها وتستخدمها، وكل ملف معه شرحه.', attrs: { page: 'files' }, nav: '/learn/files',
      html: '<section class="page-head"><div class="wrap"><h1>الملفات</h1><p>ملفات تنزلها وتستخدمها، وكل ملف معه شرحه.</p></div></section><div class="wrap learn-body">' + (fileGroups(files) || '<p class="empty">ما فيه ملفات للحين.</p>') + '</div>' };
  }
  function filePage(f) {
    const v = fileVideo(f);
    const video = v ? '<section class="file-video" aria-label="مقطع الشرح">' + player(v) + (f.video_note ? '<p class="file-video-note" dir="auto">' + esc(f.video_note) + '</p>' : '') + '</section>' : '';
    return { title: f.title + ': الملفات', desc: f.summary || plain(f.body).slice(0, 150) || f.title, attrs: { page: 'file' }, nav: '/learn/files',
      html: '<div class="wrap file-page"><p class="crumbs"><a href="' + BASE + '/files/">الملفات</a></p><h1>' + esc(f.title) + '</h1>' + (f.summary ? '<p class="lesson-lead">' + esc(f.summary) + '</p>' : '')
        + '<div class="file-get">' + viewButton(f) + fileLink(f, 'نزّل الملف') + '<button class="btn btn-line" type="button" data-share>مشاركة</button></div>'
        + '<section class="file-view" id="file-view" aria-label="عرض الملف" hidden></section>'
        + infoList(f) + video + (f.body ? '<div class="prose">' + md(f.body) + '</div>' : '') + '</div>' };
  }
  const notFound = () => ({ title: 'الصفحة مو موجودة: هوجاس ستوديو', desc: '', attrs: { page: 'missing' }, html: '<section class="page-head"><div class="wrap"><h1>الصفحة مو موجودة</h1><p>يمكن انحذفت أو تغيّر رابطها.</p><p><a class="btn btn-primary" href="' + BASE + '/">رجوع للشروحات</a></p></div></section>' });

  // ---------- التشغيل ----------
  function route(cat) {
    mediaBase = ((cat.settings || {}).media_base || BASE + '/media').replace(/\/$/, '');
    const courses = (cat.courses || []).map((c) => ({ ...c, lessons: grouped(c).flatMap((g) => g[1]) })).filter((c) => c.lessons.length || c.format !== 'clips');
    const files = cat.files || [];
    let path = location.pathname;
    try { path = decodeURIComponent(path); } catch (e) { return notFound(); }
    const parts = path.replace(/^\/learn\/?/, '').replace(/\/(index\.html)?$/, '').split('/').filter(Boolean);
    if (!parts.length || parts[0] === 'app.html') return catalogPage(cat, courses, files);
    if (parts[0] === 'files') {
      if (parts.length === 1) return filesPage(files);
      const f = files.find((x) => x.slug === parts[1]);
      return f && parts.length === 2 ? filePage(f) : notFound();
    }
    const c = courses.find((x) => x.slug === parts[0]);
    if (!c) return notFound();
    if (parts.length === 1) return coursePage(c);
    const idx = c.lessons.findIndex((x) => x.slug === parts[1]);
    return idx >= 0 && parts.length === 2 ? lessonPage(c, c.lessons[idx], idx) : notFound();
  }

  function loadScripts(list) {
    list.forEach((src) => { const s = document.createElement('script'); s.src = src; s.async = false; document.body.appendChild(s); });
  }

  async function start() {
    let cat;
    try {
      const r = await fetch(API, { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok || !j.ok) throw new Error('bad');
      cat = j.catalog;
    } catch (e) {
      root.innerHTML = '<section class="page-head"><div class="wrap"><h1>ما قدرنا نفتح الصفحة</h1><p>تأكد من الإنترنت وحدّث الصفحة.</p></div></section>';
      return;
    }
    const a = (cat.settings || {}).auth || {};
    const auth = a.url && a.key ? { url: a.url, key: a.key, login: BASE + '/login/', require: !!a.require_login, google: a.google_client_id || '' } : null;
    LOCK = !!(auth && auth.require);
    const p = route(cat);
    const gated = !!(p.gate && auth && auth.require);
    if (gated) { document.documentElement.classList.add('auth-wait'); document.body.dataset.gate = '1'; }
    document.title = p.title;
    const d = document.querySelector('meta[name=description]'); if (d) d.content = p.desc;
    Object.entries(p.attrs).forEach(([k, v]) => { document.body.dataset[k] = v; });
    if (p.nav) document.querySelectorAll('.nav a').forEach((x) => { if (x.getAttribute('href') === p.nav) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
    root.outerHTML = p.html;
    const add = (id, data) => { const s = document.createElement('script'); s.type = 'application/json'; s.id = id; s.textContent = JSON.stringify(data); document.body.appendChild(s); };
    if (p.course) add('course-data', p.course);
    const scripts = [];
    if (auth) { add('auth-config', auth); scripts.push(BASE + '/assets/supabase.min.js', BASE + '/assets/auth.js'); }
    scripts.push(BASE + '/assets/learn.js');
    loadScripts(scripts);
    if (location.hash) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
  }
  window.hsLearnMarkdown = md; // للمعاينة: نفس الماركداون في كل مكان
  if (root) start();
})();
