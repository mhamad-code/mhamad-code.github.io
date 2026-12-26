/* نماذج البريد (اقتراحات الزوار + اطلب مشروعك): تحقق ثم فتح mailto.
   لا خادم ولا حفظ للبيانات في الموقع. */
(() => {
  document.querySelectorAll('form[data-mailto]').forEach((form) => {
    const status = form.querySelector('[data-mailto-status]');
    const btn = form.querySelector('button[type="submit"]');
    const hp = form.elements.namedItem('website');

    form.querySelectorAll('[data-count-for]').forEach((p) => {
      const field = document.getElementById(p.dataset.countFor);
      if (!field) return;
      const max = Number(field.getAttribute('maxlength')) || 0;
      const paint = () => { if (max) p.textContent = 'باقي ' + Math.max(0, max - field.value.length) + ' حرف'; };
      field.addEventListener('input', paint);
      paint();
    });

    const labelOf = (field) => {
      const l = field.id ? form.querySelector(`label[for="${CSS.escape(field.id)}"]`) : null;
      return l ? l.textContent.trim() : (field.name || '');
    };

    const setStatus = (text, ok, href) => {
      if (!status) return;
      status.className = 'idea-status' + (ok ? ' ok' : '');
      status.textContent = text || '';
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.className = 'pj-status-link';
        a.textContent = 'افتح الرسالة مباشرة';
        status.append(' ', a);
      }
    };

    form.addEventListener('input', (e) => { if (e.target && e.target.removeAttribute) e.target.removeAttribute('aria-invalid'); });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (hp && hp.value) return; // حقل الفخ: نتجاهل الإرسال بصمت
      const fields = [...form.querySelectorAll('input:not([type="hidden"]), textarea, select')].filter((f) => f.name !== 'website' && !f.disabled);
      const bad = [];
      fields.forEach((f) => {
        const v = f.value.trim();
        const emailBad = f.type === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);
        if ((f.required && !v) || emailBad) { f.setAttribute('aria-invalid', 'true'); bad.push(f); }
        else f.removeAttribute('aria-invalid');
      });
      if (bad.length) {
        const m = window.hsMotion || {};
        bad.forEach((f) => { if (m.shake) m.shake(f); });
        bad[0].focus();
        setStatus('كمّل الحقول المطلوبة أول.', false);
        return;
      }
      const to = form.dataset.mailto || 'mhamra148@gmail.com';
      const subjectBase = form.dataset.subject || 'رسالة من الموقع';
      const lines = [];
      let name = '';
      fields.forEach((f) => {
        const v = f.value.trim();
        if (!v) return;
        if (f.name === 'name') name = v;
        lines.push(labelOf(f) + ': ' + v);
      });
      const subject = subjectBase + (name ? ' — ' + name : '');
      const body = lines.join('\n') + '\n\n— أُرسلت من موقع محمد حمرة';
      const href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      if (btn) { btn.disabled = true; setTimeout(() => { btn.disabled = false; }, 1500); }
      setStatus('جهّزنا رسالتك في تطبيق البريد عندك. أرسلها من هناك.', true, href);
      try { location.href = href; } catch (err) { /* بعض المتصفحات تمنع الفتح التلقائي: الرابط فوق يفتحها */ }
    });
  });
})();
