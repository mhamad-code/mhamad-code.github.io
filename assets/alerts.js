/* نظام التنبيهات: نفس نافذة التحديث الأصلية (.upd) وبنفس التصميم والحركة والإغلاق.
   المحتوى من data/alerts.json فقط. التنبيه المنتهي لا يظهر، والمغلق لا يتكرر (localStorage).
   الحقول: id, title, text, kicker, image, imageAlt, url, urlLabel, note, expires (YYYY-MM-DD), active. */
(() => {
  const D = window.SiteData;
  if (!D) return;
  const MEM = 'site-alerts-seen';

  const readSeen = () => { try { const a = JSON.parse(localStorage.getItem(MEM) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const writeSeen = (id) => { try { const a = readSeen(); if (!a.includes(id)) { a.push(id); localStorage.setItem(MEM, JSON.stringify(a)); } } catch (e) { /* التخزين ممنوع */ } };
  const today = () => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date()); } catch (e) { return new Date().toISOString().slice(0, 10); } };
  const isLive = (a) => !!(a && a.id && a.title && a.active !== false && (!a.expires || String(a.expires) >= today()));
  const PREVIEW = new URLSearchParams(location.search).has('alert'); // ?alert لعرض التنبيه بدون تسجيله مقروءاً

  function show(n) {
    const d = document.createElement('div');
    d.className = 'upd';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-labelledby', 'upd-t');
    d.dataset.alert = n.id;

    const img = D.safeUrl(n.image);
    const url = D.safeUrl(n.url);
    const ext = /^https?:\/\//i.test(url) ? ' target="_blank" rel="noopener"' : '';
    const kicker = n.kicker || (n.kicker === '' ? '' : 'تنبيه');
    const imgHtml = img ? `<img src="${D.esc(img)}" alt="${D.esc(n.imageAlt || '')}"${n.imageWidth ? ` width="${Number(n.imageWidth)}"` : ''}${n.imageHeight ? ` height="${Number(n.imageHeight)}"` : ''}>` : '';
    const kickerHtml = kicker ? `<p class="upd-k">${D.esc(kicker)}</p>` : '';
    const textHtml = n.text ? `<p>${D.esc(n.text)}</p>` : '';
    const acts = [];
    if (url) acts.push(`<a class="btn btn-primary" href="${D.esc(url)}"${ext}>${D.esc(n.urlLabel || 'شاهد')}</a>`);
    acts.push(`<button class="btn ${url ? 'btn-ghost' : 'btn-primary'}" type="button" data-alert-close>${D.esc(n.closeLabel || (url ? 'لاحقاً' : 'تمام'))}</button>`);
    const noteHtml = n.note ? `<p class="upd-note">${D.esc(n.note)}</p>` : '';

    d.innerHTML = '<div class="upd-card"><button class="upd-x" type="button" aria-label="إغلاق">×</button>'
      + imgHtml
      + '<div class="upd-body">' + kickerHtml + '<h2 id="upd-t">' + D.esc(n.title) + '</h2>' + textHtml
      + '<div class="upd-acts">' + acts.join('') + '</div>' + noteHtml + '</div></div>';

    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      if (!PREVIEW) writeSeen(n.id);
      d.remove();
      document.removeEventListener('keydown', esc);
    };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.closest('.upd-x') || e.target.closest('[data-alert-close]') || e.target.closest('.upd-acts a')) close();
    });
    document.addEventListener('keydown', esc);
    document.body.appendChild(d);
    setTimeout(() => { const x = d.querySelector('.upd-x'); if (x) x.focus(); }, 50);
    d.dispatchEvent(new CustomEvent('site-alert', { bubbles: true, detail: n.id }));
  }

  async function start() {
    let list = [];
    try { list = (await D.loadAlerts()).filter(isLive); } catch (e) { return; }
    if (!list.length) return;
    const seen = PREVIEW ? [] : readSeen();
    const pick = () => list.find((a) => !seen.includes(a.id));
    const go = () => {
      if (document.visibilityState !== 'visible' || document.querySelector('dialog[open]')) { setTimeout(go, 1500); return; }
      const n = pick();
      if (n) show(n);
    };
    setTimeout(go, 700);
  }

  const later = window.requestIdleCallback || ((f) => setTimeout(f, 300));
  const run = () => later(() => start().catch(() => {}), { timeout: 2500 });
  if (document.readyState === 'complete') run(); else addEventListener('load', run, { once: true });
})();
