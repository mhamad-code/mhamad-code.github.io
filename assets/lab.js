// تجاربي (hojas.store/lab): الألعاب والمواقع والمقاطع اللي يرفعها راكان من ADHS. كل شي من feed-api.
//   /lab            القائمة          /lab/<slug>        صفحة التجربة
//   /lab/<slug>#play اللعبة شغالة     /play/<slug>       يحوّل على /lab/<slug>?play ويشغّلها على طول
// ملفات اللعبة نفسها تجي من موقع ثاني (data-play) عشان كود أي لعبة ما يوصل لحساب الزائر في hojas.store.
(() => {
  const app = document.getElementById('lab-app'), strip = document.getElementById('lab-strip');
  const root = app || strip; if (!root) return;
  const API = root.dataset.api, PLAY = root.dataset.play, STORE = API.split('/functions/')[0] + '/storage/v1/object/public/lab/m/';
  const $ = (id) => document.getElementById(id);
  const mk = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null && k !== '')); return e; };
  const svg = (d) => { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); for (const x of [].concat(d)) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', x); s.append(p); } return s; };
  const ICON = {
    game: ['M7 8h10a4.5 4.5 0 0 1 4.4 5.4l-.6 2.9a2.6 2.6 0 0 1-4.6 1L14.4 15H9.6l-1.8 2.3a2.6 2.6 0 0 1-4.6-1l-.6-2.9A4.5 4.5 0 0 1 7 8z', 'M8 10.2v3M6.5 11.7h3M15.6 12.6h.01M17.8 10.6h.01'],
    site: ['M3.5 5.5h17v13h-17z', 'M3.5 9.5h17M6.3 7.5h.01M8.8 7.5h.01'], video: ['M3.5 6h12v12h-12z', 'M15.5 10.5l5-3v9l-5-3'], image: ['M4 5h16v14H4z', 'M4 16l4.5-4.5 3.5 3.5 3-3 5 5M15.5 9h.01'],
    prompt: ['M4 5.5h16v10.5H10L5.5 20v-4H4z', 'M8 9.5h8M8 12.5h5'], file: ['M6 3.5h8l4 4v13H6z', 'M14 3.5v4h4M9.5 12h5M9.5 15.5h5'],
    play: 'M8 5.5v13l11-6.5z', close: 'M6 6l12 12M18 6L6 18', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', out: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', share: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1', down: 'M12 4v11M7.5 11L12 15.5 16.5 11M5 19.5h14', back: 'M5 12h14M13 6l6 6-6 6',
  };
  const btn = (cls, icon, label, fn) => { const b = mk('button', cls, icon ? svg(ICON[icon]) : null, label ? mk('span', '', label) : null); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const KIND = { game: ['لعبة', 'ألعاب', 'العبها'], site: ['موقع', 'مواقع', 'ادخل الموقع'], video: ['مقطع', 'مقاطع'], image: ['صورة', 'صور'], prompt: ['برومبت', 'برومبتات'], file: ['ملف', 'ملفات'] };
  const kind = (it) => KIND[it.kind] || KIND.file, playWord = (it) => kind(it)[2] || 'شغّلها';
  // الملفات من الحاوية حقتنا بس
  const safe = (u) => (typeof u === 'string' && u.startsWith(STORE) && /^[0-9a-f]{24}\.[a-z0-9]{1,6}$/.test(u.slice(STORE.length)) ? u : '');
  const web = (u) => { try { return new URL(u).protocol === 'https:' ? u : ''; } catch (e) { return ''; } };
  const canPlay = (it) => /^[0-9a-f]{16}$/.test(it.play || '');
  const size = (n) => (!n ? '' : n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' كيلو' : (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' ميقا');
  const DATE = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { month: 'long', year: 'numeric' });
  const when = (s) => { try { return DATE.format(new Date(s)); } catch (e) { return ''; } };
  const post = async (body) => { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: body.action === 'lab_play' }); const j = await r.json().catch(() => ({})); if (!r.ok || !j.ok) throw new Error('lab'); return j; };
  const get = async () => ((await post({ action: 'lab' })).items || []).filter((x) => x && x.slug && x.title);

  /* ---------- الكرت ---------- */
  function cover(it, eager) {
    const pic = safe((it.cover && it.cover.src) || ((it.media || []).find((m) => m.type === 'image') || {}).src), box = mk('span', 'lab-cover');
    if (pic) { const i = mk('img'); i.alt = ''; i.decoding = 'async'; if (!eager) i.loading = 'lazy'; i.src = pic; box.append(i); return box; }
    const v = (it.media || []).find((m) => m.type === 'video' && safe(m.src));
    if (v) { const e = mk('video'); e.muted = true; e.playsInline = true; e.preload = 'metadata'; e.src = v.src + '#t=0.5'; e.tabIndex = -1; e.setAttribute('aria-hidden', 'true'); box.append(e); return box; }
    box.classList.add('is-bare'); box.append(svg(ICON[it.kind] || ICON.file)); return box;
  }
  function card(it, tag) {
    const a = mk('a', 'lab-link', it.title); a.href = '/lab/' + it.slug;
    const play = canPlay(it) ? mk('a', 'btn btn-primary btn-sm lab-go', svg(ICON.play), mk('span', '', playWord(it))) : null;
    if (play) { play.href = '/lab/' + it.slug + '#play'; play.setAttribute('aria-label', playWord(it) + ': ' + it.title); }
    return mk('li', 'lab-c', cover(it), mk('div', 'lab-t', mk('span', 'lab-k', kind(it)[0]), mk(tag || 'h2', '', a), it.summary ? mk('p', '', it.summary) : null), play);
  }

  /* ---------- شريط الرئيسية: آخر ثلاث تجارب، وما يطلع إلا لو فيه شي ---------- */
  if (strip) {
    const run = () => get().then((items) => { if (!items.length) return; $('lab-grid').replaceChildren(...items.slice(0, 3).map((it) => card(it, 'h3'))); strip.hidden = false; }).catch(() => {});
    if (window.requestIdleCallback) requestIdleCallback(run, { timeout: 3000 }); else setTimeout(run, 400);
    return;
  }

  /* ---------- النسخ والمشاركة ---------- */
  async function copy(text, node) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* المتصفح مانع: ننسخ بالطريقة القديمة */ }
    if (!node) return false;
    const r = document.createRange(), s = getSelection(); r.selectNodeContents(node); s.removeAllRanges(); s.addRange(r); try { return document.execCommand('copy'); } catch (e) { return false; }
  }
  const flash = (b, ok, was) => { const t = b.querySelector('span'); t.textContent = ok ? 'انتسخ' : 'انسخه بيدك'; clearTimeout(b._t); b._t = setTimeout(() => { t.textContent = was; }, 1700); };
  async function share(it, b) {
    const url = location.origin + '/lab/' + it.slug;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: it.title, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    if (await copy(url)) flash(b, true, 'شارك'); else window.prompt('انسخ الرابط', url);
  }

  /* ---------- الصور بالحجم الكامل ---------- */
  function lightbox(pics, i) {
    const img = mk('img'), title = mk('span', 'lb-title'), count = mk('span', 'lb-count'), cap = mk('figcaption', '', title, count), d = mk('dialog', 'lightbox', mk('figure', 'lb-fig', img, cap)); d.setAttribute('aria-label', 'عرض الصورة');
    const show = (n) => { i = (n + pics.length) % pics.length; const m = pics[i]; img.classList.remove('is-in'); img.onload = () => img.classList.add('is-in'); img.src = m.src; img.alt = m.title || ''; title.textContent = m.title || ''; count.textContent = pics.length > 1 ? i + 1 + ' / ' + pics.length : ''; cap.hidden = !m.title && pics.length < 2; };
    const x = mk('button', 'lb-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'إغلاق'); x.onclick = () => d.close(); d.prepend(x);
    if (pics.length > 1) for (const [cls, label, step, path] of [['lb-prev', 'الصورة السابقة', -1, 'M9 5l7 7-7 7'], ['lb-next', 'الصورة التالية', 1, 'M15 5l-7 7 7 7']]) { const b = mk('button', 'lb-nav ' + cls, svg(path)); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = () => show(i + step); d.append(b); }
    let sx = 0; d.addEventListener('pointerdown', (e) => { sx = e.clientX; }); d.addEventListener('pointerup', (e) => { const dx = e.clientX - sx; if (pics.length > 1 && Math.abs(dx) > 50) show(i + (dx > 0 ? 1 : -1)); });
    d.addEventListener('keydown', (e) => { if (pics.length > 1 && e.key === 'ArrowLeft') show(i + 1); if (pics.length > 1 && e.key === 'ArrowRight') show(i - 1); });
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); d.addEventListener('close', () => d.remove()); document.body.append(d); show(i); d.showModal();
  }

  /* ---------- اللعبة: الشاشة كلها، وزر الرجوع حق الجوال يطلّعك منها ---------- */
  let stage = null, plays = 0; const counted = new Set(), dead = new Set();
  function openGame(it) {
    if (stage) return;
    const frame = mk('iframe'); frame.name = 'lab:' + it.slug; frame.title = it.title;
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-pointer-lock allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-orientation-lock');
    frame.allow = 'fullscreen; gamepad; autoplay; accelerometer; gyroscope; camera; microphone; clipboard-write; screen-wake-lock';
    const wait = mk('div', 'play-wait', mk('p', '', 'ثواني وتفتح')), bar = mk('div', 'play-bar', mk('b', '', it.title)), d = mk('dialog', 'play', bar, mk('div', 'play-box', wait, frame)); d.setAttribute('aria-label', it.title);
    if (frame.requestFullscreen) { const f = btn('play-b', 'full', '', () => frame.requestFullscreen().then(() => frame.focus()).catch(() => {})); f.setAttribute('aria-label', 'شاشة كاملة'); f.title = 'شاشة كاملة'; bar.append(f); }
    // الموقع اللي داخل الإطار يزيد صفحاته في نفس سجل المتصفح، فالرجوع خطوة ما يكفي يطلّع منه:
    // navigation.back يرجع خطوة من صفحتنا نحن. ولو ما هو موجود أو ما رد، نقفل على طول ونتخطى السجل الباقي (dead)
    const quit = () => { if (!stage || stage.d !== d) return; if (history.state && history.state.lab) dead.add(history.state.lab); history.replaceState(null, '', location.pathname); shut(); };
    const leave = () => {
      if (!history.state || !history.state.lab) return quit();
      if (window.navigation && navigation.canGoBack) { const r = navigation.back(); for (const k of ['committed', 'finished']) if (r && r[k]) r[k].catch(() => {}); setTimeout(quit, 350); } else if (history.length === stage.len) { history.back(); setTimeout(quit, 350); } else quit();
    };
    const x = btn('play-b', 'close', '', leave); x.setAttribute('aria-label', 'اطلع من ' + it.title); x.title = 'اطلع'; bar.append(x);
    d.addEventListener('cancel', (e) => { e.preventDefault(); leave(); });
    // اللعبة نفسها تقول وصلت (play.js). لو ما قالت: رسالة وزر، بدل شاشة فاضية
    let slow; const ready = (e) => { if (e.source !== frame.contentWindow || e.data !== 'lab:ready') return; clearTimeout(slow); if (wait.isConnected) { wait.remove(); frame.focus(); } };
    const sorry = () => { if (!wait.isConnected || !stage) return; const b = btn('btn btn-primary', '', 'جرّب مرة ثانية', go); wait.replaceChildren(mk('b', '', 'ما فتحت'), mk('p', '', 'تأكد من النت وجرّب مرة ثانية.'), b); b.focus(); };
    const go = () => { wait.replaceChildren(mk('p', '', 'ثواني وتفتح')); clearTimeout(slow); slow = setTimeout(sorry, 25000); frame.src = PLAY + it.play + '/'; };
    frame.addEventListener('load', () => { if (wait.isConnected) { clearTimeout(slow); slow = setTimeout(sorry, 1500); } });
    const last = document.activeElement; go(); document.body.append(d); d.showModal(); document.documentElement.classList.add('is-playing');
    addEventListener('message', ready); stage = { d, last, len: history.length, off: () => { clearTimeout(slow); removeEventListener('message', ready); } };
    if (!counted.has(it.slug)) { counted.add(it.slug); post({ action: 'lab_play', slug: it.slug }).catch(() => {}); }
  }
  function shut() { if (!stage) return; const { d, last, off } = stage; stage = null; off(); d.close(); d.remove(); document.documentElement.classList.remove('is-playing'); const to = last && last.getClientRects().length && last !== document.body ? last : document.querySelector('#lab-one:not([hidden]) .lab-acts .btn'); if (to) to.focus({ preventScroll: true }); }
  function start(it) { history.pushState({ lab: ++plays + '-' + Date.now() }, '', '/lab/' + it.slug + '#play'); openGame(it); }

  /* ---------- صفحة التجربة ---------- */
  // النص كما كتبه راكان: كل سطر فاضي فقرة، والروابط تنضغط
  function rich(text) {
    return text.split(/\n{2,}/).map((para) => { const p = mk('p'); para.split(/(https:\/\/[^\s<>"]+)/).forEach((s, i) => { if (i % 2 && web(s)) { const a = mk('a', '', s.replace(/^https:\/\/(www\.)?/, '')); a.href = s; a.target = '_blank'; a.rel = 'noopener'; a.dir = 'ltr'; p.append(a); } else p.append(s); }); return p; });
  }
  const part = (title, ...kids) => mk('section', 'lab-part', mk('h2', '', title), ...kids);
  function clip(it, m) {
    const v = mk('video'); v.controls = true; v.playsInline = true; v.preload = 'metadata'; if (it.kind === 'video' && it.cover && safe(it.cover.src)) v.poster = it.cover.src;
    if (m.w && m.h) v.style.aspectRatio = m.w + ' / ' + m.h; if (m.title) v.setAttribute('aria-label', m.title); v.src = m.src;
    return mk('figure', m.h > m.w ? 'is-tall' : '', v, m.title ? mk('figcaption', '', m.title) : null);
  }
  function photo(it, pics, i) {
    const m = pics[i], im = mk('img'); im.loading = 'lazy'; im.alt = m.title || it.title; if (m.w && m.h) { im.width = m.w; im.height = m.h; } im.src = m.src;
    const b = mk('button', '', im); b.type = 'button'; b.setAttribute('aria-label', 'كبّر الصورة' + (m.title ? ': ' + m.title : '')); b.onclick = () => lightbox(pics, i); return mk('figure', '', b, m.title ? mk('figcaption', '', m.title) : null);
  }
  function promptBox(it, p) {
    const pre = mk('pre', '', p.text); pre.dir = 'auto'; pre.tabIndex = 0; const c = btn('btn btn-sm', '', 'انسخ', async () => flash(c, await copy(p.text, pre), 'انسخ')); c.setAttribute('aria-label', 'انسخ البرومبت');
    return mk('div', 'lab-prompt', mk('div', 'lab-prompt-h', mk('h3', '', p.title || it.title), c), pre);
  }
  function fileRow(f) {
    const a = mk('a', 'btn btn-sm', svg(ICON.down), mk('span', '', 'نزّل')); a.href = f.src + '?download=' + encodeURIComponent(f.name); a.setAttribute('aria-label', 'نزّل ' + f.name); const n = mk('b', '', f.name); n.dir = 'auto';
    return mk('li', '', mk('span', '', n, mk('small', '', size(f.size))), a);
  }
  function one(it) {
    const back = mk('a', 'lab-back', svg(ICON.back), mk('span', '', 'كل التجارب')); back.href = '/lab';
    const acts = mk('div', 'lab-acts'), media = (it.media || []).filter((m) => safe(m.src)), pics = media.filter((m) => m.type === 'image'), vids = media.filter((m) => m.type === 'video'), files = (it.files || []).filter((f) => safe(f.src)), prompts = it.prompts || [];
    if (canPlay(it)) acts.append(btn('btn btn-primary btn-big', 'play', playWord(it), () => start(it)));
    if (web(it.url)) { const a = mk('a', 'btn' + (canPlay(it) ? '' : ' btn-primary'), svg(ICON.out), mk('span', '', canPlay(it) ? 'الرابط' : it.kind === 'game' ? 'افتح اللعبة' : it.kind === 'video' ? 'شوف المقطع' : 'افتح الرابط')); a.href = it.url; a.target = '_blank'; a.rel = 'noopener'; acts.append(a); }
    const s = btn('btn', 'share', 'شارك', () => share(it, s)); acts.append(s);
    let hero = null;
    if (canPlay(it)) { hero = btn('lab-hero', '', '', () => start(it)); hero.setAttribute('aria-label', playWord(it) + ': ' + it.title); hero.append(cover(it, true), mk('span', 'lab-hero-go', svg(ICON.play))); }
    else if (it.kind !== 'video' && it.kind !== 'image' && it.cover && safe(it.cover.src)) hero = mk('div', 'lab-hero', cover(it, true));
    const facts = [kind(it)[0], when(it.created_at), ...(it.tools || [])].filter(Boolean).map((t) => mk('li', '', t));
    const say = mk('div', 'lab-say', back, mk('h1', '', it.title), it.summary ? mk('p', 'lab-sum', it.summary) : null, acts, mk('ul', 'lab-facts', ...facts));
    const grid = (list, one1) => mk('div', 'lab-media' + (list.length === 1 ? ' is-one' : ''), ...list.map(one1));
    const parts = {
      body: it.body ? part('عن التجربة', ...rich(it.body)) : null,
      video: vids.length ? part(vids.length > 1 ? 'المقاطع' : 'المقطع', grid(vids, (m) => clip(it, m))) : null,
      image: pics.length ? part(pics.length > 1 ? 'الصور' : 'الصورة', grid(pics, (m, i) => photo(it, pics, i))) : null,
      prompt: prompts.length ? part(prompts.length > 1 ? 'البرومبتات' : 'البرومبت', ...prompts.map((p) => promptBox(it, p))) : null,
      file: files.length ? part(files.length > 1 ? 'الملفات' : 'الملف', mk('ul', 'lab-files', ...files.map(fileRow))) : null,
    };
    // نوع التجربة يطلع أول: البرومبت أول شي في تجربة البرومبت، والمقطع أول شي في المقطع
    const order = [...new Set([parts[it.kind] !== undefined ? it.kind : 'body', 'body', 'video', 'image', 'prompt', 'file'])];
    $('lab-one').replaceChildren(mk('header', 'lab-head' + (hero ? '' : ' is-solo'), say, hero), ...order.map((k) => parts[k]).filter(Boolean));
  }

  /* ---------- القائمة والتنقل ---------- */
  let items = null, pick = 'all';
  const TITLE = document.title, slugOf = () => (location.pathname.match(/^\/lab\/(.*[^/])\/*$/) || [])[1]?.toLowerCase();
  function list() {
    const kinds = Object.keys(KIND).filter((k) => items.some((x) => x.kind === k)), chips = $('lab-chips'), g = $('lab-grid'); if (!kinds.includes(pick)) pick = 'all';
    chips.hidden = kinds.length < 2;
    chips.replaceChildren(...['all', ...kinds].map((k) => { const b = btn('filter-btn', '', k === 'all' ? 'الكل' : KIND[k][1], () => { pick = k; list(); chips.querySelector('[aria-pressed="true"]').focus(); }); b.setAttribute('aria-pressed', String(k === pick)); return b; }));
    g.removeAttribute('aria-busy'); g.replaceChildren(...items.filter((x) => pick === 'all' || x.kind === pick).map((x) => card(x))); $('lab-empty').hidden = items.length > 0; g.hidden = !items.length;
  }
  function route(top) {
    const slug = slugOf(), it = slug && items.find((x) => x.slug === slug), box = $('lab-one'); $('lab-home').hidden = !!slug; box.hidden = !slug;
    if (!slug) { document.title = TITLE; list(); }
    else if (!it) { const back = mk('a', 'btn btn-primary', 'كل التجارب'); back.href = '/lab'; box.dataset.slug = ''; box.replaceChildren(mk('div', 'lab-note', mk('b', '', 'التجربة هذي مو موجودة'), mk('p', '', 'يمكن انشالت أو تغيّر رابطها.'), back)); }
    else { document.title = it.title + ': تجاربي، هوجاس ستوديو'; if (box.dataset.slug !== slug) { one(it); box.dataset.slug = slug; } }
    if (top) scrollTo({ top: 0, behavior: 'instant' });
    if (!it || !canPlay(it)) return shut();
    // جاي من /play/<slug> أو من رابط فيه #play: نحط صفحة التجربة تحتها عشان زر الرجوع يوديه لها
    const mine = history.state && history.state.lab;
    if (new URLSearchParams(location.search).has('play') || (location.hash === '#play' && !mine)) { history.replaceState(null, '', '/lab/' + slug); start(it); }
    else if (location.hash === '#play') openGame(it); else shut();
  }
  // التنقل بين القائمة والتجربة بدون تحميل الصفحة من جديد
  app.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="/lab"]'); if (!a || !items || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault();
    const u = new URL(a.href), it = u.hash === '#play' && items.find((x) => '/lab/' + x.slug === u.pathname);
    history.pushState(null, '', u.pathname); route(true); if (it) start(it);
  });
  addEventListener('popstate', () => { if (!items) return; if (location.hash === '#play' && history.state && dead.has(history.state.lab)) return history.back(); const was = !!stage; route(false); if (!was && !stage) scrollTo({ top: 0, behavior: 'instant' }); });
  async function load() { $('lab-error').hidden = true; if (slugOf()) $('lab-home').hidden = true; try { items = await get(); } catch (e) { $('lab-error').hidden = false; $('lab-grid').hidden = true; return; } route(false); }
  $('lab-retry').addEventListener('click', () => { $('lab-grid').hidden = false; load(); });
  load();
})();
