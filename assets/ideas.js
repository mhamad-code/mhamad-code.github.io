// أسئلة المتابعين وأفكارهم (hojas.store/ideas): الأفكار والإعجابات والتعليقات من ideas-api. بدون دخول.
(() => {
  const app = document.getElementById('ideas-app');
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
    if (!r.ok || !j.ok) { const e = new Error(j.message || 'صار خطأ. جرّب مرة ثانية.'); e.field = j.field; e.code = j.error; throw e; }
    return j;
  };

  // الإعجاب: توكن عشوائي لهالمتصفح، والأفكار اللي أعجبتك محفوظة عندك
  let voter = store.get('hojas-voter');
  if (!voter || !/^[a-f0-9]{32}$/.test(voter)) { voter = token(); store.set('hojas-voter', voter); }
  let liked;
  try { liked = new Set(JSON.parse(store.get('hojas-idea-likes') || '[]').filter(Number.isFinite)); } catch (e) { liked = new Set(); }
  const saveLiked = () => store.set('hojas-idea-likes', JSON.stringify([...liked]));

  const DATE = new Intl.DateTimeFormat('ar-SA-u-nu-latn-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
  const when = (s) => { try { return DATE.format(new Date(s)); } catch (e) { return ''; } };
  const plural = (n) => (n === 0 ? 'علّق' : n === 1 ? 'تعليق واحد' : n === 2 ? 'تعليقين' : n <= 10 ? n + ' تعليقات' : n + ' تعليق');
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.5 8.1 3.6 4.5 7.2 4.5c2 0 3.4 1.1 4.8 2.8 1.4-1.7 2.8-2.8 4.8-2.8 3.6 0 5.7 3.6 4.5 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
  const BUBBLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v10H9.5L5 19.5v-4H4z"/></svg>';
  const LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>';

  let items = [];
  let sort = 'top';
  let settings = { enabled: true, accepting: true };

  // ---------- رسم الأفكار ----------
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

  function commentNode(c) {
    const li = mk('li', 'idea-cmt');
    const head = mk('p', 'idea-cmt-head');
    head.append(mk('b', null, c.name), mk('time', null, when(c.created_at)));
    li.append(head, mk('p', 'idea-cmt-body', c.body));
    return li;
  }

  function card(it) {
    const li = mk('li', 'idea-card' + (it.chosen ? ' is-chosen' : ''));
    li.id = 'idea-' + it.id;
    const head = mk('div', 'idea-head');
    const av = mk('span', 'idea-avatar', (it.name.trim()[0] || '؟'));
    av.setAttribute('aria-hidden', 'true');
    const who = mk('div', 'idea-who');
    who.append(mk('b', 'idea-name', it.name), mk('time', 'idea-date', when(it.created_at)));
    head.append(av, who);
    if (it.chosen) {
      if (it.video_url) {
        const a = mk('a', 'idea-badge is-video', 'شوف المقطع');
        a.href = it.video_url; a.target = '_blank'; a.rel = 'noopener';
        head.append(a);
      } else head.append(mk('span', 'idea-badge', 'اخترته، بنزّل عنه مقطع'));
    }
    const body = mk('p', 'idea-body', it.body);
    body.dir = 'auto';

    const bar = mk('div', 'idea-bar');
    const like = mk('button', 'idea-like');
    like.type = 'button';
    const on = liked.has(it.id);
    like.setAttribute('aria-pressed', String(on));
    like.setAttribute('aria-label', (on ? 'ألغِ الإعجاب' : 'أعجبتني') + '، ' + it.likes + ' إعجاب');
    like.innerHTML = HEART;
    like.append(mk('span', 'idea-n', String(it.likes)));
    like.addEventListener('click', () => toggleLike(it, like));

    const cid = 'cm-' + it.id;
    const cbtn = mk('button', 'idea-cbtn');
    cbtn.type = 'button';
    cbtn.setAttribute('aria-expanded', 'false');
    cbtn.setAttribute('aria-controls', cid);
    cbtn.innerHTML = BUBBLE;
    cbtn.append(mk('span', null, plural(it.comments.length)));
    bar.append(like, cbtn, shareBtn('#idea-' + it.id, 'أسئلة المتابعين وأفكارهم: هوجاس ستوديو'));

    const box = mk('div', 'idea-cmts');
    box.id = cid; box.hidden = true;
    const list = mk('ol', 'idea-cmt-list');
    it.comments.forEach((c) => list.append(commentNode(c)));
    box.append(list, commentForm(it, list, cbtn));
    cbtn.addEventListener('click', () => {
      box.hidden = !box.hidden;
      cbtn.setAttribute('aria-expanded', String(!box.hidden));
      if (!box.hidden) { const f = box.querySelector(store.get('hojas-idea-name') ? 'textarea' : 'input'); if (f) f.focus(); }
    });

    li.append(head, body, bar, box);
    return li;
  }

  function commentForm(it, list, cbtn) {
    const f = mk('form', 'idea-cmt-form');
    f.noValidate = true;
    const n = mk('input'); n.name = 'name'; n.maxLength = 40; n.autocomplete = 'name'; n.placeholder = 'اسمك'; n.setAttribute('aria-label', 'اسمك');
    n.value = store.get('hojas-idea-name') || '';
    const t = mk('textarea'); t.name = 'body'; t.maxLength = 500; t.rows = 2; t.placeholder = 'اكتب تعليقك'; t.setAttribute('aria-label', 'تعليقك');
    const hp = mk('input'); hp.name = 'website'; hp.tabIndex = -1; hp.autocomplete = 'off'; hp.className = 'hp'; hp.setAttribute('aria-hidden', 'true');
    const send = mk('button', 'btn btn-line', 'علّق'); send.type = 'submit';
    const st = mk('p', 'idea-status'); st.setAttribute('role', 'status');
    const row = mk('div', 'idea-cmt-row'); row.append(send, st);
    f.append(n, t, hp, row);
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      st.textContent = '';
      if (!n.value.trim()) { st.textContent = 'اكتب اسمك.'; n.focus(); return; }
      if (!t.value.trim()) { st.textContent = 'اكتب تعليقك.'; t.focus(); return; }
      send.disabled = true;
      try {
        const r = await call({ action: 'comment', idea: it.id, name: n.value, body: t.value, website: hp.value });
        store.set('hojas-idea-name', n.value.trim());
        if (r.comment) { it.comments.push(r.comment); list.append(commentNode(r.comment)); }
        cbtn.lastChild.textContent = plural(it.comments.length);
        t.value = '';
        st.textContent = 'انضاف تعليقك.';
      } catch (err) { st.textContent = err.message; }
      send.disabled = false;
    });
    return f;
  }

  async function toggleLike(it, btn) {
    const on = !liked.has(it.id);
    // يتغير على طول، ويرجع لو فشل
    const before = it.likes;
    it.likes += on ? 1 : -1;
    on ? liked.add(it.id) : liked.delete(it.id);
    paintLike(it, btn, on);
    btn.disabled = true;
    try {
      const r = await call({ action: 'like', idea: it.id, voter, on });
      it.likes = r.likes;
      saveLiked();
    } catch (e) {
      it.likes = before;
      on ? liked.delete(it.id) : liked.add(it.id);
      btn.title = e.message; // يطلع لما يمر عليه، وقارئ الشاشة يقراه من الحالة تحت
      let note = btn.parentElement.querySelector('.like-note');
      if (!note) { note = mk('span', 'like-note idea-status'); note.setAttribute('role', 'status'); btn.parentElement.append(note); }
      note.textContent = e.message;
      setTimeout(() => { note.textContent = ''; }, 4000);
    }
    paintLike(it, btn, liked.has(it.id));
    btn.disabled = false;
  }
  function paintLike(it, btn, on) {
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', (on ? 'ألغِ الإعجاب' : 'أعجبتني') + '، ' + it.likes + ' إعجاب');
    btn.querySelector('.idea-n').textContent = String(Math.max(0, it.likes));
  }

  function paint() {
    const chosen = items.filter((i) => i.chosen);
    const rest = items.filter((i) => !i.chosen).sort(sort === 'top'
      ? (a, b) => b.likes - a.likes || b.created_at.localeCompare(a.created_at)
      : (a, b) => b.created_at.localeCompare(a.created_at));
    $('chosen').hidden = !chosen.length;
    $('chosen-list').replaceChildren(...chosen.map(card));
    $('idea-list').replaceChildren(...rest.map(card));
    $('idea-list').removeAttribute('aria-busy');
    $('ideas-empty').hidden = rest.length > 0;
  }

  document.querySelectorAll('.idea-sort button').forEach((b) => b.addEventListener('click', () => {
    sort = b.dataset.sort;
    document.querySelectorAll('.idea-sort button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    paint();
  }));

  async function load() {
    try {
      const r = await call({ action: 'list' });
      $('ideas-error').hidden = true;
      settings = r.settings || settings;
      if (typeof settings.notice === 'string') {
        $('notice-text').textContent = settings.notice;
        $('idea-notice').hidden = !settings.notice.trim();
      }
      if (!settings.enabled) {
        $('ideas-off').hidden = false;
        ['idea-new', 'all', 'chosen', 'idea-notice'].forEach((id) => { $(id).hidden = true; });
        return;
      }
      $('idea-form').hidden = !settings.accepting;
      $('idea-closed').hidden = settings.accepting;
      items = (r.items || []).map((i) => ({ ...i, comments: i.comments || [] }));
      paint();
      if (location.hash && /^#idea-\d+$/.test(location.hash)) { const el = document.querySelector(location.hash); if (el) { el.classList.add('is-target'); el.scrollIntoView({ block: 'center' }); } }
    } catch (e) {
      $('ideas-error').hidden = false;
      $('idea-list').replaceChildren();
      $('idea-list').removeAttribute('aria-busy');
    }
  }

  // ---------- الفكرة الجديدة والمسودة ----------
  const form = $('idea-form');
  const nameIn = $('idea-name');
  const bodyIn = $('idea-body');
  const left = () => { $('idea-left').textContent = 'باقي ' + (1000 - bodyIn.value.length) + ' حرف'; };
  // المسودة ترجع لو حدّثت الصفحة، وتنحفظ عندنا أول بأول (الصفحة تقول هذا تحت النموذج)
  let draft = store.get('hojas-idea-draft');
  if (!draft || !/^[a-f0-9]{32}$/.test(draft)) { draft = token(); store.set('hojas-idea-draft', draft); }
  nameIn.value = store.get('hojas-idea-draft-name') || store.get('hojas-idea-name') || '';
  bodyIn.value = store.get('hojas-idea-draft-body') || '';
  left();
  let timer = 0;
  let lastSent = nameIn.value + '\n' + bodyIn.value;
  const saveDraft = () => {
    const now = nameIn.value + '\n' + bodyIn.value;
    if (now === lastSent || (!nameIn.value.trim() && !bodyIn.value.trim())) return;
    lastSent = now;
    call({ action: 'draft', draft, name: nameIn.value, body: bodyIn.value }).catch(() => { lastSent = ''; });
  };
  [nameIn, bodyIn].forEach((el) => el.addEventListener('input', () => {
    store.set('hojas-idea-draft-name', nameIn.value);
    store.set('hojas-idea-draft-body', bodyIn.value);
    left();
    clearTimeout(timer);
    timer = setTimeout(saveDraft, 1500);
  }));
  addEventListener('pagehide', () => { clearTimeout(timer); saveDraft(); });

  const setErr = (field, msg) => {
    const el = $('err-' + field); if (el) el.textContent = msg || '';
    const inp = field === 'name' ? nameIn : bodyIn;
    inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setErr('name', ''); setErr('body', ''); $('idea-status').textContent = '';
    if (!nameIn.value.trim()) { setErr('name', 'اكتب اسمك.'); nameIn.focus(); return; }
    if (bodyIn.value.trim().length < 3) { setErr('body', 'اكتب سؤالك أو فكرتك.'); bodyIn.focus(); return; }
    const btn = $('idea-send');
    btn.disabled = true; btn.textContent = 'يرسل...';
    clearTimeout(timer);
    try {
      const r = await call({ action: 'submit', name: nameIn.value, body: bodyIn.value, draft, website: $('idea-website').value });
      store.set('hojas-idea-name', nameIn.value.trim());
      ['hojas-idea-draft', 'hojas-idea-draft-name', 'hojas-idea-draft-body'].forEach((k) => store.set(k, null));
      draft = token(); store.set('hojas-idea-draft', draft);
      bodyIn.value = ''; left(); lastSent = nameIn.value + '\n';
      $('idea-status').textContent = 'وصلني، شكراً لك. يطلع تحت مع الباقي.';
      await load();
      const mine = r.id && document.getElementById('idea-' + r.id);
      if (mine) { mine.classList.add('is-new'); mine.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    } catch (err) {
      if (err.field === 'name' || err.field === 'body') setErr(err.field, err.message);
      else $('idea-status').textContent = err.message;
    }
    btn.disabled = false; btn.textContent = 'أرسل';
  });

  load();
})();
