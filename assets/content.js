/* المحتوى: منشوراتي، الدروس وصفحة الدرس، الدليل، قريباً، والتحميلات.
   المصادر: content/posts/*.json وcontent/lessons/*.json وdata/guides.json وdata/downloads.json. */
(() => {
  const D = window.SiteData;
  if (!D) return;
  const MD = window.SiteMarkdown || { render: (t) => '<p>' + D.esc(t) + '</p>' };
  const esc = D.esc;
  const isExt = (u) => /^https?:\/\//i.test(u || '');
  const ext = (u) => (isExt(u) ? ' target="_blank" rel="noopener"' : '');
  const ICON = {
    arrow: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    down: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4v12M6 10l6 6 6-6M5 20h14"/></svg>',
    out: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg>',
  };
  const assetType = (name) => {
    const m = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(String(name || ''));
    const e = m ? m[1].toLowerCase() : '';
    if (['apk', 'aab'].includes(e)) return 'apk';
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(e)) return 'zip';
    if (e === 'pdf') return 'pdf';
    if (['exe', 'msi', 'dmg', 'deb', 'appimage'].includes(e)) return 'installer';
    if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(e)) return 'image';
    return 'file';
  };
  const typeText = (t) => ({ apk: 'APK', zip: 'ZIP', pdf: 'PDF', installer: 'مثبّت', image: 'صورة', file: 'ملف' }[t] || 'ملف');

  /* ---------- المنشورات ---------- */
  const postHtml = (post) => {
    const title = post.title || 'منشور';
    const date = post.date ? D.fmtDate(post.date) : '';
    const avatar = `<span class="post-avatar pj-avatar" aria-hidden="true">م</span>`;
    const tags = Array.isArray(post.tags) && post.tags.length ? `<ul class="pj-tags">${post.tags.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '';
    const media = Array.isArray(post.media) && post.media.length
      ? `<div class="post-media pj-post-media">${post.media.map((m) => {
          const src = D.safeUrl(typeof m === 'string' ? m : m && m.src);
          if (!src) return '';
          const cap = typeof m === 'object' && m && m.caption ? m.caption : '';
          return `<figure class="shot"><img src="${esc(src)}" alt="${esc(cap)}" loading="lazy">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`;
        }).join('')}</div>` : '';
    const body = post.body ? `<div class="post-body pj-md pj-post-body">${MD.render(post.body)}</div>` : (post.summary ? `<div class="post-body pj-md pj-post-body"><p>${esc(post.summary)}</p></div>` : '');
    return `<li class="post idea-card"><div class="post-head">${avatar}<div class="post-who"><b>محمد حمرة</b><span class="post-handle" dir="ltr">@mhamad-code</span></div>${date ? `<time class="post-date" datetime="${esc(post.date)}">${esc(date)}</time>` : ''}</div>`
      + `<h2 class="pj-post-title">${esc(title)}</h2>${tags}${body}${media}</li>`;
  };

  async function initPostsPage() {
    const page = document.querySelector('[data-posts-page]');
    if (!page) return;
    const list = page.querySelector('[data-posts]');
    const empty = page.querySelector('[data-posts-empty]');
    const error = page.querySelector('[data-posts-error]');
    let posts = [];
    try { posts = await D.loadPosts(); } catch (e) { if (error) error.hidden = false; if (list) list.hidden = true; return; }
    if (!posts.length) { if (list) list.hidden = true; if (empty) empty.hidden = false; return; }
    list.innerHTML = posts.map(postHtml).join('');
  }

  async function initHomePosts() {
    const host = document.querySelector('[data-home-posts]');
    if (!host) return;
    let posts = [];
    try { posts = await D.loadPosts(); } catch (e) { const s = host.closest('section'); if (s) s.hidden = true; return; }
    if (!posts.length) { const s = host.closest('section'); if (s) s.hidden = true; return; }
    host.innerHTML = posts.slice(0, 2).map((post) => {
      const date = post.date ? D.fmtDate(post.date) : '';
      const plain = String(post.summary || post.body || '').replace(/[#*_>`\-\[\]\(\)!]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
      return `<li class="card pj-post-card"><p class="pj-kicker">${date ? esc(date) : 'منشور'}</p><h3>${esc(post.title || 'منشور')}</h3><p>${esc(plain)}${plain.length >= 180 ? '…' : ''}</p></li>`;
    }).join('');
  }

  /* ---------- الدروس ---------- */
  async function initLessonsPage() {
    const page = document.querySelector('[data-lessons-page]');
    if (!page) return;
    const list = page.querySelector('[data-lessons]');
    const empty = page.querySelector('[data-lessons-empty]');
    const error = page.querySelector('[data-lessons-error]');
    let lessons = [];
    try { lessons = await D.loadLessons(); } catch (e) { if (error) error.hidden = false; return; }
    if (!lessons.length) { if (list) list.hidden = true; if (empty) empty.hidden = false; return; }
    list.innerHTML = lessons.map((l, i) => {
      const href = D.url('lesson.html') + '?slug=' + encodeURIComponent(l.slug);
      const meta = [l.project, l.level].filter(Boolean).join(' · ');
      return `<li class="lesson-row"><span class="lesson-n">${String(i + 1).padStart(2, '0')}</span><div class="row-text"><a href="${esc(href)}">${esc(l.title)}</a><p>${esc(l.summary || '')}</p></div>${meta ? `<span class="meta">${esc(meta)}</span>` : ''}</li>`;
    }).join('');
  }

  async function initLessonPage() {
    const page = document.querySelector('[data-lesson-page]');
    if (!page) return;
    const main = page.querySelector('[data-lesson-body]');
    const side = page.querySelector('[data-lesson-side]');
    const slug = new URLSearchParams(location.search).get('slug') || '';
    let list = [];
    let lesson = null;
    try {
      list = await D.loadLessons();
      lesson = slug ? await D.loadLesson(slug) : null;
    } catch (e) {
      main.innerHTML = '<p class="empty">ما قدرنا نجيب الدرس. تأكد من الاتصال وحدّث الصفحة.</p>';
      return;
    }
    if (!lesson) {
      main.innerHTML = '<p class="empty">ما لقينا هذا الدرس. اختر درساً من <a href="lessons.html">قائمة الدروس</a>.</p>';
      return;
    }
    document.title = (lesson.title || 'درس') + ': محمد حمرة';
    const idx = list.findIndex((l) => l.slug === lesson.slug);
    const prev = idx > 0 ? list[idx - 1] : null;
    const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
    const meta = [lesson.project, lesson.level, lesson.date ? D.fmtDate(lesson.date) : ''].filter(Boolean).join(' · ');
    const sections = (lesson.sections || []).map((s) => `<section class="pj-lesson-sec"><h2>${esc(s.title || '')}</h2><div class="pj-md">${s.html || ''}</div></section>`).join('');
    main.innerHTML = `<h1>${esc(lesson.title || '')}</h1>`
      + (lesson.summary ? `<p class="pj-lesson-lead">${esc(lesson.summary)}</p>` : '')
      + (meta ? `<p class="pj-lesson-meta"><span>${esc(meta)}</span></p>` : '')
      + sections
      + `<nav class="pn-row pj-pn" aria-label="التنقل بين الدروس">`
      + (next ? `<a class="pn pn-next" href="${esc(D.url('lesson.html') + '?slug=' + encodeURIComponent(next.slug))}"><span>الدرس التالي</span>${esc(next.title)}</a>` : '')
      + (prev ? `<a class="pn pn-prev" href="${esc(D.url('lesson.html') + '?slug=' + encodeURIComponent(prev.slug))}"><span>الدرس السابق</span>${esc(prev.title)}</a>` : '')
      + `</nav>`;
    if (side) {
      side.innerHTML = `<h2>كل الدروس</h2><ol>${list.map((l, i) => `<li${l.slug === lesson.slug ? ' aria-current="true"' : ''}><a href="${esc(D.url('lesson.html') + '?slug=' + encodeURIComponent(l.slug))}"><span>${String(i + 1).padStart(2, '0')}</span><span>${esc(l.title)}</span></a></li>`).join('')}</ol>`;
      side.hidden = false;
    }
  }

  /* ---------- الدليل (صفحة الأدلة) ---------- */
  async function initGuidesPage() {
    const page = document.querySelector('[data-guides-page]');
    if (!page) return;
    const list = page.querySelector('[data-guides]');
    const empty = page.querySelector('[data-guides-empty]');
    const error = page.querySelector('[data-guides-error]');
    let guides = [];
    try { guides = await D.loadGuides(); } catch (e) { if (error) error.hidden = false; return; }
    if (!guides.length) { if (list) list.hidden = true; if (empty) empty.hidden = false; return; }
    list.innerHTML = guides.map((g) => {
      const href = D.resolve(g.href);
      if (!href) return '';
      const kicker = [g.project, { pdf: 'ملف PDF', lessons: 'دروس', downloads: 'تحميلات', experiments: 'تجارب' }[g.type] || ''].filter(Boolean).join(' · ');
      const dl = /\.pdf(?:$|[?#])/i.test(href) ? ' download' : ext(href);
      const icon = g.type === 'pdf' ? ICON.down : (g.type === 'lessons' || g.type === 'downloads' ? ICON.arrow : ICON.out);
      return `<li class="card"><p class="pj-kicker">${esc(kicker)}</p><h3>${esc(g.title || '')}</h3><p>${esc(g.summary || '')}</p><div class="pj-acts"><a class="btn btn-primary btn-sm" href="${esc(href)}"${dl}>${icon}<span>${esc(g.label || 'افتح')}</span></a></div></li>`;
    }).join('');
    if (!list.innerHTML.trim()) { list.hidden = true; if (empty) empty.hidden = false; }
  }

  /* ---------- قريباً ---------- */
  async function initComingSoon() {
    const page = document.querySelector('[data-coming-soon-page]');
    if (!page) return;
    const list = page.querySelector('[data-coming-soon]');
    const empty = page.querySelector('[data-coming-soon-empty]');
    const error = page.querySelector('[data-coming-soon-error]');
    let items = [];
    try { items = await D.loadComingSoon(); } catch (e) { if (error) error.hidden = false; return; }
    if (!items.length) { if (list) list.hidden = true; if (empty) empty.hidden = false; return; }
    list.innerHTML = items.map((it) => {
      const href = D.safeUrl(it.link);
      return `<li class="card"><p class="pj-kicker">${esc(it.status || 'قريباً')}</p><h3>${esc(it.title || '')}</h3><p>${esc(it.summary || '')}</p>${it.note ? `<p class="pj-date">${esc(it.note)}</p>` : ''}${href ? `<div class="pj-acts"><a class="btn btn-sm" href="${esc(href)}">${ICON.arrow}<span>${esc(it.linkLabel || 'التفاصيل')}</span></a></div>` : ''}</li>`;
    }).join('');
  }

  /* ---------- التحميلات ---------- */
  async function initDownloadsPage() {
    const page = document.querySelector('[data-downloads-page]');
    if (!page) return;
    const chips = page.querySelector('[data-download-chips]');
    const host = page.querySelector('[data-downloads-list]');
    const empty = page.querySelector('[data-downloads-empty]');
    const error = page.querySelector('[data-downloads-error]');
    let files = [];
    try { files = await D.loadDownloads(); } catch (e) { /* نكمل بملفات المشاريع */ }
    const manual = files.map((f) => {
      const url = D.resolve(f.url);
      return url ? {
        title: f.title || 'ملف', summary: f.summary || '', type: f.type || assetType(url), size: f.size || '',
        url, date: f.date || '', project: f.project || '', projectSlug: f.projectSlug || '', download: true,
      } : null;
    }).filter(Boolean);
    let projects = [];
    try { projects = await D.loadProjects(); } catch (e) { /* القائمة اليدوية تكفي */ }
    const auto = [];
    projects.forEach((p) => (p.releases || []).forEach((r) => (r.assets || []).forEach((a) => {
      const url = D.safeUrl(a.url);
      if (!url || auto.some((x) => x.url === url)) return;
      const t = a.type || assetType(a.name);
      if (t === 'image') return;
      auto.push({
        title: a.name || 'ملف', summary: (r.name || r.tag || 'إصدار') + ' — ' + (p.title || p.name), type: t,
        size: D.fmtSize(a.size), url, date: r.date || '', project: p.title || p.name, projectSlug: p.slug,
        download: true, external: true,
      });
    })));
    files = [...manual, ...auto];
    if (!files.length) { if (empty) empty.hidden = false; if (chips) chips.hidden = true; return; }
    if (error) error.hidden = true;

    let type = 'all';
    const types = ['all', ...['apk', 'pdf', 'zip', 'installer', 'file'].filter((t) => files.some((f) => (f.type || 'file') === t))];
    const label = (t) => (t === 'all' ? 'الكل' : typeText(t));
    const paintChips = () => {
      chips.innerHTML = types.map((t) => `<button class="filter-btn" type="button" data-type="${t}" aria-pressed="${t === type}">${label(t)}</button>`).join('');
      chips.hidden = false;
    };
    const paint = () => {
      const shown = files.filter((f) => type === 'all' || (f.type || 'file') === type);
      if (!shown.length) {
        host.innerHTML = `<p class="empty">${type === 'all' ? 'ما فيه ملفات تحميل حالياً.' : 'ما فيه ملفات من هذا النوع حالياً.'}</p>`;
        return;
      }
      host.innerHTML = `<ul class="file-list">${shown.map((f) => {
        const dl = f.external ? ext(f.url) : ' download';
        const meta = [typeText(f.type), f.size, f.project, f.date ? D.fmtDate(f.date) : ''].filter(Boolean).join(' · ');
        const proj = f.projectSlug ? ` · <a href="${esc(D.url('project.html') + '?slug=' + encodeURIComponent(f.projectSlug))}">صفحة المشروع</a>` : '';
        return `<li class="file-row"><div><h3><a href="${esc(f.url)}"${dl}>${esc(f.title)}</a></h3>${f.summary ? `<p>${esc(f.summary)}</p>` : ''}<p class="meta"><span>${esc(meta)}</span></p></div>`
          + `<a class="btn btn-primary btn-sm" href="${esc(f.url)}"${dl}>${ICON.down}<span>نزّل</span></a></li>`;
      }).join('')}</ul>`;
    };
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]');
      if (!b) return;
      type = b.dataset.type;
      chips.querySelectorAll('[data-type]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      paint();
    });
    paintChips();
    paint();
  }

  initPostsPage();
  initHomePosts();
  initLessonsPage();
  initLessonPage();
  initGuidesPage();
  initComingSoon();
  initDownloadsPage();
})();
