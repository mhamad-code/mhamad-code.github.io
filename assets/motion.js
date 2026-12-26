/* هوجاس ستوديو: نظام الحركة.
   الرموز (المدد والمنحنيات) في style.css، والسلوك كله هنا في مكان واحد.
   كل شي هنا تحسين فوق صفحة تشتغل بدونه: بدون مكتبات، وبدون حلقة رسم شغالة والصفحة مخفية أو العنصر برا الشاشة. */
(() => {
  const root = document.documentElement;
  const mqFine = matchMedia('(hover: hover) and (pointer: fine)');
  const MOTION = true;   // راكان يبي الحركة حتى لو الجهاز طالب «تقليل الحركة»، زي منصة الدورات. والعرض اللي فوق له زر إيقاف
  let showAll = () => {}; // يكشف كل اللي ينتظر الظهور (يتعبّى تحت)
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // ---------- أدوات مشتركة ----------
  // حلقة رسم وحدة للموقع كله: المهمة ترجّع true لو تبي فريم ثاني، والحلقة توقف لحالها لما يخلص الشغل أو ينخفي التبويب
  const tasks = new Set(); let raf = 0;
  const tick = (now) => {
    raf = 0;
    tasks.forEach((fn) => { if (fn(now) !== true) tasks.delete(fn); });
    if (tasks.size && !document.hidden) raf = requestAnimationFrame(tick);
  };
  const run = (fn) => { tasks.add(fn); if (!raf && !document.hidden) raf = requestAnimationFrame(tick); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (tasks.size && !raf) raf = requestAnimationFrame(tick);
  });

  // نابض: يلحق الهدف بنعومة ويوقف لما يستقر
  const spring = (apply, k = 0.16, d = 0.72) => {
    let x = 0, y = 0, vx = 0, vy = 0, tx = 0, ty = 0, on = false;
    const step = () => {
      vx = (vx + (tx - x) * k) * d; vy = (vy + (ty - y) * k) * d; x += vx; y += vy;
      const rest = Math.abs(tx - x) < 0.05 && Math.abs(ty - y) < 0.05 && Math.abs(vx) < 0.05 && Math.abs(vy) < 0.05;
      if (rest) { x = tx; y = ty; on = false; }
      apply(x, y);
      return !rest;
    };
    return { to(nx, ny) { tx = nx; ty = ny; if (!on) { on = true; run(step); } } };
  };

  // قارئ الشاشة: منطقة وحدة للإعلانات القصيرة (انتسخ، ما انتسخ)
  let live = null;
  const announce = (text) => {
    if (!live) { live = document.createElement('div'); live.className = 'sr'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); document.body.appendChild(live); }
    live.textContent = ''; setTimeout(() => { live.textContent = text; }, 40);
  };
  const shake = (el) => { if (MOTION && el.animate) el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 320, easing: 'ease-out' }); };
  const afterFonts = (fn) => { if (document.fonts && document.fonts.ready) document.fonts.ready.then(fn); };
  // مستمع تمرير واحد: الدوال تنحسب مرة بكل فريم
  const scrollers = new Set();
  const flush = () => { scrollers.forEach((fn) => fn()); return false; };
  const onScroll = (fn) => { scrollers.add(fn); fn(); };
  addEventListener('scroll', () => { if (scrollers.size) run(flush); }, { passive: true });
  addEventListener('resize', () => { if (scrollers.size) run(flush); }, { passive: true });

  window.hsMotion = { announce, shake };

  // ---------- الأزرار ----------
  // تعبئة الزر تبدأ من مكان دخول الماوس، وخط البطاقة يطلع على الحافة اللي دخل منها
  const onPointer = (e) => {
    if (e.pointerType !== 'mouse' || !e.target.closest) return;
    const b = e.target.closest('.btn');
    if (b) { const r = b.getBoundingClientRect(); b.style.setProperty('--fx', (e.clientX - r.left) + 'px'); b.style.setProperty('--fy', (e.clientY - r.top) + 'px'); }
    if (e.type !== 'pointerover') return;
    const c = e.target.closest('.card, .get-opt');
    if (!c || (e.relatedTarget && c.contains(e.relatedTarget))) return;
    const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const d = [y, 1 - x, 1 - y, x];
    c.dataset.edge = 'trbl'[d.indexOf(Math.min(...d))];
  };
  document.addEventListener('pointerover', onPointer, { passive: true });
  document.addEventListener('pointerout', onPointer, { passive: true });

  // الأزرار الكبيرة تنجذب شعرة للماوس وترجع بنابض. تتحرك بخاصية translate عشان ما تتعارض مع transform حق الضغط
  $$('[data-magnetic]').forEach((el) => {
    const s = spring((x, y) => { el.style.translate = (x || y) ? x.toFixed(2) + 'px ' + y.toFixed(2) + 'px' : ''; });
    el.addEventListener('pointermove', (e) => {
      if (!MOTION || !mqFine.matches || e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      s.to(clamp((e.clientX - (r.left + r.width / 2)) * 0.14, -6, 6), clamp((e.clientY - (r.top + r.height / 2)) * 0.22, -4, 4));
    }, { passive: true });
    el.addEventListener('pointerleave', () => s.to(0, 0), { passive: true });
  });

  // ---------- القائمة: خط واحد ينزلق بين الروابط ----------
  const nav = $('#nav.nav');
  if (nav) {
    const links = $$('a:not(.btn)', nav);
    const ink = document.createElement('span');
    ink.className = 'nav-ink no-tr'; ink.setAttribute('aria-hidden', 'true');
    nav.appendChild(ink); nav.classList.add('has-ink');
    const set = (k, v) => ink.style.setProperty(k, v);
    const go = (a) => {
      if (!a || !ink.offsetParent) { set('--o', 0); return; } // على الجوال الخط مخفي
      const hidden = ink.style.getPropertyValue('--o') !== '1';
      if (hidden) ink.classList.add('no-tr'); // أول ظهور: ينحط في مكانه ثم يظهر، ما يجي طاير من الزاوية
      set('--x', a.offsetLeft + 'px'); set('--y', (a.offsetTop + a.offsetHeight - 4) + 'px'); set('--w', a.offsetWidth);
      if (hidden) { void ink.offsetWidth; ink.classList.remove('no-tr'); }
      set('--o', 1);
    };
    const rest = () => go(links.find((a) => a.getAttribute('aria-current') === 'page'));
    links.forEach((a) => {
      a.addEventListener('pointerenter', () => go(a));
      a.addEventListener('focus', () => go(a));
      a.addEventListener('blur', rest);
    });
    nav.addEventListener('pointerleave', rest);
    const init = () => { set('--o', 0); rest(); };
    init(); addEventListener('resize', init); afterFonts(init);
  }

  // حبة الترتيب (الأحدث / الأكثر إعجاب) تنزلق للخيار المختار
  $$('.idea-sort').forEach((box) => {
    const paint = (instant) => {
      const on = $('button[aria-pressed="true"]', box); if (!on) return;
      if (instant) box.classList.add('no-tr');
      box.style.setProperty('--px', on.offsetLeft + 'px'); box.style.setProperty('--pw', on.offsetWidth + 'px');
      if (instant) { void box.offsetWidth; box.classList.remove('no-tr'); }
    };
    box.classList.add('has-pill'); paint(true);
    new MutationObserver(() => paint(false)).observe(box, { attributes: true, attributeFilter: ['aria-pressed'], subtree: true });
    addEventListener('resize', () => paint(true)); afterFonts(() => paint(true));
  });

  // ---------- ظهور الأقسام: شكل لكل نوع محتوى ----------
  // بس للي تحت الشاشة ومرة وحدة. اللي قدامك ما يتحرك عشان الصفحة ما ترمش
  const VARIANTS = [
    // [العناصر، شكل الدخول، الفاصل بين عنصر واللي بعده]
    ['.section-head', 'head', 0],
    ['.shot', 'wipe', 120],
    ['.points > li', 'rule', 90],
    ['.cards > li, .course-card, .clip-card', 'card', 70],
    ['.check-list > li', 'tick', 130],
    ['.feat, .lesson-row, .file-row', 'row', 40],
    ['.site-footer', 'end', 0],
    ['.steps > li, .get > li, .idea-card:not(.is-skel), .idea-notice, .idea-new, .promo, .learn-sec > h2, .fb-wrap > *', 'rise', 60],
  ];
  const SEL = VARIANTS.map((v) => v[0]).join(', ');
  // بعد ما العنصر يظهر: البطاقة تشغّل رسمتها مرة، وأوامر التثبيت تنكتب
  const entered = (el, delay) => {
    if (el.classList.contains('card')) { setTimeout(() => el.classList.add('is-play'), delay + 250); setTimeout(() => el.classList.remove('is-play'), delay + 2200); }
    if (el.classList.contains('get-opt')) typeCommands(el, delay);
  };
  const typeCommands = (host, delay) => {
    let at = delay + 300;
    $$('.code', host).forEach((box) => {
      const code = $('code', box); if (!code || code.children.length) return;
      // كل حرف في عنصر (نص لاتيني، ما فيه تشكيل ينكسر)، والنص كامل في الصفحة فالنسخ يشتغل وهو ينكتب
      const text = code.textContent; const n = text.length;
      code.replaceChildren(...[...text].map((ch, i) => { const c = document.createElement('i'); c.textContent = ch; c.style.setProperty('--c', i); return c; }));
      box.style.setProperty('--td', at + 'ms'); box.classList.add('is-typing');
      setTimeout(() => box.classList.remove('is-typing'), at + n * 20 + 900);
      at += n * 20 + 220;
    });
  };
  if (MOTION && 'IntersectionObserver' in window) {
    let alive = false; let off = false; let timer = 0;
    const io = new IntersectionObserver((entries) => {
      alive = true;
      const count = {};
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        const el = en.target; const v = el.dataset.rv; const gap = Number(el.dataset.rvGap) || 0;
        const d = Math.min(count[v] = (count[v] || 0) + 1, 7) * gap - gap;
        el.style.setProperty('--d', d + 'ms');
        el.classList.add('in');
        io.unobserve(el);
        entered(el, d);
      });
    }, { rootMargin: '0px' });
    showAll = () => { off = true; io.disconnect(); $$('.reveal:not(.in)').forEach((x) => x.classList.add('in')); };
    const watch = (el) => {
      if (off || el.classList.contains('reveal') || el.closest('.reveal:not(.in)')) return;
      if (el.getBoundingClientRect().top < innerHeight * 0.92) return;
      const v = VARIANTS.find((x) => el.matches(x[0]));
      el.dataset.rv = v[1]; el.dataset.rvGap = v[2];
      el.classList.add('reveal'); io.observe(el);
      // المراقب يرد أول مرة على طول. لو ما رد (صفحة بالخلفية مثلاً) ما نخلي شي مخفي
      if (!alive && !timer) timer = setTimeout(() => { if (!alive) showAll(); }, 1500);
    };
    const scan = (rootEl) => {
      if (rootEl.matches && rootEl.matches(SEL)) watch(rootEl);
      if (rootEl.querySelectorAll) rootEl.querySelectorAll(SEL).forEach(watch);
    };
    scan(document.body);
    // الصفحات اللي ترسم محتواها بعد التحميل (الشروحات، الأفكار، التغريدات)
    new MutationObserver((list) => list.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1) scan(n); })))
      .observe($('main') || document.body, { childList: true, subtree: true });
    addEventListener('beforeprint', showAll);
    document.addEventListener('focusin', (e) => { const r = e.target.closest && e.target.closest('.reveal:not(.in)'); if (r) r.classList.add('in'); });
  }

  // ---------- الخطوات: الخط يتعبّى وأنت تنزل ----------
  const steps = $$('.steps > .step');
  if (steps.length && MOTION) {
    const list = steps[0].parentElement;
    onScroll(() => {
      const vh = innerHeight; const top = list.getBoundingClientRect().top;
      if (top > vh * 1.2 || list.getBoundingClientRect().bottom < -vh * 0.2) return; // بعيدة عن الشاشة
      const wide = getComputedStyle(list).gridTemplateColumns.split(' ').length > 1;
      const all = clamp((vh * 0.88 - top) / (vh * 0.5)) * steps.length; // شاشة عريضة: خط واحد يمشي من خطوة للي بعدها
      steps.forEach((el, i) => {
        const p = wide ? clamp(all - i) : clamp((vh * 0.9 - el.getBoundingClientRect().top) / (vh * 0.3));
        el.style.setProperty('--p', p.toFixed(3)); el.classList.toggle('is-on', p > 0.98);
      });
    });
  }

  // ---------- زر الرجوع لفوق: حلقة تقول وين وصلت ----------
  document.addEventListener('DOMContentLoaded', () => {
    const b = $('.to-top'); if (!b) return;
    b.insertAdjacentHTML('afterbegin', '<svg class="ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" pathLength="100"/></svg>');
    onScroll(() => { const max = root.scrollHeight - innerHeight; b.style.setProperty('--sp', max > 0 ? clamp(scrollY / max).toFixed(3) : 0); });
  });

  // ---------- التايم لاين الحي في الهيرو ----------
  // عرض توضيحي مو محرر: يبني نفسه مرة (قص السكتات، الكابشن، الطبقات) ثم يشتغل. يوقف برا الشاشة وبزر الإيقاف، ويتبع الماوس والإصبع
  const tl = $('[data-tl]');
  if (tl) (() => {
    const body = $('.tl-body', tl), lane = $('.tl-lane', tl), head = $('.playhead', tl);
    const timeEl = $('.tl-time', tl), sayEl = $('.tl-say', tl), tagEl = $('.tl-tag', tl), btn = $('.tl-toggle');
    const wave = $('.wave', tl);
    const DUR = 20, PASS = 14000; // المثال 20 ثانية، واللفة 14 ثانية
    const pct = (el, k) => parseFloat(el.style[k]) / 100;
    const range = (el) => { const a = pct(el, 'left'); return [a, a + pct(el, 'width')]; };
    const segs = $$('.seg', tl).map((el) => ({ el, r: range(el) }));
    const cuts = $$('.cut', tl).map((el) => ({ el, at: pct(el, 'left') }));
    const layers = $$('.layer', tl).map((el) => ({ el, r: range(el), name: el.textContent.trim(), shown: true }));
    const chips = $$('.chip', tl).map((el) => ({ el, r: range(el), words: $$('i', el) }));
    const rows = $$('.tl-row', tl);
    const bars = [];
    if (wave) {
      const n = Number(wave.dataset.bars) || 48;
      for (let i = 0; i < n; i++) {
        const b = document.createElement('i');
        const h = 22 + Math.abs(Math.sin(i * 1.3) * 60 * (0.55 + 0.45 * Math.cos(i * 0.37)));
        b.style.height = Math.min(100, Math.round(h)) + '%';
        b.style.setProperty('--i', i); // كل عمود يطلع بعد اللي قبله
        wave.appendChild(b); bars.push(b);
      }
    }
    const measure = () => layers.forEach((l) => { l.shown = l.el.offsetWidth > 0; }); // الجوال يخفي طبقة «زوم»
    measure(); addEventListener('resize', measure);

    let p = 0.46, target = null, rewind = false, hold = 0, last = 0;
    let mode = 'idle', userPaused = !MOTION, visible = false, scrubbing = false;
    let lastTime = '', lastBar = -1, shownChip = null, lastWord = null, lastTag = null, prevP = null, flashUntil = 0;

    const setTag = (text) => {
      if (text === lastTag) return; lastTag = text; tagEl.textContent = text;
      if (text && MOTION && tagEl.animate) tagEl.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
    };
    const render = (now) => {
      head.style.transform = 'translateX(' + (p * 100).toFixed(3) + '%)';
      const t = Math.min(p * DUR, DUR - 0.05);
      const txt = '0:' + String(Math.floor(t)).padStart(2, '0') + '.' + Math.floor((t % 1) * 10);
      if (txt !== lastTime) { timeEl.textContent = txt; lastTime = txt; }
      segs.forEach((s) => s.el.classList.toggle('is-live', p >= s.r[0] && p < s.r[1]));
      // الكابشن: الكلمة اللي تنقال تتلوّن، في المسار وفي سطر «الآن»
      let chip = null; chips.forEach((c) => { if (p >= c.r[0] && p < c.r[1]) chip = c; });
      chips.forEach((c) => c.el.classList.toggle('on', c === chip));
      if (chip && chip !== shownChip) {
        shownChip = chip;
        sayEl.replaceChildren(...chip.words.flatMap((w, k) => { const i = document.createElement('i'); i.textContent = w.textContent; return k ? [' ', i] : [i]; }));
      }
      const k = chip ? clamp(Math.floor(((p - chip.r[0]) / (chip.r[1] - chip.r[0])) * chip.words.length), 0, chip.words.length - 1) : -1;
      const word = chip ? chip.words[k] : null;
      if (word !== lastWord) {
        if (lastWord) lastWord.classList.remove('on');
        $$('i.on', sayEl).forEach((x) => x.classList.remove('on'));
        if (word) { word.classList.add('on'); const m = sayEl.querySelectorAll('i')[k]; if (m) m.classList.add('on'); }
        lastWord = word;
      }
      // الطبقات والقصات
      let name = '';
      layers.forEach((l) => { const on = l.shown && p >= l.r[0] && p < l.r[1]; l.el.classList.toggle('is-live', on); if (on) name = l.name; });
      if (prevP !== null && !rewind && Math.abs(p - prevP) < 0.2) cuts.forEach((c) => {
        if ((prevP < c.at) === (p < c.at)) return; // ما عدّى القصة
        flashUntil = now + 480;
        if (MOTION && c.el.animate) c.el.animate([{ transform: 'translateX(-50%) scaleY(1)' }, { transform: 'translateX(-50%) scaleY(1.28)' }, { transform: 'translateX(-50%) scaleY(1)' }], { duration: 380, easing: 'ease-out' });
      });
      prevP = p;
      if (mode === 'live') setTag(now < flashUntil ? 'قصة' : name);
      // الصوت: اللي انسمع يفتح لونه، والأعمدة عند المؤشر تعلى
      const idx = Math.floor(p * bars.length);
      if (idx !== lastBar) { bars.forEach((b, i) => { b.classList.toggle('played', i < idx); b.classList.toggle('hot', Math.abs(i - idx) < 2); }); lastBar = idx; }
    };
    const playing = () => mode === 'live' && !userPaused && visible && !scrubbing;
    const frame = (now) => {
      if (mode !== 'live') return false;
      const dt = Math.min(now - (last || now), 64); last = now;
      if (target !== null) {
        p = MOTION ? p + (target - p) * Math.min(1, dt / 70) : target;
        if (Math.abs(target - p) < 0.0006) p = target;
        if (p === target && rewind) { rewind = false; target = null; }
      } else if (playing()) {
        if (hold > 0) { hold -= dt; if (hold <= 0) { rewind = true; target = 0; } } // وصل آخره: يوقف لحظة ثم يرجع
        else { p += dt / PASS; if (p >= 1) { p = 1; hold = 900; } }
      }
      render(now);
      const more = (target !== null && p !== target) || playing() || now < flashUntil;
      if (!more) last = 0;
      return more;
    };
    const kick = () => run(frame);

    // الماوس والإصبع يحركون المؤشر
    const xToP = (e) => { const r = lane.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width); };
    const hot = (row) => rows.forEach((r) => r.classList.toggle('is-hot', r === row));
    let down = false, leaveTimer = 0, sx = 0, sy = 0, axis = '';
    const scrub = (e) => {
      if (mode !== 'live') return;
      scrubbing = true; rewind = false; hold = 0; clearTimeout(leaveTimer);
      target = xToP(e); hot(e.target.closest ? e.target.closest('.tl-row') : null); kick();
    };
    const release = (e) => {
      down = false; if (!scrubbing) return; clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => { scrubbing = false; target = null; hot(null); kick(); }, e.pointerType === 'mouse' ? 350 : 1200);
    };
    body.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') { scrub(e); return; }
      if (!down) return;
      if (!axis) { const dx = Math.abs(e.clientX - sx), dy = Math.abs(e.clientY - sy); if (dx < 8 && dy < 8) return; axis = dx > dy ? 'x' : 'y'; }
      if (axis === 'x') scrub(e);
    }, { passive: true });
    body.addEventListener('pointerdown', (e) => { down = true; axis = ''; sx = e.clientX; sy = e.clientY; if (e.pointerType === 'mouse') scrub(e); }, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => body.addEventListener(t, release, { passive: true }));

    // زر الإيقاف والتشغيل
    const paintBtn = () => { btn.textContent = userPaused ? 'شغّل العرض' : 'وقّف العرض'; btn.dataset.state = userPaused ? 'paused' : 'playing'; };
    if (btn) {
      btn.hidden = false; paintBtn();
      btn.addEventListener('click', () => {
        userPaused = !userPaused;
        if (!userPaused) { if (mode !== 'live') goLive(); if (p >= 1) { p = 0; hold = 0; } }
        paintBtn(); kick();
      });
    }

    const goLive = () => {
      if (mode === 'live') return;
      tl.classList.remove('is-wait', 'is-build'); tl.classList.add('is-live');
      mode = 'live'; p = MOTION ? 0 : 0.46; prevP = null; lastTag = null; setTag(''); kick();
    };
    const build = () => {
      if (mode !== 'wait') return; mode = 'build';
      // في الدخولية الكاملة التايم لاين نفسه يطلع بعد ثانية تقريباً، فالبناء ينتظره
      const wait = root.classList.contains('intro') ? Math.max(0, 1250 - performance.now()) : 0;
      const stage = (text, at) => setTimeout(() => { if (mode === 'build') setTag(text); }, wait + at);
      setTimeout(() => { tl.classList.remove('is-wait'); tl.classList.add('is-build'); }, wait);
      stage('لقطات خام', 0); stage('قص السكتات', 560); stage('كابشن على الكلام', 1500); stage('مشاهد وكروت', 1900);
      setTimeout(goLive, wait + 2560);
    };

    tl.classList.add('is-ready');
    if (MOTION) {
      mode = 'wait'; tl.classList.add('is-wait');
      chips.forEach((c) => { c.el.classList.remove('on'); c.words.forEach((w) => w.classList.remove('on')); });
      timeEl.textContent = '0:00.0';
    } else goLive(); // تقليل الحركة: صورة ثابتة، والزر يشغّل لو يبي
    if ('IntersectionObserver' in window) {
      let seen = false;
      new IntersectionObserver((es) => es.forEach((en) => {
        seen = true; visible = en.isIntersecting;
        if (visible && en.intersectionRatio >= 0.15) build(); // يكفي يبان جزء منه (الشاشات القصيرة)
        if (visible) kick();
      }), { threshold: [0, 0.15] }).observe(tl);
      setTimeout(() => { if (!seen) { visible = true; goLive(); } }, 2500); // المراقب ما رد: ما نخلي التايم لاين فاضي
    } else { visible = true; build(); }
  })();

})();
