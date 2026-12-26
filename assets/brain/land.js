// صفحة التعريف ‎/brain/: خطوات الربط والسعر الحقيقي من السيرفر، وزر الدخول يصير «مشاريعك» للي مسجّل.
import { $, MCP, codeBox, connectGuide, h, priceTag, session } from './core.js';

$('#b-url').replaceChildren(codeBox(MCP));
$('#b-clients').replaceChildren(connectGuide());
session().then((s) => { if (s) for (const a of document.querySelectorAll('[data-enter]')) a.textContent = 'مشاريعك'; });
(async () => {
  const box = $('#b-plan');
  try {
    const r = await fetch('/brain/api/plan', { signal: AbortSignal.timeout(12000) });
    if (!r.ok) return;
    const p = await r.json();
    if (!p.selling) { box.lastElementChild.textContent = 'الاشتراك ينفتح قريب.'; return; }
    box.replaceChildren(...priceTag(p).filter(Boolean), h('p', {}, p.trial_days ? `أول ${p.trial_days} يوم تجربة، وتلغي متى ما تبي.` : 'تلغي متى ما تبي، ومشاريعك تبقى محفوظة.'));
  } catch { /* ما وصلنا للسيرفر: ما نعرض سعرًا من عندنا */ }
})();
