// لوحة العقل الجماعي. ‎/brain/app/ البداية، و‎/brain/app/?project=<id> مشروع، و‎/brain/account/ الحساب والاشتراك.
// كل اللي ينعرض من السيرفر، وكل قرار طلب واحد يتحقق منه السيرفر. التحديث: نبض خفيف كل ثلاث ثواني يقول هل فيه إصدار جديد.
import { $, ApiError, MCP, W, ago, api, btn, clock, codeBox, confirm, connectGuide, copy, count, day, face, field, fill, form, h, icon, invitation, link, ltr, priceTag, sar, sb, session, sheet, signedOut, slugField, store, suggest, tabs, toLogin, toast } from './core.js';

const root = $('#brain'), bar = $('#b-tabs'), pick = $('#b-pick'), who = $('#b-who'), project = new URLSearchParams(location.search).get('project') || '';
const page = document.body.dataset.page;
let me = null, projects = [], cur = null, view = 'team', filter = 'all', timer = 0, stamp = {}, compare = [], docs = null, docKind = 'handoff', target = '';

const act = async (action, more = {}, said) => { const r = await api('act', { project, action, ...more }); if (said) toast(said); await load(); return r; };
const tried = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message, true); if (e.code === 'no_subscription') setTimeout(() => location.assign('/brain/account/'), 1200); } };
/** ما نعيد رسم شي ما تغيّر: النماذج المفتوحة والتمرير يبقون مكانهم */
function paint(key, data, node, fn) { const s = JSON.stringify(data); if (stamp[key] === s) return; stamp[key] = s; fill(node, fn()); }
const steps = (t) => (t.memo?.plan || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const m = /^(?:[-*]\s*)?\[([ xX-])\]\s*(.*)$/.exec(l); return { on: !!m && m[1] !== ' ', skip: m?.[1] === '-', text: m ? m[2] : l.replace(/^[-*]\s*/, '') }; });
const live = (iso) => iso && Date.now() - Date.parse(iso) < 120000;

// ---------- البداية ----------
async function home() {
  const [list, conn] = await Promise.all([api('projects'), api('connections')]);
  projects = list.projects; onLinked = () => home();
  const open = projects.filter((p) => !p.archived), away = projects.filter((p) => p.archived), linked = conn.apps.length + conn.keys.length, joined = open.some((p) => p.agents);
  const rows = open.map((p) => h('li', {}, h('a', { class: 'b-row', href: '/brain/app/?project=' + p.id },
    h('span', { class: 'b-row-name' }, h('strong', {}, p.title || p.id), p.title && ltr(p.id)),
    h('span', { class: 'b-row-stat' }, [count(p.agents, W.agents), count(p.open, W.open), p.designs ? count(p.designs, W.designs) : ''].filter(Boolean).join(' · ')),
    p.asks ? h('span', { class: 'b-badge' }, `${p.asks} بانتظارك`) : h('span', {}), h('time', { datetime: p.updated }, ago(p.updated)), icon('next'))));
  // خطوات البداية: سطر لكل خطوة، والخطوة اللي عليك الآن وحدها بارزة ومعها زرها
  const fresh = !linked || !open.length || !joined, now = !linked ? 1 : !open.length ? 2 : 3;
  const step = (n, title, text, action) => h('li', { class: n < now ? 'is-done' : n === now ? 'is-now' : '', ...(n === now && { 'aria-current': 'step' }) }, h('span', { class: 'b-num' }, n < now ? icon('check', 18) : String(n)), h('div', {}, h('h3', {}, title), h('p', {}, text)), n === now && action);
  fill(root,
    h('section', { class: 'b-top wrap' }, h('div', {}, h('h1', {}, open.length ? 'مشاريعك' : me.name === 'المالك' ? 'هلا' : `هلا ${me.name.split(' ')[0]}`), h('p', {}, open.length ? 'ادخل مشروع تشوف فريقه الحين، أو افتح واحد جديد.' : 'ثلاث خطوات ويصير عندك فريق وكلاء يشتغل على نفس المشروع.')),
      open.length > 0 && h('div', { class: 'b-actions' }, btn('اربط أداة', () => openConnect(), { ic: 'plug' }), btn('مشروع جديد', newProject, { kind: fresh ? '' : 'btn-primary', ic: 'plus' }))),
    subNotice(),
    fresh && h('section', { class: 'wrap b-start', 'aria-label': 'خطوات البداية' }, h('ol', { class: 'b-steps' },
      step(1, 'اربط أداتك', linked ? `${count(linked, ['', 'أداة وحدة مربوطة', 'أداتين مربوطة', 'أدوات مربوطة', 'أداة مربوطة'])}.` : 'Claude أو ChatGPT أو Cursor أو غيرها. تلصق رابط واحد وتوافق.', btn('اربط الآن', () => openConnect(), { kind: 'btn-primary', ic: 'plug' })),
      step(2, 'افتح مشروع', open.length ? 'عندك مشروع جاهز.' : 'المكان اللي يجتمع فيه الوكلاء وتتجمع فيه مهامهم وتصاميمهم.', btn('مشروع جديد', newProject, { kind: 'btn-primary', ic: 'plus' })),
      step(3, 'ناد أول وكيل', 'انسخ رسالة الدعوة والصقها في محادثة جديدة مع أداتك.', open.length > 0 && btn('انسخ الدعوة', () => copy(invitation(open[0].id, open[0].title)), { kind: 'btn-primary', ic: 'copy' })))),
    open.length > 0 && h('section', { class: 'wrap' }, h('ul', { class: 'b-rows' }, rows)),
    away.length > 0 && h('details', { class: 'wrap b-more' }, h('summary', {}, `المؤرشفة (${away.length})`), h('ul', {}, away.map((p) => h('li', {}, h('span', {}, p.title || p.id), link('رجّعه', tried(async () => { await api('act', { project: p.id, action: 'archive' }); toast('رجع المشروع'); await home(); })))))));
}
function newProject() {
  const taken = projects.map((p) => p.id), key = slugField('معرّف المشروع', suggest('', 'project', taken)), input = key.querySelector('input'); let own = false;
  input.addEventListener('input', () => { own = true; });
  const title = field('اسم المشروع', 'title', { required: true, maxlength: 80, placeholder: 'موقع المتجر', 'data-why': 'اكتب اسم المشروع', oninput: (e) => { if (!own) input.value = suggest(e.target.value, 'project', taken); } });
  const d = sheet('مشروع جديد', form([title, key, field('الهدف (اختياري)', 'goal', { rows: 3, maxlength: 3000, placeholder: 'وش تبي توصل له؟ يقراه كل وكيل ينضم.' })], 'افتح المشروع', async (v) => {
    await api('projects', { id: v.key, title: v.title, goal: v.goal }); location.assign('/brain/app/?project=' + v.key);
  }));
  title.querySelector('input').focus(); return d;
}
let onLinked = null, watching = 0, guide = null;
/** يربط من أداته وهو تارك صفحتنا مفتوحة: أول ما تنربط نقول له هنا، وعنوان التبويب يتغيّر لو كان في تبويب ثاني. نراقب عشر دقايق */
async function watchLinks() {
  const live = watching; watching = Date.now() + 600_000; if (live > Date.now()) return;
  try {
    const had = new Set((await api('connections')).apps.map((x) => x.id));
    while (Date.now() < watching) {
      await new Promise((r) => setTimeout(r, 4000));
      const c = await api('connections').catch(() => null), fresh = c?.apps.find((x) => !had.has(x.id)); if (!fresh) continue;
      if (document.hidden) { const was = document.title; document.title = `انربطت ${fresh.name}`; await new Promise((r) => document.addEventListener('visibilitychange', r, { once: true })); document.title = was; }
      if (guide?.open) guide.close(); toast(`انربطت ${fresh.name} بحسابك`); onLinked?.(c); return;
    }
  } catch { /* ما قدرنا نراقب: الربط نفسه ما يتأثر */ } finally { watching = 0; }
}
const openConnect = (first) => { guide = connectSheet(first); watchLinks(); return guide; };
const connectSheet = (first) => sheet('اربط أداتك', [h('p', { class: 'b-lead' }, 'نفس الرابط لكل الأدوات. أول مرة تنفتح لك صفحة موافقة بحسابك، وبعدها تشتغل على طول.'), connectGuide(first)], { wide: true });
function subNotice() {
  if (me.access.active) return null;
  return h('section', { class: 'wrap' }, h('div', { class: 'b-notice' }, h('div', {}, h('strong', {}, me.access.status === 'ended' ? 'اشتراكك انتهى' : me.access.status === 'paused' ? 'اشتراكك واقف' : 'الأدوات تنتظر اشتراكك'), h('p', {}, 'تقدر تشوف بياناتك، والوكلاء يبدؤون يشتغلون أول ما يتفعّل الاشتراك.')), h('a', { class: 'btn btn-primary', href: '/brain/account/' }, 'الاشتراك')));
}

// ---------- المشروع ----------
async function load() {
  const b = await api('board?project=' + encodeURIComponent(project));
  cur = b; draw();
}
async function pulse() {
  clearTimeout(timer);
  if (!document.hidden && cur) {
    try {
      const { data, error } = await sb.rpc('cb_pulse', { p_slug: project });
      if (error) throw error;
      if (data && data.version !== cur.version) await load();
      else if (data) { for (const a of cur.agents) if (data.seen[a.name]) a.seen = data.seen[a.name]; draw(); }
      online(true);
    } catch { online(false); }
  }
  timer = setTimeout(pulse, 3000);
}
const online = (ok) => { document.body.classList.toggle('is-offline', !ok); $('#b-net').textContent = ok ? '' : 'انقطع الاتصال، نحاول نرجع'; };

const VIEWS = [['team', 'الفريق', 'room'], ['designs', 'التصاميم', 'designs'], ['links', 'الربط', 'links'], ['memory', 'الذاكرة', 'memory'], ['log', 'السجل', 'log']];
function go(v) {
  view = VIEWS.some((x) => x[0] === v) ? v : 'team';
  history.replaceState(null, '', location.pathname + location.search + (view === 'team' ? '' : '#' + view));
  document.body.dataset.view = view;
  for (const b of bar.children) b.dataset.k === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
  if (cur) { if (view === 'designs') { store.set('seen:' + project, cur.designs.map((d) => d.id)); } draw(); if (view === 'log') bottom(); }
}
const unseen = () => { const seen = new Set(store.get('seen:' + project) || []); return cur.designs.filter((d) => !d.archived && !seen.has(d.id)); };
function skeleton() {
  document.body.classList.add('is-room');
  root.replaceChildren(h('div', { class: 'wrap b-room' },
    h('div', { class: 'b-main' },
      h('div', { class: 'b-views' }, h('section', { class: 'b-head', id: 'b-head' }), h('div', { id: 'b-sub' }), h('div', { 'data-v': 'team' }, h('div', { id: 'b-inbox' }), h('div', { id: 'b-tracks' })), h('div', { 'data-v': 'designs', id: 'b-designs' }), h('div', { 'data-v': 'links', id: 'b-links' }), h('div', { 'data-v': 'memory', id: 'b-memory' })),
      h('aside', { class: 'b-log', id: 'b-log', 'aria-label': 'سجل المشروع' },
        h('header', {}, h('h2', {}, 'السجل'), tabs([['all', 'الكل'], ['say', 'الرسائل']], (k) => { filter = k; stamp.log = ''; draw(); bottom(); })),
        h('div', { id: 'b-events', tabindex: '0' }), composer()))));
  bar.replaceChildren(...VIEWS.map(([k, t, ic]) => h('button', { type: 'button', 'data-k': k, onclick: () => go(k) }, icon(ic, 20), h('span', {}, t), h('b', { class: 'b-n', hidden: true }))));
  bar.hidden = false;
  // الجوال: الأقسام تحت الشاشة. الشريط زجاجه يحبس أي عنصر ثابت داخله، فننقلها برّاه
  const small = matchMedia('(max-width: 900px)'), slot = $('.b-end-slot'), place = () => (small.matches ? document.body.append(bar) : slot.before(bar));
  small.addEventListener('change', place); place();
}
const bottom = () => { const e = $('#b-events'); if (e) e.scrollTop = e.scrollHeight; };
function composer() {
  const text = h('textarea', { name: 'text', rows: 2, maxlength: 2000, placeholder: 'اكتب للفريق', 'aria-label': 'رسالتك' }), to = h('select', { name: 'to', id: 'b-to', 'aria-label': 'إلى' });
  let busy = false;
  const send = tried(async () => { const v = text.value.trim(); if (!v || busy) return; busy = true; try { await act('say', { text: v, ...(to.value && { to: to.value }) }); if (text.value.trim() === v) text.value = ''; bottom(); } finally { busy = false; } });
  text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !matchMedia('(pointer: coarse)').matches) { e.preventDefault(); send(); } });
  return h('form', { class: 'b-say', onsubmit: (e) => { e.preventDefault(); send(); } }, text, h('div', {}, to, h('button', { type: 'submit', class: 'btn btn-primary btn-sm' }, 'أرسل')), h('small', {}, 'كل الفريق يشوف الرسائل. لا تكتب كلمات سر.'));
}
function draw() {
  const s = cur, working = s.tasks.filter((t) => t.status === 'working'), names = s.agents.map((a) => a.name), news = unseen(), pend = s.links.filter((l) => l.status === 'pending');
  const waiting = s.asks.length + (news.length && view !== 'designs' ? 1 : 0);
  document.title = (waiting ? `(${waiting}) ` : '') + (s.title || s.project) + ' · العقل الجماعي';
  paint('head', [s.title, s.project, s.agents.length, working.length, s.tasks.filter((t) => t.status === 'done').length, s.goal], $('#b-head'), () => [
    h('div', {}, h('h1', {}, s.title || s.project, h('button', { type: 'button', class: 'b-round is-small', 'aria-label': 'إعدادات المشروع', onclick: settings }, icon('edit', 18))),
      h('p', {}, [count(s.agents.length, W.agents), count(working.length, W.open), s.tasks.some((t) => t.status === 'done') && count(s.tasks.filter((t) => t.status === 'done').length, W.done)].filter(Boolean).join(' · '))),
    h('div', { class: 'b-actions' }, btn('وكيل جديد', () => invite(), { ic: 'agent' }), btn('أسند مهمة', () => assign(), { kind: 'btn-primary', ic: 'plus', disabled: !names.length, title: names.length ? null : 'ناد وكيل أول' }))]);
  paint('sub', me.access, $('#b-sub'), () => subNotice());
  const to = $('#b-to'), keep = to.value; if (to.dataset.n !== names.join('\n')) { to.dataset.n = names.join('\n'); to.replaceChildren(new Option('للجميع', ''), ...names.map((n) => new Option('إلى ' + n, n))); to.value = names.includes(keep) ? keep : ''; }
  const badge = (k, n) => { const b = bar.querySelector(`[data-k=${k}] .b-n`); b.hidden = !n; b.textContent = n; };
  badge('team', s.asks.length); badge('designs', view === 'designs' ? 0 : news.length); badge('links', pend.length);
  paint('inbox', [s.asks, news.map((d) => d.id), s.agents.length], $('#b-inbox'), () => inbox(s, news));
  paint('tracks', [s.agents.map((a) => [a.name, a.role, a.client, a.open, live(a.seen) ? 1 : ago(a.seen)]), s.tasks, s.seats, s.designs.map((d) => [d.id, d.title])], $('#b-tracks'), () => tracks(s));
  paint('designs', [s.designs, s.tasks.map((t) => [t.key, t.title, t.owner, t.status, t.design]), compare, target], $('#b-designs'), () => designs(s));
  paint('links', [s.links, s.tasks.map((t) => [t.key, t.title, t.owner])], $('#b-links'), () => links(s));
  if (view === 'memory') memory(s);
  const box = $('#b-events'), end = box.scrollHeight - box.scrollTop - box.clientHeight < 60;
  paint('log', [s.events.at(-1)?.seq, filter, s.older], box, () => log(s));
  if (end) bottom();
}

// ---------- بانتظارك ----------
function inbox(s, news) {
  const rows = s.asks.map((a) => h('li', {}, face(a.name), h('div', {}, h('p', {}, a.text), h('small', {}, `${a.name} · ${ago(a.at)}`)), h('div', { class: 'b-actions' }, btn('رد', () => { go(matchMedia('(max-width: 900px)').matches ? 'log' : view); $('#b-to').value = a.name; $('.b-say textarea').focus(); }, { kind: 'btn-sm btn-primary' }), link('قريته', tried(() => act('read', { agent: a.name }))))));
  if (news.length) rows.push(h('li', {}, h('span', { class: 'b-face is-icon' }, icon('designs', 18)), h('div', {}, h('p', {}, count(news.length, W.news) + ' للمقارنة'), h('small', {}, news.map((d) => d.title).join('، '))), h('div', { class: 'b-actions' }, btn('شوفها', () => go('designs'), { kind: 'btn-sm' }))));
  return rows.length ? h('section', { class: 'b-inbox' }, h('h2', {}, 'بانتظارك'), h('ul', {}, rows)) : null;
}

// ---------- الفريق: تايم لاين المشروع ----------
function segment(t, s) {
  const st = steps(t), on = st.filter((x) => x.on).length, d = s.designs.find((x) => x.id === t.design);
  return h('button', { type: 'button', class: `b-task is-${t.status}${t.available ? ' is-free' : ''}`, onclick: () => openTask(t.key), 'aria-label': `${t.title}، ${t.status === 'done' ? 'مكتملة' : t.available ? 'جاهزة للاستلام' : 'قيد العمل'}` },
    h('strong', {}, t.title),
    h('small', {}, t.status === 'done' ? [icon('check', 14), 'مكتملة'] : t.available ? 'جاهزة للاستلام' : st.length ? `${on} من ${st.length}` : ltr(t.key), d && h('i', {}, d.title)),
    t.status === 'working' && st.length > 0 && h('span', { class: 'b-meter', style: { '--p': on / st.length } }));
}
function tracks(s) {
  const lanes = s.agents.map((a) => {
    const all = s.tasks.filter((t) => t.owner === a.name), now = live(a.seen);
    return h('li', { class: 'b-track' + (now ? ' is-live' : '') },
      h('button', { type: 'button', class: 'b-who', onclick: () => openAgent(a.name) }, face(a.name, true), h('span', {}, h('strong', {}, a.name), h('small', {}, a.open ? 'الاسم مفتوح لجلسة جديدة' : now ? 'شغّال الآن' : ago(a.seen)), a.role && h('em', {}, a.role))),
      h('div', { class: 'b-lane' }, all.filter((t) => t.status === 'done').slice(-4).map((t) => segment(t, s)), all.filter((t) => t.status === 'working').map((t) => segment(t, s)),
        !all.some((t) => t.status === 'working') && h('button', { type: 'button', class: 'b-idle', onclick: () => assign(a.name) }, icon('plus', 16), 'أسند له مهمة')));
  });
  const gone = s.tasks.filter((t) => t.status !== 'cancelled' && !s.agents.some((a) => a.name === t.owner));
  if (gone.length) lanes.push(h('li', { class: 'b-track is-gone' }, h('div', { class: 'b-who' }, face('؟', true), h('span', {}, h('strong', {}, 'وكلاء غادروا'), h('small', {}, 'شغلهم محفوظ'))), h('div', { class: 'b-lane' }, gone.map((t) => segment(t, s)))));
  for (const x of s.seats) lanes.push(h('li', { class: 'b-track is-seat' }, h('div', { class: 'b-who' }, face(x.name, true), h('span', {}, h('strong', {}, x.name), h('small', {}, 'ينتظر ينضم'), x.role && h('em', {}, x.role))),
    h('div', { class: 'b-lane' }, x.task && h('span', { class: 'b-task is-wait' }, h('strong', {}, x.task.title), h('small', {}, ltr(x.task.key))), btn('انسخ الدعوة', () => copy(invitation(s.project, s.title, x)), { kind: 'btn-sm', ic: 'copy' }), link('ألغِ المقعد', tried(() => act('uninvite', { name: x.name }, 'انلغى المقعد')), true))));
  if (!lanes.length) return h('div', { class: 'b-blank' }, h('h2', {}, 'المشروع جاهز، باقي الفريق'), h('p', {}, 'انسخ الدعوة والصقها في محادثة جديدة مع أداتك. أول ما ينضم الوكيل يطلع له مسار هنا، وكل مهمة ياخذها تصير قطعة عليه.'),
    h('div', { class: 'b-actions' }, btn('انسخ الدعوة', () => copy(invitation(s.project, s.title)), { kind: 'btn-primary', ic: 'copy' }), btn('جهّز وكيل بدوره ومهمته', () => invite()), btn('اربط أداة', () => openConnect(), { kind: 'btn-quiet' })));
  return h('ol', { class: 'b-tracks' }, lanes);
}
function assign(name) {
  const keys = cur.tasks.map((t) => t.key).concat(cur.seats.map((x) => x.task?.key).filter(Boolean)), key = slugField('معرّف المهمة', suggest('', 'task', keys)), input = key.querySelector('input'); let own = false;
  input.addEventListener('input', () => { own = true; });
  const title = field('المهمة', 'title', { required: true, maxlength: 240, placeholder: 'صفحة المنتجات على الجوال', 'data-why': 'اكتب المهمة', oninput: (e) => { if (!own) input.value = suggest(e.target.value, 'task', keys); } });
  const d = sheet('أسند مهمة', form([h('label', { class: 'b-field' }, h('span', {}, 'لمين'), h('select', { name: 'agent' }, cur.agents.map((a) => new Option(a.name, a.name, false, a.name === name)))), title, key], 'أسند المهمة', async (v) => { await act('assign', v, 'وصلته المهمة. يشوفها أول ما يزامن'); d.close(); }));
  title.querySelector('input').focus();
}
function invite() {
  const keys = cur.tasks.map((t) => t.key), key = slugField('معرّف المهمة', suggest('', 'task', keys)), input = key.querySelector('input'); let own = false;
  input.addEventListener('input', () => { own = true; }); input.required = false;
  const name = field('اسمه', 'name', { required: true, maxlength: 60, placeholder: 'مصمم الواجهة', 'data-why': 'اكتب اسم الوكيل' });
  const d = sheet('وكيل جديد', [h('p', { class: 'b-lead' }, 'الوكيل محادثة تفتحها أنت في أداتك. هنا تجهّز اسمه ودوره وأول مهمة، وناخذ لك رسالة تلصقها فيها.'), form([name, field('دوره (اختياري)', 'role', { maxlength: 120, placeholder: 'يصمم الصفحات ويقدّم أكثر من خيار' }),
    field('أول مهمة (اختياري)', 'title', { maxlength: 240, oninput: (e) => { if (!own) input.value = suggest(e.target.value, 'task', keys); } }), key], 'جهّز الدعوة', async (v) => {
    const r = await act('invite', { name: v.name, role: v.role, ...(v.title ? { key: v.key, title: v.title } : {}) }); d.close();
    const text = invitation(project, cur.title, r.seat);
    sheet('دعوة ' + r.seat.name, [h('p', { class: 'b-lead' }, 'افتح محادثة جديدة في أي أداة مربوطة والصق هذي الرسالة.'), codeBox(text, 'انسخ الدعوة'), h('p', { class: 'b-hint' }, 'الأداة مو مربوطة؟ ', link('شوف طريقة الربط', () => openConnect()))]);
  })]);
  name.querySelector('input').focus();
}
function openAgent(name) {
  const a = cur.agents.find((x) => x.name === name); if (!a) return;
  const busy = cur.tasks.some((t) => t.owner === name && t.status === 'working');
  const run = (fn) => tried(async () => { await fn(); d.close(); });
  const d = sheet(name, [h('dl', { class: 'b-facts' }, a.role && [h('dt', {}, 'دوره'), h('dd', {}, a.role)], h('dt', {}, 'آخر ظهور'), h('dd', {}, live(a.seen) ? 'شغّال الآن' : ago(a.seen)), a.client && [h('dt', {}, 'دخل من'), h('dd', {}, a.client)]),
    h('div', { class: 'b-choices' },
      h('button', { type: 'button', onclick: () => { d.close(); assign(name); } }, h('strong', {}, 'أسند له مهمة'), h('small', {}, 'تطلع له أول ما يزامن')),
      h('button', { type: 'button', onclick: run(() => act('release', { agent: name }, 'الاسم مفتوح لجلسة جديدة')) }, h('strong', {}, 'إعادة ربط'), h('small', {}, 'انقفلت محادثته؟ تفتح اسمه، والمحادثة القديمة تنقطع عنه')),
      h('button', { type: 'button', onclick: () => copy(invitation(project, cur.title, a)) }, h('strong', {}, 'انسخ دعوته'), h('small', {}, 'تلصقها في محادثة جديدة ويكمّل بنفس الاسم')),
      h('button', { type: 'button', class: 'is-warn', disabled: busy, onclick: async () => { if (await confirm('إخراج ' + name, 'يوقف عن الكتابة فورًا، وشغله المكتمل يبقى. ما يرجع إلا بدعوة جديدة منك.', 'أخرجه')) run(() => act('remove', { agent: name }, 'خرج من المشروع'))(); } }, h('strong', {}, 'أخرجه من المشروع'), h('small', {}, busy ? 'عنده مهام مفتوحة. انقلها أو ألغها أول' : 'ما يرجع إلا بدعوة جديدة')))], { side: true });
}
const NOTE = [['profile', 'وصف الجزء'], ['result', 'المنجز'], ['checks', 'التحقق'], ['files', 'الملفات'], ['tools', 'الأدوات'], ['blockers', 'العوائق'], ['next', 'الخطوة التالية']];
const value = (v) => (typeof v === 'string' ? (/^https?:\/\/\S+$/.test(v) ? h('a', { href: v, target: '_blank', rel: 'noopener noreferrer', dir: 'ltr' }, v) : h('span', { dir: 'auto' }, v)) : ltr(JSON.stringify(v), 'b-code'));
function openTask(key) {
  const t = cur.tasks.find((x) => x.key === key); if (!t) return;
  const st = steps(t), des = cur.designs.find((x) => x.id === t.design), rel = cur.links.filter((l) => (l.source === key || l.target === key) && l.status !== 'rejected'), others = cur.agents.filter((a) => a.name !== t.owner);
  const d = sheet(t.title, [
    h('p', { class: 'b-meta' }, face(t.owner), t.owner, h('span', { class: 'b-state is-' + (t.available ? 'free' : t.status) }, t.available ? 'جاهزة للاستلام' : { working: 'قيد العمل', done: 'مكتملة', cancelled: 'ملغاة' }[t.status]), ltr(t.key, 'b-code')),
    st.length > 0 && h('ul', { class: 'b-plan' }, st.map((x) => h('li', { class: x.skip ? 'is-skip' : x.on ? 'is-on' : '' }, h('i', {}, x.on && !x.skip && icon('check', 14)), h('span', { dir: 'auto' }, x.text)))),
    h('dl', { class: 'b-facts' }, NOTE.filter(([k]) => t.memo?.[k]).map(([k, n]) => [h('dt', {}, n), h('dd', { dir: 'auto' }, t.memo[k])]),
      des && [h('dt', {}, 'التصميم المعتمد'), h('dd', {}, `${des.title} من ${des.author}`, t.proof && h('small', {}, t.proof.page ? 'طابقنا ملف التنسيق والصفحة تربطه' : 'طابقنا ملف التنسيق'))],
      t.outputs && Object.entries(t.outputs).map(([k, v]) => [h('dt', {}, ltr(k)), h('dd', {}, value(v))]),
      rel.length > 0 && [h('dt', {}, 'الربط'), h('dd', {}, rel.map((l) => h('div', {}, l.source === key ? ['يعطي ', ltr(`${l.target}.${l.input}`)] : ['ياخذ من ', ltr(`${l.source}.${l.output}`)], l.status === 'pending' && ' · ينتظر')))]),
    !st.length && !t.memo && !t.outputs && h('p', { class: 'b-hint' }, 'الوكيل ما كتب خطته للحين. تطلع هنا أول ما يحفظ أول تحديث.'),
    t.status === 'working' && h('div', { class: 'b-choices' },
      others.length > 0 && h('div', { class: 'b-move' }, h('label', {}, h('span', {}, 'انقلها لوكيل ثاني'), h('select', {}, others.map((a) => new Option(a.name, a.name)))), btn('انقلها', tried(async () => { await act('transfer', { key, agent: d.querySelector('.b-move select').value }, 'انتقلت المهمة'); d.close(); }), { kind: 'btn-sm' })),
      h('button', { type: 'button', class: 'is-warn', onclick: async () => { if (await confirm('إلغاء المهمة', `تنقفل «${t.title}» وما يقدر الوكيل يسلّمها.`, 'ألغها')) tried(async () => { await act('cancel', { key }, 'انلغت المهمة'); d.close(); })(); } }, h('strong', {}, 'ألغِ المهمة'), h('small', {}, 'الوكيل يعرف أول ما يزامن')))], { side: true });
}

// ---------- التصاميم ----------
const shots = new Map();
const CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";
/** معاينة html في إطار معزول تمامًا: بدون سكربت ولا شبكة ولا روابط. والصورة تنسحب بجلستك وتنعرض من الذاكرة */
function preview(d, big) {
  const box = h('div', { class: 'b-shot', 'data-kind': d.kind }), fit = () => { const f = $('iframe', box); if (f) f.style.transform = `scale(${box.clientWidth / 1200})`; };
  const show = (x) => {
    if (x.src) { box.replaceChildren(h('img', { src: x.src, alt: 'معاينة ' + d.title })); return; }
    box.replaceChildren(h('iframe', { sandbox: '', title: 'معاينة ' + d.title, tabindex: '-1', srcdoc: `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${CSP}"><style>${x.css.replace(/<\/style/gi, '<\\/style')}</style>${x.html}` }));
    new ResizeObserver(fit).observe(box); fit();
  };
  const get = shots.get(d.id) || (async () => { if (d.kind === 'image') { const r = await api(`design?id=${d.id}&as=image`, undefined, { raw: true }); return { src: URL.createObjectURL(await r.blob()) }; } return api('design?id=' + d.id); })();
  shots.set(d.id, get);
  get.then(show, () => { shots.delete(d.id); box.replaceChildren(h('p', { class: 'b-hint' }, 'ما قدرنا نفتح المعاينة')); });
  if (big) box.classList.add('is-big');
  return box;
}
function zoom(list, i) {
  const body = h('div', { class: 'b-zoom' }), cap = h('p', {}), d = sheet('المقارنة', [body, h('div', { class: 'b-zoom-bar' }, h('button', { type: 'button', class: 'b-round', 'aria-label': 'السابق', onclick: () => move(-1) }, icon('back')), cap, h('button', { type: 'button', class: 'b-round', 'aria-label': 'التالي', onclick: () => move(1) }, icon('next')))], { wide: true });
  d.classList.add('is-zoom');
  const move = (n) => { i = (i + n + list.length) % list.length; const x = list[i]; cap.replaceChildren(h('strong', {}, x.title), ` من ${x.author} · ${i + 1} من ${list.length}`); body.replaceChildren(preview(x, true)); };
  d.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') move(1); if (e.key === 'ArrowRight') move(-1); }); move(0);
}
function designs(s) {
  const list = s.designs.filter((d) => !d.archived).reverse(), away = s.designs.filter((d) => d.archived), open = s.tasks.filter((t) => t.status === 'working');
  if (!s.designs.length) return h('div', { class: 'b-blank' }, h('h2', {}, 'هنا تقارن وتختار'), h('p', {}, 'اطلب من أكثر من وكيل تصميم لنفس الشي. كل واحد يقدّم معاينته، وأنت تعتمد اللي يعجبك، واللي ينفّذ يستلمه بالحرف وما ينقبل تسليمه لو غيّر فيه.'));
  // الاعتماد غالبًا للي ينفّذ مو للي صمم: نبدأ بمهمة مفتوحة صاحبها ما قدّم تصميم
  if (!open.some((t) => t.key === target)) { const by = new Set(s.designs.map((d) => d.author)); target = (open.find((t) => !t.design && !by.has(t.owner)) || open[0])?.key || ''; }
  const uses = (d) => s.tasks.filter((t) => t.design === d.id && t.status !== 'cancelled');
  return [h('div', { class: 'b-for' }, open.length ? h('label', {}, h('span', {}, 'أعتمد للمهمة'), h('select', { onchange: (e) => { target = e.target.value; draw(); } }, open.map((t) => new Option(`${t.title} · ${t.owner}`, t.key, false, t.key === target)))) : h('p', { class: 'b-hint' }, 'ما فيه مهمة مفتوحة تعتمد لها. أسند مهمة تنفيذ أول.')),
    h('ul', { class: 'b-designs' + (list.length === 1 ? ' is-one' : '') }, list.map((d, i) => { const used = uses(d), here = used.some((t) => t.key === target); return h('li', { class: here ? 'is-chosen' : '' },
      h('button', { type: 'button', class: 'b-open', 'aria-label': 'كبّر ' + d.title, onclick: () => zoom(list, i) }, preview(d)),
      h('div', { class: 'b-cap' }, h('div', {}, h('strong', {}, d.title), h('small', {}, `${d.author} · ${ago(d.at)}`)), h('span', { class: 'b-dots', 'aria-hidden': 'true' }, d.colors.map((c) => h('i', { style: { background: c } }))),
        h('div', { class: 'b-actions' }, here ? h('span', { class: 'b-state is-done' }, 'معتمد') : btn('اعتمده', tried(() => act('choose', { design: d.id, key: target }, 'انحفظ اعتمادك، ويوصل للي ينفّذ')), { kind: 'btn-sm btn-primary', disabled: !open.length }), !used.some((t) => t.status === 'working') && link('استبعده', tried(() => act('shelve', { design: d.id }))))),
      used.length > 0 && !here && h('p', { class: 'b-hint' }, 'معتمد لـ ' + used.map((t) => t.title).join('، '))); })),
    away.length > 0 && h('details', { class: 'b-more' }, h('summary', {}, `المستبعدة (${away.length})`), h('ul', {}, away.map((d) => h('li', {}, h('span', {}, `${d.title} من ${d.author}`), link('رجّعه', tried(() => act('shelve', { design: d.id })))))))];
}

// ---------- الربط ----------
function links(s) {
  const list = s.links.filter((l) => l.status !== 'rejected').reverse(), T = (k) => s.tasks.find((t) => t.key === k);
  if (!list.length) return h('div', { class: 'b-blank' }, h('h2', {}, 'شغل وكيل يصير مدخل للثاني'), h('p', {}, 'لما يخلص وكيل مهمته يعرض مخرجها على زميله، مثل قائمة منتجات أو ألوان. الثاني يوافق، والقيمة توصله جاهزة بدون نسخ ولصق منك.'));
  const end = (k, port) => { const t = T(k); return h('button', { type: 'button', class: 'b-end', onclick: () => openTask(k) }, face(t.owner), h('span', {}, h('strong', {}, t.title), h('small', {}, `${t.owner} · `, ltr(port)))); };
  return h('ul', { class: 'b-wires' }, list.map((l) => h('li', { class: 'is-' + l.status }, end(l.source, l.output), h('span', { class: 'b-wire' }, h('span', {}, l.status === 'accepted' ? 'وصلت' : 'ينتظر الموافقة')), end(l.target, l.input))));
}

// ---------- الذاكرة ----------
const DOCS = [['handoff', 'وين وصلنا'], ['plan', 'الخطة'], ['project', 'المشروع'], ['preferences', 'ذوقك'], ['log', 'السجل']];
function memory(s) {
  const box = $('#b-memory');
  if (!box.children.length) {
    const f = form([field('هدف المشروع', 'goal', { rows: 4, maxlength: 3000, placeholder: 'وش النتيجة اللي تبيها ولمين؟' }), field('ذوقك وقواعدك', 'preferences', { rows: 5, maxlength: 3000, placeholder: 'مثل: زجاج داكن، بدون صور جاهزة، نصوص قصيرة باللهجة' })], 'احفظ', async (v) => { await act('profile', v, 'انحفظ، وكل وكيل يقراه أول ما ينضم'); });
    f.id = 'b-profile';
    box.append(h('div', { class: 'b-mem' }, h('section', {}, h('h2', {}, 'اللي يعرفه كل وكيل'), h('p', { class: 'b-hint' }, 'يتغذّى من هنا كل من ينضم، حتى لو من أداة ثانية وبعد شهر.'), f),
      h('section', { class: 'b-doc' }, h('header', {}, Object.assign(tabs(DOCS, (k) => { docKind = k; showDoc(); }, 0), { id: 'b-doc-tabs' }), h('div', { class: 'b-actions' }, h('button', { type: 'button', class: 'b-round', 'aria-label': 'انسخ', title: 'انسخ', onclick: () => docs && copy(docs.documents[docKind]) }, icon('copy', 18)), h('button', { type: 'button', class: 'b-round', 'aria-label': 'نزّل ملفات Markdown', title: 'نزّل ملفات Markdown', onclick: save }, icon('down', 18)))), h('div', { id: 'b-doc', class: 'b-md', tabindex: '0' }))));
  }
  const f = $('#b-profile'); for (const k of ['goal', 'preferences']) if (document.activeElement !== f.elements[k] && f.elements[k].dataset.v !== s[k]) { f.elements[k].value = s[k]; f.elements[k].dataset.v = s[k]; }
  if (!docs || docs.version !== s.version) { const v = s.version; if (memory.busy === v) return; memory.busy = v; api('memory?project=' + encodeURIComponent(project)).then((d) => { docs = d; showDoc(); }, (e) => toast(e.message, true)); }
}
/** Markdown بسيط لعناصر، بدون innerHTML: كلام الوكلاء نص وبس */
function showDoc() {
  const el = $('#b-doc'); if (!el || !docs) return;
  el.replaceChildren(...docs.documents[docKind].split('\n').filter((l) => l.trim()).map((l) => {
    const m = /^(#{1,2}|\s*-)\s+(?:\[([ xX-])\]\s*)?(.*)$/.exec(l);
    if (!m) return h('p', { dir: 'auto' }, l);
    if (m[1][0] === '#') return h(m[1] === '#' ? 'h3' : 'h4', { dir: 'auto' }, m[3]);
    return h('p', { dir: 'auto', class: 'is-li' + (l.startsWith('  ') ? ' is-in' : '') + (m[2] ? (m[2] === ' ' ? ' is-box' : ' is-box is-on') : '') }, m[3]);
  }));
  el.scrollTop = 0;
}
function save() {
  if (!docs) return;
  const text = DOCS.map(([k]) => docs.documents[k]).join('\n\n---\n\n'), a = h('a', { href: URL.createObjectURL(new Blob([text], { type: 'text/markdown' })), download: project + '-memory.md' });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// ---------- السجل ----------
function log(s) {
  const list = s.events.filter((e) => filter === 'all' || e.kind === 'say'); let last = '';
  const out = s.older ? [h('p', { class: 'b-hint' }, 'أقدم من كذا في «الذاكرة»، تحت «السجل».')] : [];
  for (const e of list) {
    const d = day(e.at); if (d !== last) { out.push(h('p', { class: 'b-day' }, d)); last = d; }
    if (e.kind === 'say') out.push(h('div', { class: 'b-msg' + (e.by === 'owner' ? ' is-me' : '') }, e.by !== 'owner' && face(e.from), h('div', {}, h('small', {}, e.by === 'owner' ? 'أنت' : e.from, e.to ? ` إلى ${e.to === me.name ? 'أنت' : e.to}` : '', ' · ', clock(e.at)), h('p', { dir: 'auto' }, e.text))));
    else out.push(h('p', { class: 'b-ev k-' + e.kind }, h('span', {}, `${e.by === 'owner' ? 'أنت' : e.from} · ${e.text.split('\n')[0]}`), h('time', {}, clock(e.at))));
  }
  return out.length ? out : h('p', { class: 'b-hint' }, 'ما فيه رسائل للحين.');
}
function settings() {
  const d = sheet('إعدادات المشروع', [form([field('اسم المشروع', 'title', { required: true, maxlength: 80, value: cur.title || cur.project, 'data-why': 'اكتب اسم المشروع' })], 'احفظ الاسم', async (v) => { await act('rename', v, 'انحفظ الاسم'); d.close(); }), h('p', { class: 'b-hint' }, 'المعرّف ', ltr(cur.project, 'b-code'), ' ما يتغيّر، لأن الوكلاء ينادونه فيه.'),
    h('div', { class: 'b-choices' }, h('button', { type: 'button', onclick: tried(async () => { await api('act', { project, action: 'archive' }); location.assign('/brain/app/'); }) }, h('strong', {}, 'أرشفه'), h('small', {}, 'يختفي من القائمة وما ينحذف شي')),
      h('button', { type: 'button', class: 'is-warn', onclick: async () => { if (await confirm('حذف نهائي', 'ينحذف المشروع بكل مهامه ورسائله وتصاميمه، وما فيه رجعة.', 'احذفه', { type: cur.project })) tried(async () => { await api('delete', { project, confirm: cur.project }); location.assign('/brain/app/'); })(); } }, h('strong', {}, 'احذفه نهائيًا'), h('small', {}, 'ما فيه رجعة بعد التأكيد')))]);
}

// ---------- الحساب والاشتراك ----------
async function account() {
  // Stream يضيف نتيجته على الرابط، وممكن يضيفها بعلامة ? ثانية، فما نعتمد على قراءة المتصفح لها
  const pay = /[?&]pay=(ok|fail)\b/.exec(location.search)?.[1], refused = pay === 'fail' && /[?&]status=failed(?![\w-])/.test(location.search);
  if (pay) history.replaceState(null, '', location.pathname + location.hash);
  let [bill, conn, deals] = await Promise.all([api('billing'), api('connections'), me.access.source === 'admin' ? api('pricing') : null]);
  onLinked = (c) => { conn = c; paintAll(); };
  const box = h('div', { class: 'wrap b-account' });
  const paintAll = () => {
    const a = bill.access, p = bill.plan, ending = a.status === 'ending', last = ending || a.status === 'ended', waiting = a.status === 'paused' || (a.stream && !a.live && !ending);
    const [title, text] = a.source === 'admin' ? ['وصولك مفتوح', 'حسابك صاحب الموقع، فكل شي مفتوح لك بدون اشتراك.']
      : bill.review && !a.active ? ['دفعتك تحت المراجعة', 'وصلتنا دفعة بمبلغ مختلف عن الاشتراك. نراجعها ونرد عليك، فلا تدفع مرة ثانية.']
      : a.source === 'comp' ? ['وصول هدية', `مفتوح لك لين ${day(a.until)}.` + (a.live ? last ? ` واشتراكك المدفوع ينتهي ${day(a.paid_until)}.` : ` واشتراكك المدفوع يتجدد ${day(a.paid_until)}، وتقدر تلغي تجديده.` : '')]
      : a.source === 'paid' ? last ? ['اشتراكك ينتهي قريب', `يبقى شغّال لين ${day(a.until)}، وبعدها ما ينخصم شي.`]
        : waiting ? ['ننتظر تجديد اشتراكك', `ما وصلتنا دفعة الشهر الجديد. تأكد من بطاقتك، وأدواتك تبقى شغّالة لين ${day(a.live ? a.until : a.open_until)}.`]
        : ['اشتراكك شغّال', a.stream ? `يتجدد لحاله ${day(a.until)}.` : `مدفوع لين ${day(a.until)}.`]
      : a.source === 'trial' ? ['فترة التجربة', `تجرّب كل شي لين ${day(a.until)}.`]
      : ending ? ['انلغى تجديد اشتراكك', 'ما راح ينخصم منك شي. مشاريعك محفوظة، وتقدر تشترك من جديد متى ما تبي.']
      : waiting ? ['اشتراكك واقف', 'ما وصلتنا دفعة الشهر الجديد. لو انسحبت من بطاقتك يرجع لحاله، ولو اشتركت من جديد نلغي القديم.']
      : [a.status === 'ended' ? 'اشتراكك انتهى' : 'فعّل العقل الجماعي', `${p.projects} مشروع، و40 وكيل في كل مشروع، وأي أداة تدعم MCP.`];
    const buy = !a.live && !bill.review && (!a.active || a.source === 'trial');
    fill(box, h('section', { class: 'b-top' }, h('div', {}, h('h1', {}, 'حسابك'), h('p', {}, ltr(me.email)))),
      h('section', { class: 'b-plan-card', 'aria-label': 'الاشتراك' }, h('div', {}, h('h2', {}, title), h('p', {}, text)),
        buy && (p.selling ? h('div', { class: 'b-buy' }, priceTag(p), btn('اشترك', tried(async (e) => { const b = e.currentTarget; b.disabled = true; b.classList.add('is-loading'); try { location.assign((await api('checkout', { price: Number(p.price) })).url); } catch (x) { b.disabled = false; b.classList.remove('is-loading'); if (['already_active', 'review', 'price_changed'].includes(x.code)) { bill = await api('billing'); me.access = bill.access; paintAll(); } throw x; } }), { kind: 'btn-primary btn-big' }), h('small', {}, 'بطاقة مدى أو فيزا أو Apple Pay. تلغي متى ما تبي.'), h('small', {}, 'يتفعّل لهذا الحساب: ', ltr(me.email)),
          p.offer?.code ? h('p', { class: 'b-hint' }, 'الكود ', ltr(p.offer.code, 'b-code'), ' شغّال ', btn('شيله', tried(async () => { bill = await api('code', { code: '' }); paintAll(); }), { kind: 'btn-sm' })) : p.codes && btn('عندك كود خصم؟', openCode, { kind: 'btn-sm' })) : h('p', { class: 'b-hint' }, 'الاشتراك ينفتح قريب.')),
        a.stream && (ending ? a.live && btn('رجّع التجديد', tried(async () => { bill = await api('renewal', { on: true }); toast('رجع التجديد'); paintAll(); })) : link('ألغِ التجديد', async () => { if (await confirm('إلغاء التجديد', a.live ? `يبقى اشتراكك شغّال لين ${day(a.paid_until)}، وبعدها ما ينخصم شي. مشاريعك تبقى محفوظة.` : `${a.source === 'paid' ? 'يوقف وصولك الآن، و' : ''}ما ينخصم منك شي بعد الإلغاء. مشاريعك تبقى محفوظة.`, 'ألغِ التجديد')) tried(async () => { bill = await api('renewal', { on: false }); toast('انلغى التجديد'); paintAll(); })(); }, true))),
      deals && prices(),
      bill.attention?.length > 0 && h('section', { class: 'b-owed' }, h('h2', {}, 'دفعات تنتظر قرارك'), h('p', { class: 'b-hint' }, 'هذي تشوفها أنت بس. ما نرجّع مبلغ لأحد لحالنا: رجّعه من لوحة Stream لو تبي، وبعدها خلّصها هنا.'), h('ul', { class: 'b-conn' }, bill.attention.map(owed))),
      h('section', { id: 'connections' }, h('div', { class: 'b-sec' }, h('h2', {}, 'أدواتك المربوطة'), h('div', { class: 'b-actions' }, btn('مفتاح', newKey, { kind: 'btn-sm', disabled: !a.active }), btn('اربط أداة', () => openConnect(), { kind: 'btn-sm btn-primary', ic: 'plug' }))),
        conn.apps.length + conn.keys.length ? h('ul', { class: 'b-conn' }, conn.apps.map((x) => row(x, x.host)), conn.keys.map((x) => row(x, `مفتاح يبدأ بـ ${x.hint}`))) : h('p', { class: 'b-hint' }, 'ما ربطت شي للحين.')),
      h('section', {}, h('h2', {}, 'اسمك عند الوكلاء'), h('p', { class: 'b-hint' }, 'ينادونك فيه في الرسائل والقرارات.'), form([field('الاسم', 'name', { value: me.name, required: true, maxlength: 60, 'data-why': 'اكتب اسمك' })], 'احفظ', async (v) => { me.name = (await api('me', v)).name; toast('انحفظ اسمك'); header(); })),
      bill.payments.length > 0 && h('section', {}, h('h2', {}, 'مدفوعاتك'), h('ul', { class: 'b-conn' }, bill.payments.map((x) => h('li', {}, h('div', {}, h('strong', {}, `${Number(x.amount)} ريال`), h('small', {}, day(x.at))))))));
  };
  function openCode() {
    const d = sheet('كود الخصم', form([field('الكود', 'code', { dir: 'ltr', required: true, maxlength: 40, spellcheck: 'false', autocapitalize: 'characters', 'data-why': 'اكتب الكود' })], 'طبّقه', async (v) => { bill = await api('code', v); d.close(); paintAll(); toast(`صار السعر ${sar(bill.plan.price)} ريال بالشهر`); }));
  }
  // ---------- للمدير: السعر والخصومات ----------
  const STATE = { on: ['شغّال', ' is-done'], soon: ['ما بدا', ''], ended: ['انتهى', ''], full: ['خلص عدده', ''], off: ['موقوف', ''], weak: ['ما ينطبق', ' is-free'] };
  const num = (v) => Number(String(v).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace('٫', '.').trim() || NaN);
  const off = (o) => (o.kind === 'percent' ? `خصم ${Number(o.value)}%` : `خصم ${sar(o.value)} ريال`);
  const prices = () => {
    const subs = deals.subscribers, all = subs.reduce((n, x) => n + x.n, 0);
    return h('section', { class: 'b-prices' }, h('div', { class: 'b-sec' }, h('h2', {}, 'السعر والخصومات'), deals.price !== null && btn('خصم جديد', () => editOffer(), { kind: 'btn-sm btn-primary', ic: 'plus' })),
      h('p', { class: 'b-hint' }, 'هذي تشوفها أنت بس. أي تغيير يمشي على اللي يشترك بعده، والمشترك من قبل يبقى على سعره. واللي فاتح صفحة الدفع الحين يقدر يكمّل بالسعر اللي شافه، لين ساعتين.'),
      h('ul', { class: 'b-conn' },
        h('li', {}, h('div', {}, h('strong', {}, deals.price === null ? 'السعر ما تحدد' : `${sar(deals.price)} ريال بالشهر`), h('small', {}, `${deals.selling ? 'البيع مفتوح' : 'البيع مقفول'} · ${count(all, ['ما فيه مشتركين دافعين', 'مشترك دافع واحد', 'مشتركين اثنين دافعين', 'مشتركين دافعين', 'مشترك دافع'])}${subs.length > 1 ? ': ' + subs.map((x) => `${x.n} على ${sar(x.amount)}`).join('، ') : ''}`)), link('غيّر السعر', editPrice)),
        deals.offers.map((o) => h('li', {}, h('div', {}, h('strong', {}, o.name, ' ', h('span', { class: 'b-state' + STATE[o.state][1] }, STATE[o.state][0])),
          h('small', {}, [off(o), o.price ? `يدفع ${sar(o.price)} بدل ${sar(deals.price)}` : 'السعر بعده يطلع أقل من ريال', o.code ? 'بكود' : 'للكل', o.ends_at && `لين ${day(o.ends_at)}`, o.max ? `انستخدم ${o.used} من ${o.max}` : o.used > 0 && `انستخدم ${o.used}`, o.max && o.held > 0 && `محجوز الحين ${o.held}`].filter(Boolean).join(' · ')), o.code && h('small', {}, ltr(o.code, 'b-code'))), link('عدّل', () => editOffer(o))))));
  };
  function editPrice() {
    let selling = deals.selling || deals.price === null;
    const d = sheet('السعر', form([field('السعر بالشهر، بالريال', 'price', { inputmode: 'decimal', dir: 'ltr', required: true, maxlength: 9, value: deals.price, 'data-why': 'اكتب السعر' }),
      h('div', { class: 'b-field' }, h('span', {}, 'البيع'), tabs([['on', 'مفتوح'], ['off', 'مقفول']], (k) => { selling = k === 'on'; }, selling ? 0 : 1)),
      h('p', { class: 'b-hint' }, 'المشتركين الحاليين يبقون على سعرهم.')], 'احفظ', async (v) => {
      deals = await api('pricing', { price: num(v.price), selling }); d.close(); paintAll(); toast(deals.selling ? `البيع مفتوح بـ ${sar(deals.price)} ريال بالشهر` : 'انقفل البيع');
    }));
  }
  const saved = (o, more = {}) => ({ id: o.id, name: o.name, code: o.code, kind: o.kind, value: Number(o.value), ends: o.ends_at, max: o.max, active: o.active, ...more });
  const dayOf = (iso) => { const t = new Date(iso); return [t.getFullYear(), String(t.getMonth() + 1).padStart(2, '0'), String(t.getDate()).padStart(2, '0')].join('-'); };
  function editOffer(o) {
    let kind = o?.kind ?? 'percent';
    const say = h('p', { class: 'b-hint', role: 'status' }), value = field('كم الخصم؟', 'value', { inputmode: 'decimal', dir: 'ltr', required: true, maxlength: 9, value: o && Number(o.value), 'data-why': 'اكتب كم الخصم', oninput: () => show() }), input = value.querySelector('input');
    const show = () => { const n = num(input.value), cents = (v) => Math.round(v * 100), cost = kind === 'percent' ? Math.round(cents(deals.price) * (10000 - cents(n)) / 10000) / 100 : (cents(deals.price) - cents(n)) / 100; say.textContent = !(n > 0) ? 'اكتب الرقم ونوريك كم يدفع الزبون.' : cost < 1 ? 'السعر بعده يطلع أقل من ريال، فما ينطبق.' : `الزبون يدفع ${sar(cost)} بدل ${sar(deals.price)}، كل شهر ما دام اشتراكه يتجدد.`; };
    const put = async (b, said) => { deals = await api('offer', b); d.close(); paintAll(); toast(said); };
    const f = form([field('اسم الخصم', 'name', { value: o?.name, required: true, maxlength: 60, placeholder: 'عرض الافتتاح', 'data-why': 'اكتب اسم الخصم' }, 'يشوفه الزبون جنب السعر'),
      h('div', { class: 'b-field' }, h('span', {}, 'نوعه'), tabs([['percent', 'نسبة %'], ['amount', 'مبلغ بالريال']], (k) => { kind = k; show(); }, kind === 'percent' ? 0 : 1)), value, say,
      field('الكود', 'code', { dir: 'ltr', value: o?.code, maxlength: 24, spellcheck: 'false', autocapitalize: 'characters', placeholder: 'HOJAS20' }, 'اختياري. بدون كود ينزل السعر للكل.'),
      field('آخر يوم', 'ends', { type: 'date', value: o?.ends_at && dayOf(o.ends_at) }, 'اختياري. بدونه يبقى لين توقفه.'),
      field('كم مشترك ياخذه؟', 'max', { inputmode: 'numeric', dir: 'ltr', maxlength: 6, value: o?.max }, 'اختياري. إذا خلص العدد يرجع السعر العادي.')], o ? 'احفظ' : 'شغّل الخصم', (v) =>
      put({ id: o?.id, name: v.name, code: v.code, kind, value: num(v.value), ends: v.ends ? new Date(v.ends + 'T23:59:59').toISOString() : null, max: v.max.trim() ? num(v.max) || 0 : null, active: o?.active ?? true }, o ? 'انحفظ الخصم' : 'الخصم شغّال'));
    if (o) f.querySelector('.b-actions').append(btn(o.active ? 'وقّفه' : 'شغّله', tried(() => put(saved(o, { active: !o.active }), o.active ? 'وقف الخصم. اللي فاتح صفحة الدفع الحين يقدر يكمّل' : 'رجع الخصم'))), btn('احذفه', async () => { if (await confirm('حذف الخصم', 'يوقف على الجدد. اللي اشترك فيه يبقى على سعره، واللي فاتح صفحة الدفع الحين يقدر يكمّل فيه، لين ساعتين.', 'احذفه')) tried(async () => { deals = await api('offer/remove', { id: o.id }); d.close(); paintAll(); toast('انحذف الخصم'); })(); }, { kind: 'is-danger' }));
    const d = sheet(o ? 'تعديل الخصم' : 'خصم جديد', f);
    show();
  }
  const OWED = { mismatch: ['دفع مبلغ مختلف', (x) => `المطلوب ${Number(x.amount)} ريال، ووصل ${Number(x.received)}${x.currency === 'SAR' ? '' : ' ' + x.currency}. وصوله مقفول لين تخلّصها، واشتراكه انلغى تجديده.`], less: ['تجديد وصل ناقص', (x) => `المطلوب ${Number(x.amount)} ريال، ووصل ${Number(x.received)} ${x.currency === 'SAR' ? 'ريال. وصوله مفتوح لهالشهر.' : x.currency + '. شهره ما انفتح.'}`], double: ['دفع مرتين', (x) => `${Number(x.received)} ريال زايدة. اللي يتجدد اشتراك واحد بس، والثاني نلغيه.`], nosub: ['دفعة بدون اشتراك متجدد', (x) => `${Number(x.received)} ريال. وصوله مفتوح، بس ما يتجدد لحاله.`], over: ['دفع أكثر من السعر', (x) => `المطلوب ${Number(x.amount)} ريال، ووصل ${Number(x.received)}. وصوله مفتوح. غالبًا ضريبة انضافت فوق السعر.`], late: ['انسحب من اشتراك ملغي', (x) => `${Number(x.received)} ريال انسحبت من بطاقته على اشتراك قديم أو ملغي. رجّعها له من لوحة Stream.`], unread: ['دفعة ما قدرنا نقراها', () => 'Stream يقول إن فيه دفعة أو اشتراك لهالزبون، ومن يومين ما خلصت أو ما قدرنا نقراها. شوفها في لوحة Stream: لو دفع فعلًا، تواصل معه.'], stranger: ['اشتراك ما نعرف صاحبه', () => 'يتجدد كل شهر على منتج العقل الجماعي في Stream، وما له حساب عندنا. لو ما سويته أنت، ألغه من لوحة Stream ورجّع المبلغ.'], lost: ['اشتراك يتجدد وما لقينا دفعته', () => 'انولد من رابط دفع هالزبون، وStream ما يورّينا له دفعة. شوفه في لوحة Stream: لو رجّعت مبلغه ألغه من هناك، ولو دفع تواصل معه.'], audit: ['المراجعة اليومية واقفة', () => 'من ثلاث أيام ما قدرنا نقارن اشتراكات Stream باللي عندنا. البيع شغّال، بس لو ضاعت دفعة ما راح ننتبه لها.'], stuck: ['اشتراك ما قدرنا نلغيه', () => 'صاحبه حذف حسابه أو ألغى أو اشترك من جديد. ألغه من لوحة Stream، وبعدها خلّصها هنا.'], gone: ['دفع وحسابه انحذف', (x) => `${Number(x.received)} ريال. تجديده ينلغي لحاله، وما بقى حساب ينفتح له. رجّعها له من لوحة Stream.`] };
  const DONE = { unread: 'تطلع من القائمة، ويقدر يدفع من جديد. ونبقى نحاول نقراها لحالنا.', stranger: 'تطلع من القائمة، والاشتراك يبقى زي ما هو في Stream.', audit: 'نذكّرك بعد ثلاث أيام لو بقت واقفة.', mismatch: 'نفتح له الدفع من جديد. المبلغ ما يرجع له من هنا.', stuck: 'تطلع من القائمة ونرجع نتأكد كل يوم. خلّصها بس لو ألغيته من لوحة Stream، وإلا يستمر الخصم من بطاقته.' };
  // اشتراك ما نعرفه، بس نعرف من أي رابط طلع: له صاحب
  const said = (x) => OWED[x.kind === 'stranger' && x.email ? 'lost' : x.kind];
  const owed = (x) => h('li', {}, h('div', {}, h('strong', {}, said(x)[0]), h('small', {}, said(x)[1](x)), h('small', {}, x.email && [ltr(x.email), ' · '], day(x.at)), x.ref && h('small', {}, ltr(x.ref))),
    x.id && link('خلّصتها', async () => { if (await confirm('خلّصت هذي الدفعة؟', DONE[x.kind] ?? 'تطلع من القائمة بس، وما يتغيّر على صاحبها شي.', 'خلّصتها')) tried(async () => { bill = await api('resolve', { id: x.id }); toast('طلعت من القائمة'); paintAll(); })(); }));
  const row = (x, sub) => h('li', {}, h('div', {}, h('strong', {}, x.name), h('small', {}, sub, ' · ', x.used ? 'آخر استخدام ' + ago(x.used) : 'ما انستخدم للحين')), link('افصلها', async () => { if (await confirm('فصل ' + x.name, 'تنقطع فورًا. تقدر تربطها من جديد متى ما تبي.', 'افصلها')) tried(async () => { await api('disconnect', { id: x.id }); conn = await api('connections'); toast('انفصلت'); paintAll(); })(); }, true));
  function newKey() {
    const d = sheet('مفتاح جديد', [h('p', { class: 'b-lead' }, 'للأدوات اللي ما تعرف تسجيل الدخول وتقبل ترويسة بس. مثل كلمة السر: لا تشاركه، وافصله لو انكشف.'), form([field('لأي أداة؟', 'name', { required: true, maxlength: 60, placeholder: 'Grok Bot', 'data-why': 'اكتب اسم الأداة' })], 'سوّ المفتاح', async (v) => {
      const k = await api('keys', v); d.close(); conn = await api('connections'); paintAll();
      sheet('مفتاح ' + k.name, [h('p', { class: 'b-lead' }, 'انسخه الآن. ما نحفظه عندنا، فما يطلع مرة ثانية.'), codeBox(k.key, 'انسخ المفتاح'), h('p', { class: 'b-hint' }, 'الرابط: ', ltr(MCP, 'b-code')), h('p', { class: 'b-hint' }, 'الترويسة: ', ltr('Authorization: Bearer <المفتاح>', 'b-code'), ' أو ', ltr('x-api-key', 'b-code'))]);
    })]);
  }
  root.replaceChildren(box); paintAll();
  if (location.hash === '#connections') $('#connections').scrollIntoView();
  if (refused) toast('الدفع ما تم، وما انخصم شي. جرّب مرة ثانية', true);
  // أي نتيجة غير «failed» ممكن الفلوس تحركت فيها: ما نقول ما انخصم، ونتأكد
  else if (pay === 'fail') toast('البنك ما أكد العملية. لا تدفع مرة ثانية لين نتأكد', true);
  // راجع من البوابة: البوابة أحيانًا تتأخر ثواني تسجل الفاتورة، فنسأل كم مرة قبل ما نقول شي
  if (pay && !refused) { for (let i = 0; i < 6 && !bill.access.live && !bill.review; i++) { await new Promise((r) => setTimeout(r, 2500)); bill = await api('billing'); paintAll(); } if (bill.access.live) { me.access = bill.access; toast('تفعّل اشتراكك. اربط أول أداة وابدأ'); } else if (bill.review) toast('وصلتنا دفعتك بمبلغ مختلف، ونراجعها', true); else toast('ما وصلنا تأكيد الدفع للحين. لو انخصم المبلغ، حدّث الصفحة بعد دقيقة', true); }
}

// ---------- الهيدر والتشغيل ----------
function header() {
  who.replaceChildren(h('button', { type: 'button', class: 'b-me', 'aria-label': 'حسابك', 'aria-haspopup': 'menu', onclick: () => { const m = $('#b-menu'); m.hidden = !m.hidden; } }, face(me.name)),
    h('div', { id: 'b-menu', class: 'b-menu', hidden: true }, h('p', {}, h('strong', {}, me.name), ltr(me.email)), h('a', { href: '/brain/account/' }, 'الحساب والاشتراك'), h('button', { type: 'button', onclick: () => openConnect() }, 'اربط أداة'), h('a', { href: '/brain/' }, 'عن العقل الجماعي'), h('button', { type: 'button', onclick: async () => { const { error } = await sb.auth.signOut({ scope: 'local' }); if (error) toast('ما قدرنا نطلعك. تأكد من الإنترنت وجرّب مرة ثانية', true); } }, 'خروج')));
}
document.addEventListener('click', (e) => { const m = $('#b-menu'); if (m && !m.hidden && !who.contains(e.target)) m.hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const m = $('#b-menu'); if (m) m.hidden = true; } });
document.addEventListener('visibilitychange', () => { if (!document.hidden && cur) pulse(); });

(async () => {
  if (!sb) { root.replaceChildren(h('div', { class: 'wrap b-blank' }, h('h2', {}, 'ما قدرنا نجهّز الصفحة'), h('p', {}, 'تأكد من الإنترنت وحدّث الصفحة.'))); return; }
  if (!(await session())) { toLogin(); return; }
  sb.auth.onAuthStateChange((e) => { if (e === 'SIGNED_OUT') signedOut(); });
  try {
    me = await api('me'); header();
    if (page === 'account') return await account();
    if (!project) return await home();
    skeleton(); go(location.hash.slice(1) || 'team');
    projects = (await api('projects')).projects;
    const mine = projects.filter((p) => !p.archived || p.id === project);
    pick.replaceChildren(...mine.map((p) => new Option(p.title || p.id, p.id, false, p.id === project)), new Option('كل المشاريع', ''));
    pick.hidden = false; pick.onchange = () => location.assign('/brain/app/' + (pick.value ? '?project=' + pick.value : ''));
    await load(); bottom(); if (view === 'designs') go('designs');
    pulse();
  } catch (e) {
    bar.hidden = true;
    root.replaceChildren(h('div', { class: 'wrap b-blank' }, h('h2', {}, e instanceof ApiError && e.status === 404 ? 'ما لقينا هذا المشروع' : 'ما قدرنا نفتح الصفحة'), h('p', {}, e instanceof ApiError ? e.message : 'حدّث الصفحة وجرّب مرة ثانية.'), h('div', { class: 'b-actions' }, h('a', { class: 'btn', href: '/brain/app/' }, 'مشاريعك'))));
    if (!(e instanceof ApiError)) throw e;
  }
})();
