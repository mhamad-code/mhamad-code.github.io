// كل شي عن الـAI (hojas.store/ai): تغريدات صاحب الموقع من feed-api. الزوار يردّون ويعجبون بس، بدون دخول.
(() => {
  const app = document.getElementById('feed-app');
  if (!app) return;
  const API = app.dataset.api;
  const $ = (id) => document.getElementById(id);
  const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* ممنوع: عادي */ } },
  };
  const token = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
  const call = async (body) => {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.ok) throw new Error(j.message || 'صار خطأ. جرّب مرة ثانية.');
    return j;
  };

  // الإعجاب: نفس توكن المتصفح اللي في أفكار المتابعين، والتغريدات اللي أعجبتك محفوظة عندك
  let voter = store.get('hojas-voter');
  if (!voter || !/^[a-f0-9]{32}$/.test(voter)) { voter = token(); store.set('hojas-voter', voter); }
  let liked;
  try { liked = new Set(JSON.parse(store.get('hojas-feed-likes') || '[]').filter(Number.isFinite)); } catch (e) { liked = new Set(); }
  const saveLiked = () => store.set('hojas-feed-likes', JSON.stringify([...liked]));

  const MOTION = true;
  const DATE = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
  const when = (s) => { try { return DATE.format(new Date(s)); } catch (e) { return ''; } };
  const plural = (n) => (n === 0 ? 'رد' : n === 1 ? 'رد واحد' : n === 2 ? 'ردّين' : n <= 10 ? n + ' ردود' : n + ' رد');
  // الصور من الموقع نفسه أو من حاوية صور الموقع بس
  const SAFE_SRC = /^(\/assets\/ai\/[A-Za-z0-9/_-]+\.(webp|png|jpe?g)|https:\/\/vcndtxyawdqreumhtgqj\.supabase\.co\/storage\/v1\/object\/public\/learn-media\/[0-9a-f]{24}\.(webp|png|jpe?g))$/;
  const SHOWN = 6; // أول كم صورة تطلع، والباقي بزر
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8.1 3.6 4.5 7.2 4.5c2 0 3.4 1.1 4.8 2.8 1.4-1.7 2.8-2.8 4.8-2.8 3.6 0 5.7 3.6 4.5 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
  const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10H9.5L5 19.5v-4H4z"/></svg>';
  const LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';
  const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/></svg>';

  // ---------- النسخ ----------
  function copyChip(text) {
    const b = mk('button', 'copy-chip');
    b.type = 'button';
    b.setAttribute('aria-label', 'انسخ: ' + text);
    const code = mk('code', null, text); code.dir = 'ltr';
    const state = mk('span', 'copy-state', 'انسخ');
    b.append(code, state);
    let t = 0;
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); }
      catch (e) {
        const r = document.createRange(); r.selectNodeContents(code);
        const s = getSelection(); s.removeAllRanges(); s.addRange(r);
        try { document.execCommand('copy'); } catch (err) { /* يبقى محدد عشان ينسخه بيده */ }
      }
      b.classList.add('is-copied'); state.textContent = 'انتسخ';
      clearTimeout(t); t = setTimeout(() => { b.classList.remove('is-copied'); state.textContent = 'انسخ'; }, 1600);
    });
    return b;
  }

  // ---------- مشاركة الرابط: على الجوال تفتح قائمة المشاركة، وعلى الكمبيوتر تنسخ الرابط ----------
  function shareBtn(hash, title) {
    const b = mk('button', 'idea-cbtn share-btn');
    b.type = 'button';
    b.innerHTML = LINK;
    const label = mk('span', null, 'شارك');
    label.setAttribute('aria-live', 'polite');
    b.append(label);
    let t = 0;
    b.addEventListener('click', async () => {
      const url = location.origin + location.pathname + hash;
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({ title, url }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; }
      }
      try { await navigator.clipboard.writeText(url); }
      catch (e) { window.prompt('انسخ الرابط', url); return; }
      b.classList.add('is-copied'); label.textContent = 'انتسخ الرابط';
      clearTimeout(t); t = setTimeout(() => { b.classList.remove('is-copied'); label.textContent = 'شارك'; }, 1800);
    });
    return b;
  }

  // ---------- عرض الصورة مكبّرة ----------
  const lb = $('lightbox');
  let lbItems = []; let lbAt = 0; let lbBack = null;
  function lbShow(i) {
    lb.dataset.dir = !lb.open || i === lbAt ? '' : i > lbAt ? 'next' : 'prev'; // الصورة تدخل من جهة التنقل
    lbAt = (i + lbItems.length) % lbItems.length;
    const m = lbItems[lbAt];
    const img = $('lb-img');
    img.classList.remove('is-in');
    img.onload = () => img.classList.add('is-in');
    img.src = m.src; img.alt = m.title || 'صورة من التغريدة';
    if (m.w && m.h) { img.width = m.w; img.height = m.h; }
    if (img.complete) requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add('is-in')));
    $('lb-title').textContent = m.title || '';
    $('lb-copy').replaceChildren(...(m.copy ? [copyChip(m.copy)] : []));
    $('lb-count').textContent = lbItems.length > 1 ? (lbAt + 1) + ' / ' + lbItems.length : '';
    $('lb-prev').hidden = $('lb-next').hidden = lbItems.length < 2;
  }
  function lbOpen(items, i, back) {
    if (!lb.showModal) { window.open(items[i].src, '_blank', 'noopener'); return; }
    lbItems = items; lbBack = back;
    lbShow(i);
    lb.showModal();
  }
  $('lb-x').addEventListener('click', () => lb.close());
  $('lb-prev').addEventListener('click', () => lbShow(lbAt - 1));
  $('lb-next').addEventListener('click', () => lbShow(lbAt + 1));
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); }); // الضغط خارج الصورة
  lb.addEventListener('close', () => { if (lbBack) lbBack.focus(); });
  // الصفحة من اليمين لليسار: السهم اليسار = التالية
  lb.addEventListener('keydown', (e) => {
    if (lbItems.length < 2) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); lbShow(lbAt + 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); lbShow(lbAt - 1); }
  });
  // السحب بالإصبع: اسحب يمين للصورة التالية ويسار للي قبلها (الصفحة من اليمين لليسار)
  let lbX = null;
  lb.addEventListener('pointerdown', (e) => { lbX = e.pointerType === 'mouse' || e.target.closest('button') ? null : e.clientX; });
  lb.addEventListener('pointerup', (e) => {
    if (lbX === null || lbItems.length < 2) return;
    const dx = e.clientX - lbX; lbX = null;
    if (Math.abs(dx) > 48) lbShow(lbAt + (dx > 0 ? 1 : -1));
  });
  lb.addEventListener('pointercancel', () => { lbX = null; });

  // ---------- ظهور الصور بالتدريج لما توصلها ----------
  let ioState = 'wait'; // wait: ما ردّ المراقب للحين، ok: شغّال، off: ما اشتغل فالصور تطلع بدون حركة
  const io = MOTION && 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    if (ioState === 'wait') ioState = 'ok';
    let n = 0;
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      en.target.style.setProperty('--d', Math.min(n++, 8) * 60 + 'ms');
      en.target.classList.add('in');
      io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  let ioTimer = 0;
  const reveal = (el) => {
    if (!io || ioState === 'off') return;
    el.classList.add('reveal'); io.observe(el);
    // المراقب يرد أول مرة على طول. لو ما رد، ما نخلي الصور مخفية
    if (ioState === 'wait' && !ioTimer) ioTimer = setTimeout(() => {
      if (ioState !== 'wait') return;
      ioState = 'off'; io.disconnect();
      document.querySelectorAll('.reveal:not(.in)').forEach((x) => x.classList.add('in'));
    }, 1500);
  };

  // ---------- المعرض ----------
  function gallery(media) {
    const pics = media.filter((m) => m && typeof m.src === 'string' && SAFE_SRC.test(m.src));
    const codes = media.filter((m) => m && !m.src && m.copy);
    const box = mk('div', 'post-media');
    if (pics.length) {
      const ul = mk('ul', 'gal' + (pics.length === 1 ? ' gal-one' : ''));
      const extra = [];
      pics.forEach((m, i) => {
        const li = mk('li', 'gal-item');
        const open = mk('button', 'gal-open');
        open.type = 'button';
        open.setAttribute('aria-label', 'كبّر الصورة' + (m.title ? ': ' + m.title : ''));
        const img = mk('img');
        img.loading = 'lazy'; img.decoding = 'async';
        img.alt = m.title || 'صورة من التغريدة';
        if (m.w && m.h) { img.width = m.w; img.height = m.h; }
        img.src = m.src;
        open.append(img);
        open.addEventListener('click', () => lbOpen(pics, i, open));
        li.append(open);
        if (m.title || m.copy) {
          const cap = mk('div', 'gal-cap');
          if (m.title) { const t = mk('span', 'gal-title', m.title); t.dir = 'auto'; cap.append(t); }
          if (m.copy) cap.append(copyChip(m.copy));
          li.append(cap);
        }
        if (pics.length > SHOWN + 1 && i >= SHOWN) { li.hidden = true; extra.push(li); }
        reveal(li);
        ul.append(li);
      });
      box.append(ul);
      if (extra.length) {
        const more = mk('button', 'btn btn-line gal-more', 'اعرض الباقي (' + extra.length + ')');
        more.type = 'button';
        more.addEventListener('click', () => {
          extra.forEach((li) => { li.hidden = false; });
          more.remove();
          const first = extra[0].querySelector('button'); if (first) first.focus({ preventScroll: true });
        });
        box.append(more);
      }
    }
    if (codes.length) {
      const wrap = mk('div', 'gal-codes');
      if (pics.length) wrap.append(mk('p', 'gal-codes-h', 'وهذي بدون صورة:'));
      const ul = mk('ul');
      codes.forEach((m) => {
        const li = mk('li');
        if (m.title) { const t = mk('span', 'gal-title', m.title); t.dir = 'auto'; li.append(t); }
        li.append(copyChip(m.copy));
        ul.append(li);
      });
      wrap.append(ul);
      box.append(wrap);
    }
    return box.childNodes.length ? box : null;
  }

  // نص التغريدة: الروابط https تصير روابط، وأسماء الحسابات (@name) تبقى مرتبة وسط العربي، والباقي نص عادي
  function bodyNode(text) {
    const p = mk('div', 'post-body');
    p.dir = 'auto';
    String(text).split(/(https:\/\/[^\s<>"']+|@[A-Za-z0-9_]{1,30})/g).forEach((part, i) => {
      if (!(i % 2)) { if (part) p.append(part); return; }
      if (part[0] === '@') { const h = mk('bdi', null, part); h.dir = 'ltr'; p.append(h); return; }
      const a = mk('a', null, part); a.href = part; a.target = '_blank'; a.rel = 'noopener'; a.dir = 'ltr'; p.append(a);
    });
    return p;
  }

  // ---------- التغريدة ----------
  function replyNode(c) {
    const li = mk('li', 'idea-cmt');
    const head = mk('p', 'idea-cmt-head');
    head.append(mk('b', null, c.name), mk('time', null, when(c.created_at)));
    li.append(head, mk('p', 'idea-cmt-body', c.body));
    return li;
  }

  function post(p) {
    const li = mk('li', 'post idea-card' + (p.pinned ? ' is-pinned' : ''));
    li.id = 'post-' + p.id;
    if (p.pinned) { const pin = mk('p', 'post-pin'); pin.innerHTML = PIN; pin.append('مثبّتة'); li.append(pin); }
    const head = mk('div', 'post-head');
    const av = mk('img', 'post-avatar'); av.src = '/assets/favicon.svg'; av.alt = ''; av.width = 44; av.height = 44;
    const who = mk('div', 'post-who');
    const handle = mk('span', 'post-handle', '@qaf_of'); handle.dir = 'ltr';
    who.append(mk('b', null, 'راكان'), handle);
    const date = mk('time', 'post-date', when(p.created_at)); date.dateTime = p.created_at;
    head.append(av, who, date);
    li.append(head, bodyNode(p.body));
    const g = gallery(Array.isArray(p.media) ? p.media : []);
    if (g) li.append(g);

    const bar = mk('div', 'idea-bar');
    const like = mk('button', 'idea-like');
    like.type = 'button';
    like.innerHTML = HEART;
    like.append(mk('span', 'idea-n', String(p.likes)));
    paintLike(p, like, liked.has(p.id));
    like.addEventListener('click', () => toggleLike(p, like));

    const cid = 'rp-' + p.id;
    const rbtn = mk('button', 'idea-cbtn');
    rbtn.type = 'button';
    rbtn.setAttribute('aria-expanded', 'false');
    rbtn.setAttribute('aria-controls', cid);
    rbtn.innerHTML = BUBBLE;
    rbtn.append(mk('span', null, plural(p.replies.length)));
    bar.append(like, rbtn, shareBtn('#post-' + p.id, 'كل شي عن الـAI: هوجاس ستوديو'));

    const box = mk('div', 'idea-cmts');
    box.id = cid; box.hidden = true;
    const list = mk('ol', 'idea-cmt-list');
    p.replies.forEach((c) => list.append(replyNode(c)));
    box.append(list, replyForm(p, list, rbtn));
    rbtn.addEventListener('click', () => {
      box.hidden = !box.hidden;
      rbtn.setAttribute('aria-expanded', String(!box.hidden));
      if (!box.hidden) { const f = box.querySelector(store.get('hojas-idea-name') ? 'textarea' : 'input'); if (f) f.focus(); }
    });
    li.append(bar, box);
    return li;
  }

  function replyForm(p, list, rbtn) {
    const f = mk('form', 'idea-cmt-form');
    f.noValidate = true;
    const n = mk('input'); n.name = 'name'; n.maxLength = 40; n.autocomplete = 'name'; n.placeholder = 'اسمك'; n.setAttribute('aria-label', 'اسمك');
    n.value = store.get('hojas-idea-name') || '';
    const t = mk('textarea'); t.name = 'body'; t.maxLength = 500; t.rows = 2; t.placeholder = 'اكتب ردك'; t.setAttribute('aria-label', 'ردك');
    const hp = mk('input'); hp.name = 'website'; hp.tabIndex = -1; hp.autocomplete = 'off'; hp.className = 'hp'; hp.setAttribute('aria-hidden', 'true');
    const send = mk('button', 'btn btn-line', 'رد'); send.type = 'submit';
    const st = mk('p', 'idea-status'); st.setAttribute('role', 'status');
    const row = mk('div', 'idea-cmt-row'); row.append(send, st);
    f.append(n, t, hp, row);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      st.textContent = '';
      if (!n.value.trim()) { st.textContent = 'اكتب اسمك.'; n.focus(); return; }
      if (!t.value.trim()) { st.textContent = 'اكتب ردك.'; t.focus(); return; }
      send.disabled = true;
      try {
        const r = await call({ action: 'reply', post: p.id, name: n.value, body: t.value, website: hp.value });
        store.set('hojas-idea-name', n.value.trim());
        if (r.reply) { p.replies.push(r.reply); list.append(replyNode(r.reply)); }
        rbtn.lastChild.textContent = plural(p.replies.length);
        t.value = '';
        st.textContent = 'انضاف ردك.';
      } catch (err) { st.textContent = err.message; }
      send.disabled = false;
    });
    return f;
  }

  async function toggleLike(p, btn) {
    const on = !liked.has(p.id);
    const before = p.likes; // يتغير على طول، ويرجع لو فشل
    p.likes += on ? 1 : -1;
    on ? liked.add(p.id) : liked.delete(p.id);
    paintLike(p, btn, on);
    if (on && MOTION) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
    btn.disabled = true;
    try {
      const r = await call({ action: 'like', post: p.id, voter, on });
      p.likes = r.likes;
      saveLiked();
    } catch (e) {
      p.likes = before;
      on ? liked.delete(p.id) : liked.add(p.id);
      btn.title = e.message; // يطلع لما يمر عليه، وقارئ الشاشة يقراه من الحالة تحت
      let note = btn.parentElement.querySelector('.like-note');
      if (!note) { note = mk('span', 'like-note idea-status'); note.setAttribute('role', 'status'); btn.parentElement.append(note); }
      note.textContent = e.message;
      setTimeout(() => { note.textContent = ''; }, 4000);
    }
    paintLike(p, btn, liked.has(p.id));
    btn.disabled = false;
  }
  function paintLike(p, btn, on) {
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', (on ? 'ألغِ الإعجاب' : 'أعجبتني') + '، ' + Math.max(0, p.likes) + ' إعجاب');
    btn.querySelector('.idea-n').textContent = String(Math.max(0, p.likes));
  }

  async function load() {
    const list = $('feed');
    try {
      const r = await call({ action: 'list' });
      const posts = (r.posts || []).map((p) => ({ ...p, replies: p.replies || [] }));
      list.replaceChildren(...posts.map(post));
      $('feed-empty').hidden = posts.length > 0;
      if (/^#post-\d+$/.test(location.hash)) { const el = document.querySelector(location.hash); if (el) { el.classList.add('is-target'); el.scrollIntoView({ block: 'start' }); } }
    } catch (e) {
      $('feed-error').hidden = false;
      list.replaceChildren();
    }
    list.removeAttribute('aria-busy');
  }
  load();
})();
