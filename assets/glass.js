/* v25: الزجاج. شيئين بس، وكلهم WebGL:
   1) حقل الضوء: خطوط الشعار الثلاث كضوء كبير يتحرك ببطء ورا الصفحة كلها. هو اللي يخلي الألواح تبان زجاج.
   2) ألواح الشعار: زجاج سميك يكسر الضوء اللي وراه، ويتحول من الشعار إلى تايم لاين، ثم إلى موقع. نفس الرسّام لمشهد الواجهة ولكروت الدورات.
   app.js يستخدمه من window.GLASS. جهاز بدون WebGL: خلفية CSS ثابتة والشعار مرسوم عادي. */
(() => {
  const root = document.documentElement;
  const phone = matchMedia('(pointer: coarse)');
  const only = !!(document.currentScript && 'slabs' in document.currentScript.dataset);   // ألواح بس بدون ضوء الصفحة، على مسرح غامق
  // راكان يبي الحركة في المنصة حتى لو الجهاز طالب «تقليل الحركة» (v12). hojas.store يمشي على إعداد الجهاز
  const calm = only ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const isLight = () => (!only && root.getAttribute('data-theme') === 'light' ? 1 : 0);

  // ---------- دالة الضوء (مشتركة: الخلفية ترسمها، والألواح تكسرها) ----------
  const FIELD = `
  uniform vec2 uView; uniform float uT, uScroll, uLight, uGain;
  float rbar(vec2 p, vec2 b) { vec2 q = abs(p) - b + b.y; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - b.y; }
  float lit(vec2 q, vec2 c, vec2 b, out float e) {
    vec2 r = q - c; r.y = mod(r.y + .65, 1.3) - .65;
    float d = rbar(r, b); e = exp(-abs(d) * 46.);
    return smoothstep(.10, -.05, d) * .72 + exp(-max(d, 0.) * 5.2) * .34;
  }
  vec3 field(vec2 px) {
    float A = clamp(uView.x / uView.y, .62, 1.9);
    vec2 p = vec2((px.x / uView.x - .5) * A, px.y / uView.y - .5);
    vec2 q = vec2(p.x * .94 + p.y * .34, p.y * .94 - p.x * .34);
    q.y += uScroll * .00016 + uT * .006;
    float e1, e2, e3, w = clamp(A * .5, .34, .8);
    float c = lit(q, vec2(.46 * w + .20 * sin(uT * .071 + 4.2), -.43), vec2(w * .60, .070), e3);
    float a = lit(q, vec2(-.30 * w + .16 * sin(uT * .10), -.04), vec2(w * .98, .096), e1);
    float b = lit(q, vec2(.40 * w + .18 * sin(uT * .083 + 2.1), .40), vec2(w * .78, .062), e2);
    a *= uGain; b *= uGain; c *= uGain; e1 *= uGain; e2 *= uGain; e3 *= uGain;
    vec3 dk = vec3(.043, .043, .052) + vec3(.026, .190, .232) * (a + e1 * .24) + vec3(.345, .062, .082) * (b + e2 * .26) + vec3(.222, .176, .120) * (c + e3 * .24);
    dk *= 1. - .34 * smoothstep(.25, 1.1, length(p));
    vec3 lt = vec3(.925, .918, .902);
    lt = mix(lt, vec3(.690, .855, .868), min(1., a * 1.02)); lt = mix(lt, vec3(.980, .755, .710), min(1., b * .94)); lt = mix(lt, vec3(1., .965, .880), min(1., c));
    lt += (e1 + e2 + e3) * .035;
    return mix(dk, lt, uLight);
  }`;
  const VS = `#version 300 es
  void main() { vec2 p = vec2(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1.); gl_Position = vec4(p, 0., 1.); }`;
  const FS_FIELD = `#version 300 es
  precision highp float; uniform vec2 uRes; out vec4 o;${FIELD}
  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  void main() {
    vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes * uView;
    o = vec4(field(px) + (hash(gl_FragCoord.xy) - .5) / 170., 1.);
  }`;
  const FS_SLAB = `#version 300 es
  precision highp float;
  uniform vec2 uRes, uOrg, uTilt, uHead; uniform float uDpr, uS, uK, uA; uniform vec4 uB[7]; uniform float uC[7]; out vec4 o;${FIELD}
  const vec3 EMB = vec3(.900, .262, .290);
  float sdB(vec2 p, vec4 b) { float r = min(min(b.z, b.w), .085); vec2 q = abs(p - b.xy) - b.zw + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
  float map(vec2 p) {
    float d = 1e3;
    for (int i = 0; i < 7; i++) { if (uB[i].z < .004 || uB[i].w < .004) continue; float e = sdB(p, uB[i]), h = max(uK - abs(d - e), 0.) / uK; d = min(d, e) - h * h * uK * .25; }
    return d;
  }
  float tint(vec2 p) { float s = 0., w = 1e-4; for (int i = 0; i < 7; i++) { if (uB[i].z < .004) continue; float k = exp(-max(sdB(p, uB[i]), -.02) * 34.); s += k * uC[i]; w += k; } return s / w; }
  // اللي ورا الزجاج: الضوء، وشبكة نقاط، وراس التشغيل الأحمر. ينكسرون على حواف الألواح
  vec3 scene(vec2 p) {
    vec3 c = field(uOrg + uRes / uDpr * .5 + p * uS);
    vec2 g = fract(p * 9.2) - .5; float dots = smoothstep(.115, .06, length(g)) * exp(-dot(p, p) * 1.35);
    c += mix(vec3(.30, .285, .26), vec3(-.26), uLight) * dots;
    float ln = smoothstep(.013, .006, abs(p.x - uHead.x)) * step(abs(p.y), .80) + smoothstep(.052, .040, length((p - vec2(uHead.x, -.80)) * vec2(1., .86)));
    return mix(c, EMB, min(1., ln) * uHead.y);
  }
  void main() {
    vec2 css = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr, p = (css - uRes / uDpr * .5) / uS;
    float w = 1. / (1. - dot(p, uTilt)); vec2 q = p * w;
    float px = w / (uS * uDpr), d = map(q);
    // برا الألواح: ظلها، والضوء الأحمر اللي يمر من الزجاج، والنقاط
    float sh = smoothstep(.26, -.06, map(q - vec2(0., .115)));
    float gt = tint(q - vec2(0., .10));
    float edge = 1. - smoothstep(.86, 1., max(abs(css.x / (uRes.x / uDpr) - .5), abs(css.y / (uRes.y / uDpr) - .5)) * 2.);
    vec2 g = fract(p * 9.2) - .5; float dots = smoothstep(.115, .06, length(g)) * exp(-dot(p, p) * 1.35) * .55;
    float ln = (smoothstep(.013, .006, abs(p.x - uHead.x)) * step(abs(p.y), .80) + smoothstep(.052, .040, length((p - vec2(uHead.x, -.80)) * vec2(1., .86)))) * uHead.y;
    float sa = sh * mix(.42, .13, uLight);
    vec4 outc = vec4(EMB * gt * sh * mix(.26, .30, uLight), sa + gt * sh * uLight * .16);
    vec4 dc = mix(vec4(.62, .59, .54, 1.) * dots * .5, vec4(.12, .12, .11, 1.) * dots * .42, uLight);
    outc = outc * (1. - dc.a * .6) + dc; outc = mix(outc, vec4(EMB, 1.), min(1., ln)); outc *= edge;
    float a = smoothstep(px * .9, -px * .9, d);
    // سماكة اللوح: وجه ثاني مزاح مع الميل
    vec2 sft = uTilt * .20 + vec2(0., .042); float d2 = map(q - sft), side = smoothstep(px, -px, d2) * (1. - a);
    if (side > .001) {
      vec3 sc = scene(p + uTilt * .3) * mix(.72, .80, uLight) + mix(vec3(.045), vec3(0.), uLight); sc = mix(sc, EMB * mix(.40, .82, uLight), gt * .8);
      outc = mix(outc, vec4(sc, 1.) , side * .92);
    }
    if (a > .001) {
      vec2 e = vec2(px * 1.6, 0.); vec2 gr = vec2(map(q + e.xy) - d, map(q + e.yx) - d); gr /= max(length(gr), 1e-5);
      float t = clamp(-d / .062, 0., 1.), iv = 1. - t, z = sqrt(max(0., 1. - iv * iv));
      vec3 n = normalize(vec3(gr * iv, z * .92 + .10));
      vec2 off = -gr * pow(iv, 1.7) * .27 - p * .045;
      vec3 bg = vec3(scene(p + off).r, scene(p + off * 1.10).g, scene(p + off * 1.22).b);
      float tn = tint(q);
      vec3 cl = mix(bg * 1.34 + vec3(.052, .050, .048), mix(bg, vec3(1.), .34), uLight);
      float lum = dot(bg, vec3(.3, .55, .15));
      cl = mix(cl, mix(EMB * (.50 + lum * 1.5), mix(EMB, vec3(1., .70, .68), .16 + lum * .12), uLight), tn * .86);
      vec3 H1 = normalize(vec3(-.55, -.78, .62) + vec3(0., 0., 1.)), H2 = normalize(vec3(.62, .70, .50) + vec3(0., 0., 1.));
      float s1 = pow(max(dot(n, H1), 0.), 46.), s2 = pow(max(dot(n, H2), 0.), 34.);
      vec2 nd = normalize(gr + 1e-5);
      float rim = pow(iv, 3.2) * (.20 + .80 * max(dot(nd, normalize(vec2(-.5, -.86))), 0.));
      cl += vec3(1., .985, .955) * (s1 * mix(.58, .55, uLight) * step(.001, iv) + rim * mix(.62, .70, uLight)) + mix(vec3(1., .72, .66), vec3(1.), uLight) * s2 * iv * .30;
      cl *= 1. - mix(.20, .10, uLight) * pow(iv, 1.4) * max(dot(nd, normalize(vec2(.4, .9))), 0.);
      float band = q.x * .82 + q.y * .57 - (fract(uT * .055) * 5.2 - 2.6);
      cl += (smoothstep(.17, .0, abs(band)) * .070 + smoothstep(.045, .0, abs(band - .27)) * .055) * t;
      cl += smoothstep(px * 2.4, 0., abs(d2)) * .07 * t;
      outc = mix(outc, vec4(cl, 1.), a);
    }
    o = outc * uA;
  }`;

  // ---------- أدوات WebGL ----------
  // التجهيز يصير بخيط كرت الشاشة ونسأله كل شوي «خلصت؟»، فالصفحة ما توقف وهو يجهّز (كانت توقف ثانية بجوال بطيء)
  async function program(gl, fs) {
    const ext = gl.getExtension('KHR_parallel_shader_compile'), p = gl.createProgram();
    const sh = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); return o; }); gl.linkProgram(p);
    do { await new Promise((r) => setTimeout(r, 24)); } while (ext && !gl.isContextLost() && !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR));
    if (gl.isContextLost()) throw new Error('context lost');
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader ' + sh.map((o) => gl.getShaderInfoLog(o)).join(' ') + gl.getProgramInfoLog(p));
    const u = {}; return { p, u: (n) => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n))) };
  }
  let gain = 1;
  const ctx = (cv, alpha) => cv.getContext('webgl2', { alpha, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'low-power' });

  // ---------- الحلقة الوحدة: كل اللي يرسم بالصفحة يمر منها، وتوقف والتبويب مخفي ----------
  const items = new Set(); let raf = 0, t0 = performance.now(), clock = 7, lastT = t0, slow = 0, seenN = 0, quality = 1;
  function loop(now) {
    raf = 0; const dt = Math.min(.1, (now - lastT) / 1000); lastT = now; clock += dt * (calm.matches ? .45 : 1);
    // جهاز ضعيف: ننزّل الدقة بدل ما تتقطع الصفحة
    if (dt < .099 && items.size) { slow += dt; if (++seenN >= 45) { if (slow / seenN > .030 && quality > .5) { quality *= .78; items.forEach((i) => i.size && i.size()); } slow = 0; seenN = 0; } }
    let live = false;
    for (const it of items) { if (it.dead && it.dead()) { items.delete(it); if (it.free) it.free(); continue; } if (it.on()) { it.draw(clock, dt); live = true; } }
    if (live && document.visibilityState === 'visible') raf = requestAnimationFrame(loop);
  }
  const wake = () => { if (!raf && document.visibilityState === 'visible') { lastT = performance.now(); raf = requestAnimationFrame(loop); } };
  document.addEventListener('visibilitychange', wake);
  const view = () => [document.documentElement.clientWidth || innerWidth, phone.matches ? screen.height : innerHeight];   // بالجوال شريط العنوان يطلع ويختفي: نثبّت الطول عشان الضوء ما يقفز

  // ---------- 1) حقل الضوء ----------
  async function startField() {
    const cv = document.createElement('canvas'); cv.id = 'field'; cv.setAttribute('aria-hidden', 'true');
    const gl = ctx(cv, false); if (!gl) return;
    let P = await program(gl, FS_FIELD);
    document.body.prepend(cv); root.classList.add('lit');
    let V = view(), skip = 0, tick = 0, want = 1;
    const size = () => { V = view(); const k = (phone.matches ? .30 : .40) * quality; cv.width = Math.max(2, Math.round(V[0] * k)); cv.height = Math.max(2, Math.round(V[1] * k)); };
    size(); gl.useProgram(P.p);
    addEventListener('resize', () => { const n = view(); if (n[0] !== V[0] || Math.abs(n[1] - V[1]) > 1) { size(); wake(); } });
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); items.delete(it); }); cv.addEventListener('webglcontextrestored', async () => { try { P = await program(gl, FS_FIELD); gl.useProgram(P.p); items.add(it); wake(); } catch (e) { /* تبقى خلفية CSS */ } });
    const it = {
      size, on: () => true,
      draw(t) {
        if (!(tick++ % 30)) want = document.querySelector('main .land, main .auth, main .paid') ? 1 : .6;
        gain += (want - gain) * .06;
        if ((skip = (skip + 1) % 2)) return;   // نص السرعة تكفي: الضوء بطيء
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform2f(P.u('uRes'), cv.width, cv.height); gl.uniform2f(P.u('uView'), V[0], V[1]); gl.uniform1f(P.u('uT'), t); gl.uniform1f(P.u('uScroll'), calm.matches ? 0 : scrollY); gl.uniform1f(P.u('uLight'), isLight()); gl.uniform1f(P.u('uGain'), gain);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
    items.add(it); wake();
  }

  // ---------- 2) الألواح ----------
  // الأشكال: سبع ألواح دايم [من x، إلى x، المركز y، نص الارتفاع، أحمر؟]. المقاس من -1 إلى 1
  const R = (x0, x1, y, hh, c) => [(x0 + x1) / 2, y, (x1 - x0) / 2, hh, c || 0];
  const SHAPES = {
    // الشعار: خط من لوحين، خط أحمر من ثلاث، وخط من لوحين (متداخلين فيبانون خط واحد)
    logo: (t) => { const a = .10 * Math.sin(t * 1.1), b = .10 * Math.sin(t * .9 + 1.4), c = .16 * Math.sin(t * 1.3 + 2.6);
      return [R(-.78, -.20 + a, -.60, .150), R(-.46, .12 + a, -.60, .150), R(-.40 + b, .10, 0, .150, 1), R(-.10, .42, 0, .150, 1), R(.24, .78, 0, .150, 1), R(-.78, -.42 + c, .60, .150), R(-.62, -.16 + c, .60, .150)]; },
    // تايم لاين: كل صف مقاطع، والمقطع يرتفع لما يمر عليه راس التشغيل
    time: (t, h) => hop([R(-.96, -.16, -.46, .135), R(-.06, .60, -.46, .135), R(-.78, -.30, 0, .135), R(-.20, .34, 0, .135, 1), R(.44, .96, 0, .135), R(-.96, -.50, .46, .135), R(-.40, .74, .46, .135)], h),
    time2: (t, h) => hop([R(-.96, -.48, -.46, .135), R(-.38, .86, -.46, .135), R(-.96, -.10, 0, .135), R(0, .40, 0, .135, 1), R(.50, .96, 0, .135), R(-.70, .06, .46, .135), R(.16, .96, .46, .135)], h),
    // أعمدة تنط زي منحنى الحركة
    beat: (t) => Array.from({ length: 7 }, (_, i) => { const v = .22 + .42 * Math.pow(.5 + .5 * Math.sin(t * 2.3 - i * .74), 1.6); return [-.9 + i * .3, .66 - v, .098, v, i === 3 ? 1 : 0]; }),
    // خانة أمر: يكتب فكرته
    ask: () => [R(-.92, -.30, 0, .150), R(-.60, 0, 0, .150), R(-.30, .30, 0, .150), R(.56, .90, 0, .115, 1), R(0, .44, 0, .150), R(-.92, -.50, 0, .150), R(-.2, .44, 0, .150)],
    // موقع: شريط، عنوان، زر، صورة، وثلاث بطاقات
    site: (t) => { const p = .012 * Math.max(0, Math.sin(t * 2.1)); return [R(-.98, .98, -.70, .078), R(-.98, .10, -.32, .165), R(-.98, -.375, .50, .205), R(-.98 - p, -.44 + p, .055, .085 + p, 1), R(.20, .98, -.17, .315), R(-.305, .305, .50, .205), R(.375, .98, .50, .205)]; },
  };
  function hop(b, h) { return b.map(([x, y, w, hh, c]) => { const k = h == null ? 0 : Math.max(0, 1 - Math.abs(h - x) / (w + .10)); const s = k * k * (3 - 2 * k); return [x, y - s * .022, w, hh + s * .030, c]; }); }

  // dark: مسرح غامق حتى لو الصفحة فاتحة (نافذة الإعلان).
  // steps: [[الشكل، كم ثانية]]. mirror: الموقع والتايم لاين ينقلبون مع العربي
  function slabs(host, { steps, onStep, drift, still, dark }) {
    const cv = document.createElement('canvas'); cv.className = 'slabs'; cv.setAttribute('aria-hidden', 'true');
    const gl = ctx(cv, true); if (!gl) return null;
    let P = null; const setup = async () => { P = null; const n = await program(gl, FS_SLAB); gl.useProgram(n.p); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); P = n; };
    host.append(cv);
    let W = 0, H = 0, dpr = 1, seen = true, k = 0, since = 0, age = 9, mx = 0, my = 0, tx = 0, ty = 0;
    const cur = SHAPES[steps[0][0]](clock, null).map((b) => [...b, 0, 0, 0, 0, 0]);   // المكان والسرعة لكل لوح
    const size = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(phone.matches ? 2 : 1.75, devicePixelRatio || 1) * quality; W = r.width; H = r.height; cv.width = Math.max(2, Math.round(W * dpr)); cv.height = Math.max(2, Math.round(H * dpr)); };
    const ro = new ResizeObserver(() => { size(); wake(); }); ro.observe(cv);
    const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; if (seen) wake(); }, { rootMargin: '60px' }); io.observe(cv);
    const move = (e) => { if (e.pointerType === 'touch') return; mx = (e.clientX / innerWidth - .5) * 2; my = (e.clientY / innerHeight - .5) * 2; };
    addEventListener('pointermove', move, { passive: true });
    let lost = false; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
    cv.addEventListener('webglcontextrestored', () => { lost = false; setup().then(wake, () => {}); });
    const A = new Float32Array(28), C = new Float32Array(7);
    const it = {
      size, on: () => seen && !lost && P && W > 0, dead: () => !cv.isConnected && it.born && performance.now() - it.born > 1500, born: performance.now(),
      free() { ro.disconnect(); io.disconnect(); removeEventListener('pointermove', move); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
      draw(t, dt) {
        if (!cv.isConnected) return;
        const r = cv.getBoundingClientRect(), [name, dur] = steps[k];
        since += dt; age += dt;
        if (!still && steps.length > 1 && since > dur) { k = (k + 1) % steps.length; since = 0; age = 0; if (onStep) onStep(k, steps[k][1]); }
        const isT = /^time/.test(name), hx = isT ? -1.02 + 2.04 * Math.min(1, since / (dur - .5)) : -1.02;
        const rtl = root.dir !== 'ltr' && (isT || name === 'site' || name === 'ask'), f = rtl ? -1 : 1;
        const goal = SHAPES[name](t, isT ? hx : null), out = drift && !calm.matches ? Math.min(1.15, Math.max(0, scrollY / (H * 1.15))) : 0;
        for (let i = 0; i < 7; i++) {
          const g = goal[i], c = cur[i], go = age > i * .045 ? 1 : 0;
          for (let j = 0; j < 5; j++) {
            let want = g[j]; if (j === 0) want = want * f;
            if (!go) continue;
            const v = 5 + j, st = j === 4 ? 60 : 92, dm = j === 4 ? 15 : 13.5;   // نابض: يوصل ويهتز شوي زي الزجاج السايل
            for (let s = 0; s < 2; s++) { const hdt = Math.min(.02, dt / 2); c[v] += ((want - c[j]) * st - c[v] * dm) * hdt; c[j] += c[v] * hdt; }
          }
          const dir = (g[1] < -.2 ? -1 : g[1] > .2 ? 1 : 0) || (i % 2 ? 1 : -1);
          A[i * 4] = c[0] + dir * out * out * (1.1 + i * .08); A[i * 4 + 1] = c[1] + g[1] * out * .55; A[i * 4 + 2] = Math.max(0, c[2]); A[i * 4 + 3] = Math.max(0, c[3]); C[i] = Math.min(1, Math.max(0, c[4]));
        }
        const idle = calm.matches ? 0 : 1;
        tx += ((mx * .15 + Math.sin(t * .42) * .055 * idle) - tx) * Math.min(1, dt * 4); ty += ((my * .13 + Math.cos(t * .36) * .050 * idle - out * .2) - ty) * Math.min(1, dt * 4);
        const V = view(), u = P.u, melt = .020 + .26 * Math.max(0, 1 - age / .75);
        gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(u('uRes'), cv.width, cv.height); gl.uniform1f(u('uDpr'), cv.width / W); gl.uniform2f(u('uOrg'), r.left, r.top); gl.uniform2f(u('uView'), V[0], V[1]);
        gl.uniform1f(u('uT'), t); gl.uniform1f(u('uScroll'), calm.matches ? 0 : scrollY); gl.uniform1f(u('uLight'), dark ? 0 : isLight()); gl.uniform1f(u('uGain'), Math.max(.8, gain));
        gl.uniform1f(u('uS'), Math.min(W / 2.44, H / 2.12)); gl.uniform1f(u('uK'), melt); gl.uniform1f(u('uA'), 1 - Math.max(0, out - .35) / .8);
        gl.uniform2f(u('uTilt'), tx, ty); const ha = isT ? Math.min(1, age * 3) * Math.min(1, Math.max(0, (dur - since) * 3)) : 0; gl.uniform2f(u('uHead'), hx * f, ha * (1 - out));
        gl.uniform4fv(u('uB[0]'), A); gl.uniform1fv(u('uC[0]'), C);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
    if (onStep) onStep(0, steps[0][1]);
    const ready = setup().then(() => { it.born = performance.now(); items.add(it); wake(); });
    ready.catch((e) => { console.warn('slabs', e); it.free(); cv.remove(); });
    return { cv, wake, ready };
  }

  // ---------- 3) لمعة الماوس على حواف الزجاج (كمبيوتر بس) ----------
  if (!only && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let last = null;
    addEventListener('pointermove', (e) => {
      const el = e.target.closest && e.target.closest('.card, .tile, .crs, .plan, .kpi, .arow, .hm-c, .frag, .ask, .get-opt, .idea-card, .lab-c, .btn');
      if (last && last !== el) last.classList.remove('glint');
      last = el; if (!el) return;
      const r = el.getBoundingClientRect(); el.style.setProperty('--gx', e.clientX - r.left + 'px'); el.style.setProperty('--gy', e.clientY - r.top + 'px'); el.classList.add('glint');
    }, { passive: true });
  }

  document.addEventListener('ac-theme', wake);
  addEventListener('scroll', wake, { passive: true });
  window.GLASS = { slabs, wake };
  // الضوء يبدأ بعد ما تنرسم الصفحة أول مرة
  if (!only) requestAnimationFrame(() => setTimeout(() => startField().catch((e) => console.warn('field', e)), 0));
})();
