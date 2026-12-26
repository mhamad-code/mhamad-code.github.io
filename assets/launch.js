/* نافذة الإعلان في hojas.store. المحتوى من لوحة الأدمن في منصة الدورات (الإعلانات، «وين يطلع: hojas.store»):
   العنوان والوصف والزر والصورة أو المقطع والحجم وكم مرة تطلع. ما فيه إعلان شغّال؟ ما ينزل شي ولا يطلع شي.
   بدون صورة أو مقطع: ألواح الشعار الزجاجية تتحول من شعار إلى مقطع إلى موقع (glass.js). */
(() => {
  const URL0 = 'https://yrzuxyriytjleutfqhzc.supabase.co', KEY = 'sb_publishable_kkDJGddyt-2PRcqSPTzuhQ_XYDVHa6_', MEM = 'hojas-launch', LEARN = 'https://learn.hojas.store/';
  const rpc = (fn, body) => fetch(URL0 + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), keepalive: true });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const day = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());
  const seen = () => { try { return JSON.parse(localStorage.getItem(MEM) || 'null'); } catch (e) { return null; } };
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null)); return e; };
  const ICON = { close: 'M6 6l12 12M18 6L6 18', mute: 'M4 9.5v5h3.5L13 19V5L7.5 9.5zM17 9.5l5 5M22 9.5l-5 5', sound: 'M4 9.5v5h3.5L13 19V5L7.5 9.5zM16.5 9a4.2 4.2 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11' };
  const svg = (d) => { const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
  const button = (cls, label, icon, fn) => { const b = el('button', cls, svg(ICON[icon])); b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', fn); return b; };
  const load = (tag, attrs) => new Promise((ok, no) => { const e = document.createElement(tag); Object.assign(e, attrs); if (attrs.slabs) e.dataset.slabs = ''; e.onload = ok; e.onerror = no; document.head.append(e); });
  // الرابط: https بس، وصفحات المنصة (#/plans) تتكمل بعنوانها
  // ورابط المنصة يشيل رقم الإعلان، عشان نفس النافذة ما تطلع له مرة ثانية هناك
  const href = (n) => { const v = String(n.cta_url || ''), u = new URL(/^https:\/\//.test(v) ? v : /^#\//.test(v) ? LEARN + v : LEARN); if (u.origin + '/' === LEARN) u.searchParams.set('n', n.id + '.' + n.rev); return u.href; };
  const media = (m) => URL0 + '/storage/v1/object/public/ac-media/' + m.split('/').map(encodeURIComponent).join('/');

  function stage(n) {
    const box = el('div', 'lx-m');
    if (n.media) {
      if (n.media_w > 0 && n.media_h > 0) box.style.setProperty('--r', n.media_w + ' / ' + n.media_h);
      if (n.media_type !== 'video') { const i = el('img'); i.alt = ''; i.src = media(n.media); box.append(i); return box; }
      const v = el('video'); v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.preload = 'auto'; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.src = media(n.media);
      const b = button('lx-snd', 'شغّل الصوت', 'mute', () => { v.muted = !v.muted; if (!v.muted) v.currentTime = 0; v.play().catch(() => {}); b.setAttribute('aria-label', v.muted ? 'شغّل الصوت' : 'اكتم الصوت'); b.replaceChildren(svg(ICON[v.muted ? 'mute' : 'sound'])); });
      v.addEventListener('canplay', () => v.play().catch(() => {}), { once: true }); box.append(v, b); return box;
    }
    box.classList.add('lx-scene'); box.append(el('i'), el('i'), el('i'));
    (window.GLASS ? Promise.resolve() : load('script', { src: '/assets/glass.js', slabs: true })).then(() => { const g = box.isConnected && window.GLASS && window.GLASS.slabs(box, { dark: true, steps: [['logo', 2.2], ['time', 4.4], ['site', 3.6]] }); if (g) return g.ready.then(() => box.classList.add('on')); }).catch(() => {});
    return box;
  }
  const mark = (n, click) => { if (!n.test) rpc('ac_news_mark', { p_id: n.id, p_click: !!click }).catch(() => {}); };

  function popup(n) {
    const box = el('dialog', 'lx s-' + (/^(sm|md|lg|full)$/.test(n.size) ? n.size : 'md')); box.setAttribute('aria-labelledby', 'lx-t'); box.tabIndex = -1;
    const shut = () => { if (!box.open || box.classList.contains('out')) return; box.classList.add('out'); setTimeout(() => box.close(), calm ? 0 : 230); };
    const h = el('h2', '', n.title); h.id = 'lx-t';
    const body = el('div', 'lx-b', h, n.body ? el('p', '', n.body) : null);
    if (n.cta_label && n.cta_url) { const a = el('a', 'lx-go', n.cta_label); a.href = href(n); a.addEventListener('click', () => mark(n, true)); body.append(a); }
    else { const b = el('button', 'lx-go', n.cta_label || 'تمام'); b.type = 'button'; b.addEventListener('click', shut); body.append(b); }
    box.append(button('lx-x', 'إغلاق', 'close', shut), stage(n), body);
    box.addEventListener('click', (e) => { if (e.target === box) shut(); }); box.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
    box.addEventListener('close', () => { box.querySelectorAll('video').forEach((v) => { v.pause(); v.removeAttribute('src'); }); box.remove(); });
    document.body.append(box); box.showModal(); box.focus(); mark(n, false);   // التركيز على النافذة نفسها، مو على زر الإغلاق
  }
  function banner(n) {
    const pic = n.media && n.media_type !== 'video' ? el('img', 'lb-i') : el('span', 'lb-i lb-logo', el('i'), el('i'), el('i')); if (pic.tagName === 'IMG') { pic.src = media(n.media); pic.alt = ''; }
    const t = el('span', 'lb-t', el('b', '', n.title), n.body ? el('span', '', n.body) : null, n.cta_url && n.cta_label ? el('em', '', n.cta_label) : null), link = el(n.cta_url ? 'a' : 'div', 'lb-l', pic, t);
    let timer = 0; const box = el('div', 'lb', link), shut = () => { clearTimeout(timer); box.classList.remove('in'); setTimeout(() => box.remove(), 420); };
    if (n.cta_url) { link.href = href(n); link.addEventListener('click', () => mark(n, true)); }
    box.setAttribute('role', 'status'); box.append(button('lb-x', 'إغلاق الإشعار', 'close', shut));
    box.addEventListener('mouseenter', () => clearTimeout(timer)); box.addEventListener('mouseleave', () => { timer = setTimeout(shut, 4000); });
    document.body.append(box); requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('in'))); timer = setTimeout(shut, 9000); mark(n, false);
  }

  const say = (shown) => dispatchEvent(new CustomEvent('hs-launch', { detail: shown }));   // site.js: نافذة التحديث ما تطلع مع الإعلان
  async function start() {
    const test = new URLSearchParams(location.search).has('popup');   // ?popup يعرضها دايم بدون ما تنحسب
    const r = await rpc('ac_main_popup'); if (!r.ok) return false; const n = await r.json(); if (!n || !n.id) return false;
    const s = seen(); if (!test && s && s.id === n.id && s.rev === n.rev && (n.repeat === 'once' || (n.repeat === 'daily' && s.day === day()))) return false;
    n.test = test; await load('link', { rel: 'stylesheet', href: '/assets/launch.css' });
    const go = () => { if (document.visibilityState !== 'visible' || document.querySelector('dialog[open]') || /[?&]play=1|#play$/.test(location.search + location.hash)) { setTimeout(go, 1500); return; } if (!test) try { localStorage.setItem(MEM, JSON.stringify({ id: n.id, rev: n.rev, day: day() })); } catch (e) { /* التخزين ممنوع */ } (n.style === 'banner' ? banner : popup)(n); };
    setTimeout(go, 700); return true;
  }
  const later = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  const run = () => later(() => start().catch(() => false).then(say), { timeout: 2500 });
  if (document.readyState === 'complete') run(); else addEventListener('load', run, { once: true });
})();
