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
        show('done', 'انتسخ');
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

})();
