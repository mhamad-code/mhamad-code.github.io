/* طبقة البيانات للموقع: تقرأ ملفات JSON المحلية فقط.
   تجهّز البنية لأي مصدر مستقبلي (مثل Firebase): تكفي هذه الطبقة للتغيير دون تعديل الصفحات. */
(() => {
  const script = document.currentScript;
  // data.js يقع في assets/، فجذر الموقع هو المجلد الأب لمجلد assets
  const ROOT = script && script.src ? new URL('../', script.src).href : new URL('./', location.href).href;
  const cache = new Map();

  const url = (rel) => new URL(String(rel || '').replace(/^\/+/, ''), ROOT).href;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function safeUrl(u, allowMail) {
    const s = String(u == null ? '' : u).trim();
    if (!s) return '';
    if (/^mailto:/i.test(s)) return allowMail ? s : '';
    if (/^https?:\/\//i.test(s)) return s;
    if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return '';
    if (/^\/\//.test(s)) return '';
    return s;
  }

  // يحوّل مساراً نسبياً داخل الموقع إلى رابط ثابت من جذر الموقع (مفيد لصفحات داخل مجلدات مثل learn/)
  function resolve(u) {
    const s = safeUrl(u, true);
    if (!s) return '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(s) || s.startsWith('/')) return s;
    return new URL(s, ROOT).href;
  }

  async function fetchJson(rel) {
    const key = 'j:' + rel;
    if (cache.has(key)) return cache.get(key);
    const p = (async () => {
      const res = await fetch(url(rel), { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + rel);
      return res.json();
    })();
    cache.set(key, p);
    try { return await p; } catch (e) { cache.delete(key); throw e; }
  }

  async function fetchText(rel) {
    const res = await fetch(url(rel), { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + rel);
    return res.text();
  }

  const fmtDate = (iso) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try { return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }).format(d); } catch (e) { return String(iso).slice(0, 10); }
  };

  const fmtSize = (n) => {
    const b = Number(n) || 0;
    if (b <= 0) return '';
    if (b < 1024) return b + ' بايت';
    if (b < 1024 * 1024) return (b / 1024).toFixed(b < 10240 ? 1 : 0) + ' كيلوبايت';
    return (b / (1024 * 1024)).toFixed(1) + ' ميقا';
  };

  const typeLabel = (t) => ({ app: 'تطبيق', web: 'موقع', other: 'أخرى' }[t] || 'مشروع');

  const loadProjects = async () => { const d = await fetchJson('data/projects.json'); return Array.isArray(d.projects) ? d.projects : []; };
  const loadPosts = async () => {
    const idx = await fetchJson('content/posts/index.json');
    const files = Array.isArray(idx.posts) ? idx.posts : [];
    const posts = await Promise.all(files.map(async (f) => {
      const file = typeof f === 'string' ? f : f && f.file;
      if (!file) return null;
      try { const p = await fetchJson(file); return { ...p, file }; } catch (e) { return null; }
    }));
    return posts.filter(Boolean).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  };
  const loadLessons = async () => { const idx = await fetchJson('content/lessons/index.json'); return Array.isArray(idx.lessons) ? idx.lessons : []; };
  const loadLesson = async (slug) => {
    const list = await loadLessons();
    const m = list.find((l) => l.slug === slug);
    return m ? fetchJson(m.file || ('content/lessons/' + slug + '.json')) : null;
  };
  const loadAlerts = async () => { const d = await fetchJson('data/alerts.json'); return Array.isArray(d.alerts) ? d.alerts : []; };
  const loadDownloads = async () => { const d = await fetchJson('data/downloads.json'); return Array.isArray(d.downloads) ? d.downloads : []; };
  const loadGuides = async () => { const d = await fetchJson('data/guides.json'); return Array.isArray(d.guides) ? d.guides : []; };
  const loadComingSoon = async () => { const d = await fetchJson('content/coming-soon.json'); return Array.isArray(d.items) ? d.items : []; };

  window.SiteData = {
    root: ROOT, url, resolve, esc, safeUrl, fetchJson, fetchText, fmtDate, fmtSize, typeLabel,
    loadProjects, loadPosts, loadLessons, loadLesson, loadAlerts, loadDownloads, loadGuides, loadComingSoon,
  };
})();
