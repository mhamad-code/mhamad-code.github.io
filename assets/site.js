(() => {
  // الداكن هو الأساس، والزر يثبّت الاختيار في كل صفحات الموقع (السطر اللي في <head> يحط data-theme)
  const root = document.documentElement;
  const MOTION = true;   // راكان يبي الحركة حتى لو الجهاز طالب «تقليل الحركة»، زي منصة الدورات
  const dark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
  const themeBtns = document.querySelectorAll('[data-theme-toggle]');
  const paintTheme = () => themeBtns.forEach((b) => {
    const d = dark();
    b.setAttribute('aria-pressed', String(d));
    b.title = d ? 'الوضع الفاتح' : 'الوضع الداكن';
  });
  themeBtns.forEach((b) => b.addEventListener('click', () => {
    const next = dark() ? 'light' : 'dark';
    const apply = () => { root.dataset.theme = next; paintTheme(); document.dispatchEvent(new Event('ac-theme')); };
    // الألوان تتبدل بتلاشي خفيف لو المتصفح يدعمه (theme-vt يخليه تلاشي بس، بدون حركة التنقل بين الصفحات)
    if (MOTION && document.startViewTransition) {
      root.classList.add('theme-vt');
      const vt = document.startViewTransition(apply); quiet({ viewTransition: vt });
      vt.finished.catch(() => {}).then(() => root.classList.remove('theme-vt'));
    } else apply();
    try { localStorage.setItem('hojas-theme', next); } catch (e) { /* التخزين ممنوع: يبقى لهالصفحة */ }
  }));
  paintTheme();
  // التنقل بين الصفحات بتلاشي: لو الصفحة الثانية ما تدعمه ينلغي بهدوء بدون خطأ في الكونسول
  const quiet = (e) => { const t = e.viewTransition; if (t) [t.ready, t.finished, t.updateCallbackDone].forEach((p) => p && p.catch(() => {})); };
  addEventListener('pageswap', quiet);
  addEventListener('pagereveal', quiet);

  // القائمة على الجوال: تتقفل بزر Esc وبالضغط خارجها وبعد اختيار رابط
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('nav');
  if (toggle && nav) {
    const setNav = (open) => { nav.classList.toggle('is-open', open); toggle.setAttribute('aria-expanded', String(open)); };
    toggle.addEventListener('click', () => setNav(!nav.classList.contains('is-open')));
    nav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setNav(false)));
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !nav.classList.contains('is-open')) return;
      setNav(false); toggle.focus();
    });
    document.addEventListener('click', (e) => {
      if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) setNav(false);
    });
  }

  // أعمدة الصوت في التايم لاين: motion.js يرسمها، ولو ما اشتغل نرسمها هنا ثابتة
  document.querySelectorAll('.wave[data-bars]').forEach((el) => {
    if (el.children.length) return;
    for (let i = 0, n = Number(el.dataset.bars) || 48; i < n; i++) {
      const bar = document.createElement('i');
      bar.style.height = Math.min(100, Math.round(22 + Math.abs(Math.sin(i * 1.3) * 60 * (0.55 + 0.45 * Math.cos(i * 0.37))))) + '%';
      el.appendChild(bar);
    }
  });

  // زر الرجوع لفوق: يطلع بعد ما تنزل شاشة، في كل الصفحات
  const toTop = document.createElement('button');
  toTop.type = 'button';
  toTop.className = 'to-top';
  toTop.setAttribute('aria-label', 'ارجع لأول الصفحة');
  toTop.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  toTop.addEventListener('click', () => {
    scrollTo({ top: 0, behavior: MOTION ? 'smooth' : 'auto' });
    const main = document.getElementById('main');
    if (main) { main.setAttribute('tabindex', '-1'); main.focus({ preventScroll: true }); }
  });
  document.body.appendChild(toTop);
  const header = document.querySelector('.site-header');
  const onScroll = () => {
    const y = scrollY;
    toTop.classList.toggle('is-on', y > Math.max(600, innerHeight));
    if (header) header.classList.toggle('is-stuck', y > 8);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // الدليل: القسم اللي تقراه يتعلّم في الفهرس
  const toc = [...document.querySelectorAll('.toc a[href^="#"]')].map((a) => [a, document.getElementById(a.hash.slice(1))]).filter((x) => x[1]);
  if (toc.length) {
    const mark = () => {
      let cur = null; toc.forEach((x) => { if (x[1].getBoundingClientRect().top < innerHeight * 0.35) cur = x; });
      toc.forEach((x) => x[0].classList.toggle('on', x === cur));
    };
    addEventListener('scroll', mark, { passive: true }); mark();
  }

  // أقسام الميزات: رابط فيه #اسم-القسم يفتحه، وزر يفتح الكل أو يقفله
  const feats = [...document.querySelectorAll('details.feat')];
  const openFromHash = () => {
    if (!/^#g-[\w-]+$/.test(location.hash)) return;
    const d = document.querySelector('details.feat' + location.hash);
    if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); }
  };
  const featBtn = document.querySelector('[data-feat-toggle]');
  if (feats.length && featBtn) {
    const paintFeat = () => {
      const all = feats.every((d) => d.open);
      featBtn.textContent = all ? 'اقفل كل الأقسام' : 'افتح كل الأقسام';
    };
    featBtn.addEventListener('click', () => { const all = feats.every((d) => d.open); feats.forEach((d) => { d.open = !all; }); });
    feats.forEach((d) => d.addEventListener('toggle', paintFeat));
    featBtn.hidden = false;
    paintFeat();
  }
  if (feats.length) { openFromHash(); addEventListener('hashchange', openFromHash); }

  // إعلان التحديث: يطلع مرة وحدة لكل نسخة جديدة، وما يرجع بعد ما تقفله
  const ver = document.documentElement.dataset.ver;
  let seen = null; try { seen = localStorage.getItem('hs-seen-ver'); } catch (e) {}
  const update = () => {
    if (document.querySelector('dialog[open]') || /[?&]play=1|#play$/.test(location.search + location.hash)) { setTimeout(update, 2000); return; }   // يلعب لعبة من تجاربي: نستنى لين يطلع
    const d = document.createElement('div'); d.className = 'upd'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'upd-t');
    d.innerHTML = '<div class="upd-card"><button class="upd-x" type="button" aria-label="إغلاق">×</button>'
      + '<img src="/assets/img/board.jpg" width="1600" height="800" alt="">'
      + '<div class="upd-body"><p class="upd-k">نزّلنا تحديث جديد · ' + ver + '</p><h2 id="upd-t">السبورة: شرح متحرك يرسمه Claude على كلامك</h2>'
      + '<p>تكلم عن فكرة، وClaude يرسمها بالطباشير فوق مقطعك: النص ينكتب لحظة ما تقوله، والرسم ينرسم، وشخصيات وصور توضحها. والتفريغ صار حرفي.</p>'
      + '<div class="upd-acts"><a class="btn btn-primary" href="/#new">شوف الجديد</a><a class="btn btn-ghost" href="/downloads/hojas-studio.zip" download>حمّل التحديث</a></div>'
      + '<p class="upd-note">بلقن Claude Code يتحدّث لحاله.</p></div></div>';
    const close = () => { try { localStorage.setItem('hs-seen-ver', ver); } catch (e) {} d.remove(); document.removeEventListener('keydown', esc); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.upd-x') || e.target.closest('.upd-acts a')) close(); });
    document.addEventListener('keydown', esc);
    document.body.appendChild(d); setTimeout(() => { const x = d.querySelector('.upd-x'); if (x) x.focus(); }, 50);
  };
  // نافذة وحدة بالزيارة: لو طلع إعلان من لوحة الأدمن (launch.js)، التحديث يستنى الزيارة الجاية
  if (ver && seen !== ver) {
    let done = false; const next = (e) => { if (done) return; done = true; if (!(e && e.detail)) update(); };
    addEventListener('hs-launch', next, { once: true }); setTimeout(next, 6000);
  }

  // نسخ أمر التثبيت: «انتسخ» تطلع بس لو النسخ نجح فعلاً
  const motion = window.hsMotion || { announce() {}, shake() {} };
  const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 5"/></svg>';
  document.querySelectorAll('.copy[data-copy]').forEach((b) => {
    const label = b.textContent.trim();
    b.innerHTML = '<span class="copy-a"></span><span class="copy-b" aria-hidden="true">' + CHECK + 'انتسخ</span>';
    b.firstChild.textContent = label;
    const alt = b.lastChild; const box = b.closest('.code'); let timer = 0;
    b.addEventListener('click', async () => {
      const src = document.getElementById(b.dataset.copy);
      try {
        await navigator.clipboard.writeText(src.textContent.trim());
        show('done', 'انتسخ'); rateToast();
      } catch (e) {
        // المتصفح منع النسخ: نحدد الأمر عشان ينسخه بيده، وما نقول انتسخ
        const r = document.createRange(); r.selectNodeContents(src); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
        show('fail', 'ما انتسخ', 'ما انتسخ، الأمر محدد وتقدر تنسخه بيدك'); motion.shake(b);
      }
    });
    function show(state, text, say) {
      alt.innerHTML = state === 'fail' ? '' : CHECK; alt.append(text);
      b.dataset.state = state;
      if (box) { box.classList.remove('is-copied'); if (state !== 'fail') { void box.offsetWidth; box.classList.add('is-copied'); } }
      motion.announce(say || text);
      clearTimeout(timer);
      timer = setTimeout(() => { delete b.dataset.state; if (box) box.classList.remove('is-copied'); alt.innerHTML = CHECK + 'انتسخ'; }, state === 'fail' ? 3200 : 1800);
    }
  });

  // ---- الإحصائيات والآراء (تروح لـ Supabase) ----
  const API = 'https://vcndtxyawdqreumhtgqj.supabase.co/functions/v1/site-track';
  const send = (body) => fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), keepalive: true });

  const p = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  const section = p === '/' ? 'home' : (p.match(/^\/(guide|ai|learn|ideas|lab)(?:\/|$)/) || [])[1] || 'other';
  let ref = '';
  try { if (document.referrer) { const h = new URL(document.referrer).hostname; if (h !== location.hostname) ref = h; } } catch (e) { /* رابط غريب */ }
  if (!/localhost|127\.0\.0\.1/.test(location.hostname)) send({ t: 'visit', section, ref }).catch(() => {});

  // بعد ما ينسخ أمر التثبيت: إشعار "قيّمنا تحت" (مرة بالجلسة)
  function rateToast() {
    const t = document.getElementById('toast');
    if (!t || !document.getElementById('feedback')) return;
    try { if (sessionStorage.getItem('hs_rate_toast')) return; sessionStorage.setItem('hs_rate_toast', '1'); } catch (e) { /* خصوصية */ }
    t.innerHTML = '<span>انتسخ. لا تنسى تعطينا رأيك بعد ما تجرّب</span><a href="#feedback">اكتب رأيك</a><button type="button" aria-label="إغلاق">×</button>';
    t.hidden = false;
    const hide = () => { t.hidden = true; };
    t.querySelector('a').addEventListener('click', () => { hide(); setTimeout(() => document.getElementById('fb-name').focus({ preventScroll: true }), 400); });
    t.querySelector('button').addEventListener('click', hide);
    setTimeout(hide, 9000);
  }

  // خانة الآراء
  const form = document.getElementById('fb-form');
  if (form) {
    const status = document.getElementById('fb-status');
    form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = form.elements.namedItem('name').value.trim(); // form.name يرجع اسم الفورم نفسه
      const contact = form.contact.value.trim();
      const message = form.message.value.trim();
      // الخانة الغلط تتلوّن وتهتز، والتركيز يروح لأول وحدة
      const fields = [[form.elements.namedItem('name'), !name], [form.contact, !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact)], [form.message, !message]];
      const bad = fields.filter((f) => f[1]).map((f) => f[0]);
      fields.forEach((f) => { if (f[1]) f[0].setAttribute('aria-invalid', 'true'); else f[0].removeAttribute('aria-invalid'); });
      if (bad.length) { bad.forEach((f) => motion.shake(f)); bad[0].focus(); status.className = 'fb-status'; status.textContent = 'اكتب اسمك وإيميلك ورسالتك.'; return; }
      const btn = form.querySelector('button[type=submit]'); btn.disabled = true; btn.classList.add('is-loading'); status.className = 'fb-status'; status.textContent = 'يرسل...';
      try {
        const res = await send({ t: 'feedback', name, contact, message, rating: null, page: section, website: form.website.value });
        if (res.status === 429) throw new Error('rate');
        if (!res.ok) throw new Error('server');
        form.reset(); status.className = 'fb-status ok'; status.textContent = 'وصلنا رأيك، شكراً لك.';
      } catch (err) {
        status.className = 'fb-status';
        status.textContent = err.message === 'rate' ? 'أرسلت كثير، جرّب بعد شوي.' : 'ما قدرنا نرسل، تأكد من الإنترنت وجرّب مرة ثانية.';
      } finally { btn.disabled = false; btn.classList.remove('is-loading'); }
    });
  }
})();
