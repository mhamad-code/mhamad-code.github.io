/* نظام المشاريع: القائمة والفلترة والبحث، صفحة المشروع، التحديثات، والتجارب.
   كل البيانات من data/projects.json (وملفات content/posts وcontent/lessons ليست هنا). */
(() => {
  const D = window.SiteData;
  if (!D) return;
  const MD = window.SiteMarkdown || { render: (t) => '<p>' + D.esc(t) + '</p>' };
  const typeLabel = (t) => ({ app: 'تطبيق', web: 'موقع', other: 'أخرى' }[t] || 'مشروع');
  const isExt = (u) => /^https?:\/\//i.test(u || '');
  const ext = (u) => (isExt(u) ? ' target="_blank" rel="noopener"' : '');
  const esc = D.esc;
  // عزل اتجاه النصوص اللاتينية داخل النص العربي (مثل أرقام الإصدارات)
  const iso = (s) => '\u2066' + String(s == null ? '' : s) + '\u2069';

  const ICON = {
    play: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
    arrow: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    down: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 4v12M6 10l6 6 6-6M5 20h14"/></svg>',
    out: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg>',
    code: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 8l-5 4 5 4M16 8l5 4-5 4M13 5l-2 14"/></svg>',
    box: '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 8l-5 4 5 4M16 8l5 4-5 4M13 5l-2 14"/></svg>',
  };

  const assetType = (name) => {
    const m = /\.([a-z0-9]+)(?:[?#].*)?$/i.exec(String(name || ''));
    const e = m ? m[1].toLowerCase() : '';
    if (['apk', 'aab'].includes(e)) return 'apk';
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(e)) return 'zip';
    if (e === 'pdf') return 'pdf';
    if (['exe', 'msi', 'dmg', 'deb', 'appimage'].includes(e)) return 'installer';
    return 'file';
  };
  const typeText = (t) => ({ apk: 'APK', zip: 'ZIP', pdf: 'PDF', installer: 'مثبّت', image: 'صورة', file: 'ملف' }[t] || 'ملف');

  const projectHref = (p) => D.url('project.html') + '?slug=' + encodeURIComponent(p.slug);
  const coverHtml = (p) => {
    const first = Array.isArray(p.images) && p.images[0] && (typeof p.images[0] === 'string' ? p.images[0] : p.images[0].src);
    const src = D.safeUrl(p.cover) || D.safeUrl(first);
    if (src) return `<span class="lab-cover"><img src="${esc(src)}" alt="" loading="lazy" decoding="async"></span>`;
    return `<span class="lab-cover is-bare" aria-hidden="true">${ICON.box}</span>`;
  };

  const cardHtml = (p) => {
    const href = projectHref(p);
    const demo = D.safeUrl(p.demo || p.homepage);
    const kicker = [typeLabel(p.type), p.language].filter(Boolean).join(' · ');
    const go = demo
      ? `<a class="btn btn-sm lab-go" href="${esc(demo)}"${ext(demo)}>${ICON.play}<span>جرّب</span></a>`
      : `<a class="btn btn-sm lab-go" href="${esc(href)}">${ICON.arrow}<span>التفاصيل</span></a>`;
    return `<li class="lab-c"><a class="lab-link" href="${esc(href)}">${coverHtml(p)}<div class="lab-t">`
      + (kicker ? `<span class="lab-k">${esc(kicker)}</span>` : '')
      + `<h3>${esc(p.title || p.name)}</h3>`
      + (p.summary ? `<p>${esc(p.summary)}</p>` : '')
      + `</div></a>${go}</li>`;
  };

  function collectUpdates(projects) {
    const out = [];
    projects.forEach((p) => (p.releases || []).forEach((r) => out.push({ p, r })));
    return out.sort((a, b) => String(b.r.date || '').localeCompare(String(a.r.date || '')));
  }

  const updateCard = ({ p, r }) => {
    const href = projectHref(p) + '#releases';
    const title = p.title || p.name;
    const meta = [r.tag ? 'الإصدار ' + iso(r.tag) : '', r.date ? D.fmtDate(r.date) : ''].filter(Boolean).join(' · ');
    const notes = r.notes ? `<div class="pj-md">${MD.render(r.notes)}</div>` : '';
    const relUrl = D.safeUrl(r.url);
    return `<li class="card pj-update"><p class="pj-kicker"><a href="${esc(projectHref(p))}">${esc(title)}</a>${meta ? ' · ' + esc(meta) : ''}</p>`
      + `<h3>${esc(r.name || r.tag || 'تحديث')}</h3>`
      + notes
      + `<div class="pj-acts"><a class="btn btn-sm" href="${esc(href)}">${ICON.arrow}<span>تفاصيل المشروع</span></a>`
      + (relUrl ? `<a class="btn btn-sm" href="${esc(relUrl)}"${ext(relUrl)}>${ICON.out}<span>صفحة الإصدار</span></a>` : '')
      + `</div></li>`;
  };

  /* ---------- الرئيسية: آخر المشاريع وآخر التحديثات ---------- */
  async function initHome() {
    if (!document.querySelector('[data-home-projects], [data-home-updates]')) return;
    let projects = [];
    try { projects = await D.loadProjects(); } catch (e) {
      document.querySelectorAll('[data-home-projects], [data-home-updates]').forEach((n) => { const s = n.closest('section'); if (s) s.hidden = true; });
      return;
    }
    const pList = document.querySelector('[data-home-projects]');
    if (pList) {
      const ordered = projects.filter((p) => p.featured).concat(projects.filter((p) => !p.featured)).slice(0, 6);
      if (ordered.length) pList.innerHTML = ordered.map(cardHtml).join('');
      else { const s = pList.closest('section'); if (s) s.hidden = true; }
    }
    const uList = document.querySelector('[data-home-updates]');
    if (uList) {
      const items = collectUpdates(projects).slice(0, 4);
      if (items.length) uList.innerHTML = items.map(updateCard).join('');
      else { const s = uList.closest('section'); if (s) s.hidden = true; }
    }
  }

  /* ---------- صفحة المشاريع ---------- */
  async function initProjectsPage() {
    const page = document.querySelector('[data-projects-page]');
    if (!page) return;
    const list = page.querySelector('[data-projects]');
    const chips = page.querySelector('[data-project-chips]');
    const search = page.querySelector('[data-project-search]');
    const count = page.querySelector('[data-project-count]');
    const empty = page.querySelector('[data-projects-empty]');
    const error = page.querySelector('[data-projects-error]');
    let projects = [];
    try { projects = await D.loadProjects(); } catch (e) {
      if (error) error.hidden = false;
      if (list) list.hidden = true;
      if (chips) chips.hidden = true;
      return;
    }
    let type = 'all';
    let q = '';
    const types = ['all', ...['app', 'web', 'other'].filter((t) => projects.some((p) => p.type === t))];
    const label = (t) => (t === 'all' ? 'الكل' : typeLabel(t));
    const paintChips = () => {
      chips.innerHTML = types.map((t) => `<button class="filter-btn" type="button" data-type="${t}" aria-pressed="${t === type}">${label(t)}</button>`).join('');
      chips.hidden = false;
    };
    const paint = () => {
      const needle = q.trim().toLowerCase();
      const shown = projects.filter((p) => (type === 'all' || p.type === type)
        && (!needle || [p.title, p.name, p.summary, p.language, p.slug, ...(p.topics || [])].join(' ').toLowerCase().includes(needle)));
      list.innerHTML = shown.map(cardHtml).join('');
      list.hidden = !shown.length;
      if (empty) empty.hidden = !!shown.length;
      if (count) count.textContent = shown.length ? shown.length + ' من ' + projects.length + ' مشروع' : '';
    };
    chips.addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]');
      if (!b) return;
      type = b.dataset.type;
      chips.querySelectorAll('[data-type]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      paint();
    });
    if (search) search.addEventListener('input', () => { q = search.value; paint(); });
    paintChips();
    paint();
  }

  /* ---------- صفحة التحديثات ---------- */
  async function initUpdatesPage() {
    const page = document.querySelector('[data-updates-page]');
    if (!page) return;
    const list = page.querySelector('[data-updates]');
    const empty = page.querySelector('[data-updates-empty]');
    const error = page.querySelector('[data-updates-error]');
    let projects = [];
    try { projects = await D.loadProjects(); } catch (e) { if (error) error.hidden = false; return; }
    const items = collectUpdates(projects);
    if (!items.length) { if (list) list.hidden = true; if (empty) empty.hidden = false; return; }
    list.innerHTML = items.map(updateCard).join('');
  }

  /* ---------- صفحة التجارب ---------- */
  async function initExperiments() {
    const page = document.querySelector('[data-experiments-page]');
    if (!page) return;
    const list = page.querySelector('[data-experiments]');
    const empty = page.querySelector('[data-experiments-empty]');
    const error = page.querySelector('[data-experiments-error]');
    let projects = [];
    try { projects = await D.loadProjects(); } catch (e) { if (error) error.hidden = false; return; }
    const live = projects.filter((p) => D.safeUrl(p.demo || p.homepage));
    if (!live.length) { if (list) list.hidden = true; if (empty) empty.hidden = false; return; }
    list.innerHTML = live.map((p) => {
      const demo = D.safeUrl(p.demo || p.homepage);
      const href = projectHref(p);
      const kicker = [typeLabel(p.type), p.language].filter(Boolean).join(' · ');
      return `<li class="lab-c"><a class="lab-link" href="${esc(demo)}"${ext(demo)}>${coverHtml(p)}<div class="lab-t">`
        + (kicker ? `<span class="lab-k">${esc(kicker)}</span>` : '')
        + `<h3>${esc(p.title || p.name)}</h3>`
        + (p.summary ? `<p>${esc(p.summary)}</p>` : '')
        + `</div></a><div class="pj-acts pj-acts-pad"><a class="btn btn-primary btn-sm" href="${esc(demo)}"${ext(demo)}>${ICON.play}<span>جرّب</span></a>`
        + `<a class="btn btn-sm" href="${esc(href)}"><span>التفاصيل</span></a></div></li>`;
    }).join('');
  }

  /* ---------- صفحة المشروع ---------- */
  async function fetchDescription(p) {
    if (p.about) {
      try { const md = await D.fetchText(p.about); if (md && md.trim()) return { md, srcLabel: 'الملف: ' + p.about, srcUrl: '' }; } catch (e) { /* نجرب README */ }
    }
    const m = /github\.com\/([^/]+)\/([^/#?]+)/.exec(String(p.repo || ''));
    if (!m) return null;
    const branch = encodeURIComponent(p.branch || 'main');
    const names = ['README.md', 'readme.md', 'README.MD', 'Readme.md'];
    for (const name of names) {
      const u = `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${branch}/${name}`;
      try {
        const res = await fetch(u, { cache: 'force-cache' });
        if (!res.ok) continue;
        const md = await res.text();
        if (!md || /^\s*<!doctype/i.test(md)) continue;
        const branch = p.branch || 'main';
        return { md, srcLabel: 'المصدر: README.md في المستودع', srcUrl: `https://github.com/${m[1]}/${m[2]}/blob/${branch}/${name}`,
          linkBase: `https://github.com/${m[1]}/${m[2]}/blob/${branch}/`, rawBase: `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${branch}/` };
      } catch (e) { /* نجرب الاسم اللي بعده */ }
    }
    return null;
  }

  function openLightbox(images, start) {
    let dlg = document.getElementById('pj-lightbox');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'pj-lightbox';
      dlg.className = 'lightbox';
      dlg.setAttribute('aria-label', 'عرض الصورة');
      dlg.innerHTML = '<button class="lb-x" type="button" aria-label="إغلاق">×</button><figure class="lb-fig"><img alt=""><figcaption><span class="lb-title"></span></figcaption></figure>';
      dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('.lb-x')) dlg.close(); });
      document.body.appendChild(dlg);
    }
    const img = dlg.querySelector('img');
    const cap = dlg.querySelector('.lb-title');
    let i = start;
    const paint = () => { const im = images[i]; img.src = D.safeUrl(im.src); img.alt = im.caption || ''; cap.textContent = im.caption || ''; };
    paint();
    if (typeof dlg.showModal === 'function') dlg.showModal(); else img.src = D.safeUrl(images[i].src);
  }

  async function initProjectPage() {
    const page = document.querySelector('[data-project-page]');
    if (!page) return;
    const loading = page.querySelector('[data-project-loading]');
    const missing = page.querySelector('[data-project-missing]');
    const body = page.querySelector('[data-project-body]');
    const slug = new URLSearchParams(location.search).get('slug') || '';
    let projects = [];
    try { projects = await D.loadProjects(); } catch (e) {
      if (loading) loading.textContent = 'ما قدرنا نجيب بيانات المشاريع. تأكد من الاتصال وحدّث الصفحة.';
      return;
    }
    const p = projects.find((x) => x.slug === slug);
    if (!p) {
      if (loading) loading.hidden = true;
      if (missing) {
        const s = missing.querySelector('[data-missing-slug]');
        if (s) s.textContent = slug ? '«' + slug + '»' : '';
        missing.hidden = false;
      }
      return;
    }
    if (loading) loading.hidden = true;

    const title = p.title || p.name;
    document.title = title + ': محمد حمرة';
    const summary = p.summary || '';
    const demo = D.safeUrl(p.demo || p.homepage);
    const apkLink = D.safeUrl(p.apk);
    const repo = D.safeUrl(p.repo);
    const releases = Array.isArray(p.releases) ? p.releases : [];
    const images = (Array.isArray(p.images) ? p.images : [])
      .map((im) => (typeof im === 'string' ? { src: im, caption: '' } : im))
      .filter((im) => im && D.safeUrl(im.src))
      .map((im) => ({ src: D.safeUrl(im.src), caption: im.caption || '' }));
    const assets = [];
    releases.forEach((r) => (r.assets || []).forEach((a) => {
      const u = D.safeUrl(a.url);
      if (u && !assets.some((x) => x.url === u)) assets.push({ name: a.name || 'ملف', url: u, size: a.size, type: assetType(a.name), releaseTag: r.tag });
    }));
    const manualLinks = (Array.isArray(p.links) ? p.links : [])
      .map((l) => ({ label: l && l.label ? String(l.label) : 'ملف', url: D.safeUrl(l && l.url), download: !!(l && l.download) }))
      .filter((l) => l.url);

    const actions = [];
    if (demo) actions.push(`<a class="btn btn-primary btn-big" href="${esc(demo)}"${ext(demo)}>${ICON.play}<span>جرّب مباشرة</span></a>`);
    if (apkLink) actions.push(`<a class="btn btn-big" href="${esc(apkLink)}" download>${ICON.down}<span>تحميل APK</span></a>`);
    if (repo) actions.push(`<a class="btn btn-big" href="${esc(repo)}"${ext(repo)}>${ICON.code}<span>الكود المصدري</span></a>`);

    const metaParts = [];
    if (p.language) metaParts.push(p.language);
    const est = releases.find((r) => r.tag) || releases[0];
    if (est) metaParts.push('آخر إصدار ' + iso(est.tag));
    if (p.updatedAt) { const d = D.fmtDate(p.updatedAt); if (d) metaParts.push('آخر تحديث ' + d); }
    if (p.status) metaParts.push(p.status);
    if (p.archived) metaParts.push('مؤرشف');

    const sections = [];

    // الوصف: يُملأ بعد جلب ABOUT.md أو README.md
    sections.push('<section class="card pj-section" data-project-desc hidden><h2>الوصف</h2><div class="pj-md" data-project-desc-body></div><p class="pj-src" data-project-desc-src hidden></p></section>');

    // الصور
    if (images.length) {
      const gal = images.map((im, i) => `<li class="gal-item"><button class="gal-open" type="button" data-zoom="${i}" aria-label="عرض الصورة${im.caption ? ': ' + esc(im.caption) : ''}"><img src="${esc(im.src)}" alt="${esc(im.caption)}" loading="lazy"></button>${im.caption ? `<div class="gal-cap"><span class="gal-title">${esc(im.caption)}</span></div>` : ''}</li>`).join('');
      sections.push(`<section class="card pj-section"><h2>الصور</h2><ul class="gal">${gal}</ul></section>`);
    }

    // الإصدارات
    if (releases.length) {
      const items = releases.map((r) => {
        const meta = [r.tag ? 'الإصدار ' + iso(r.tag) : '', r.date ? D.fmtDate(r.date) : '', r.prerelease ? 'تجريبي' : ''].filter(Boolean).join(' · ');
        const relUrl = D.safeUrl(r.url);
        return `<article class="pj-release"><p class="pj-kicker">${esc(meta)}</p><h3>${esc(r.name || r.tag || 'إصدار')}</h3>`
          + (r.notes ? `<div class="pj-md">${MD.render(r.notes)}</div>` : '')
          + (relUrl ? `<div class="pj-acts"><a class="btn btn-sm" href="${esc(relUrl)}"${ext(relUrl)}>${ICON.out}<span>صفحة الإصدار</span></a></div>` : '')
          + `</article>`;
      }).join('');
      sections.push(`<section class="card pj-section" id="releases"><h2>الإصدارات</h2>${items}</section>`);
    }

    // التحميلات: APK مباشر + ملفات الإصدارات + روابط يدوية
    const dl = [];
    if (apkLink) dl.push({ name: 'تحميل APK', url: apkLink, type: 'apk', size: 0, note: '' });
    assets.forEach((a) => dl.push({ name: a.name, url: a.url, type: a.type, size: a.size, note: a.releaseTag ? 'الإصدار ' + a.releaseTag : '' }));
    manualLinks.forEach((l) => dl.push({ name: l.label, url: l.url, type: assetType(l.url), size: 0, note: '', download: l.download }));
    if (dl.length) {
      const rows = dl.map((a) => {
        const isFile = !isExt(a.url);
        const bits = [typeText(a.type), D.fmtSize(a.size), a.note].filter(Boolean).join(' · ');
        return `<li class="file-row"><div><h3><a href="${esc(a.url)}"${isFile && a.download ? ' download' : ext(a.url)}>${esc(a.name)}</a></h3>${bits ? `<p class="meta">${esc(bits)}</p>` : ''}</div>`
          + `<a class="btn btn-primary btn-sm" href="${esc(a.url)}"${isFile && a.download ? ' download' : ext(a.url)}>${ICON.down}<span>نزّل</span></a></li>`;
      }).join('');
      sections.push(`<section class="card pj-section" id="download"><h2>التحميل</h2><ul class="file-list">${rows}</ul></section>`);
    }

    // التجربة والكود المصدري
    if (demo || repo) {
      const rows = [];
      if (demo) rows.push(`<li class="file-row"><div><h3>تجربة مباشرة</h3><p class="meta"><span dir="ltr">${esc(demo)}</span></p></div><a class="btn btn-primary btn-sm" href="${esc(demo)}"${ext(demo)}>${ICON.play}<span>افتح التجربة</span></a></li>`);
      if (repo) rows.push(`<li class="file-row"><div><h3>الكود المصدري</h3><p class="meta"><span dir="ltr">${esc(repo)}</span></p></div><a class="btn btn-sm" href="${esc(repo)}"${ext(repo)}>${ICON.code}<span>المستودع</span></a></li>`);
      rows.push('');
      sections.push(`<section class="card pj-section"><h2>الروابط</h2><ul class="file-list">${rows.join('')}</ul></section>`);
    }

    // معلومات المشروع
    const info = [];
    info.push(['النوع', typeLabel(p.type)]);
    if (p.language) info.push(['اللغة', p.language]);
    if (p.status) info.push(['الحالة', p.status]);
    if (releases.length && releases[0].tag) info.push(['آخر إصدار', releases[0].tag]);
    if (p.createdAt) { const d = D.fmtDate(p.createdAt); if (d) info.push(['تاريخ الإنشاء', d]); }
    if (p.updatedAt) { const d = D.fmtDate(p.updatedAt); if (d) info.push(['آخر تحديث', d]); }
    if (repo) info.push(['المستودع', `<a href="${esc(repo)}"${ext(repo)} dir="ltr">${esc(repo.replace(/^https?:\/\//, ''))}</a>`]);
    if (p.topics && p.topics.length) info.push(['الوسوم', p.topics.map((t) => esc(t)).join('، ')]);
    if (info.length) {
      const trs = info.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${k === 'المستودع' || k === 'الوسوم' ? v : esc(v)}</td></tr>`).join('');
      sections.push(`<section class="card pj-section"><h2>معلومات</h2><div class="pj-table-wrap"><table class="pj-table"><tbody>${trs}</tbody></table></div></section>`);
    }

    body.innerHTML = `<header class="pj-head"><p class="pj-kicker">${esc(typeLabel(p.type))}${p.featured ? ' · مميز' : ''}</p><h1>${esc(title)}</h1>`
      + (summary ? `<p class="lead">${esc(summary)}</p>` : '')
      + (actions.length ? `<div class="hero-actions">${actions.join('')}</div>` : '')
      + (metaParts.length ? `<ul class="pj-meta">${metaParts.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : '')
      + `</header>` + sections.join('');

    body.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => openLightbox(images, Number(b.dataset.zoom) || 0)));

    fetchDescription(p).then((doc) => {
      const host = body.querySelector('[data-project-desc]');
      if (!host) return;
      if (!doc || !doc.md || !doc.md.trim()) { host.remove(); return; }
      let md = doc.md;
      const h1 = /^\s*#\s+([^\n]+)\n+/.exec(md);
      if (h1 && h1[1].trim().length < 90) md = md.slice(h1[0].length);
      host.querySelector('[data-project-desc-body]').innerHTML = MD.render(md, { linkBase: doc.linkBase || '', rawBase: doc.rawBase || '' });
      const src = host.querySelector('[data-project-desc-src]');
      if (src && (doc.srcLabel || doc.srcUrl)) {
        src.textContent = '';
        src.append(doc.srcLabel || '');
        if (doc.srcUrl && D.safeUrl(doc.srcUrl)) {
          const a = document.createElement('a');
          a.href = D.safeUrl(doc.srcUrl);
          a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'فتح الملف في GitHub';
          src.append(' ', a);
        }
        src.hidden = false;
      }
      host.hidden = false;
    }).catch(() => { const host = body.querySelector('[data-project-desc]'); if (host) host.remove(); });
  }

  initHome();
  initProjectsPage();
  initUpdatesPage();
  initExperiments();
  initProjectPage();
})();
