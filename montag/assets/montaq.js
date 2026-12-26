(() => {
  "use strict";

  const API = (window.MONTAQ_API || "").replace(/\/$/, "");

  // زيارة الصفحة (بدون كوكيز)
  if (API && !/localhost|127\.0\.0\.1/.test(location.hostname)) {
    let ref = "";
    try { if (document.referrer) { const h = new URL(document.referrer).hostname; if (h !== location.hostname) ref = h; } } catch (e) { /* */ }
    fetch(API + "/site-track", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ t: "visit", section: "montag", ref }), keepalive: true }).catch(() => {});
  }
  const form = document.getElementById("waitlist-form");
  if (!form) return;

  // ---- مصدر الزائر: src و post و ref و utm تنحفظ مع التسجيل ----
  const params = new URLSearchParams(location.search);
  const KEYS = ["src", "post", "ref", "utm_source", "utm_medium", "utm_campaign"];
  const tracked = {};
  KEYS.forEach((k) => {
    let v = (params.get(k) || "").trim().slice(0, 60);
    try {
      if (v) sessionStorage.setItem("mq_" + k, v);
      else v = sessionStorage.getItem("mq_" + k) || "";
    } catch (e) { /* التخزين ممنوع: عادي */ }
    tracked[k] = v;
  });
  if (tracked.ref && !tracked.src) tracked.src = "ref"; // جاي من رابط دعوة
  KEYS.forEach((k) => { if (form.elements[k]) form.elements[k].value = tracked[k]; });

  // ---- التحقق ----
  const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;
  // أرقام عربية-هندية إلى لاتينية
  const toLatin = (s) => Array.from(s, (c) => {
    const n = c.charCodeAt(0);
    if (n >= 0x0660 && n <= 0x0669) return String(n - 0x0660);
    if (n >= 0x06f0 && n <= 0x06f9) return String(n - 0x06f0);
    return c;
  }).join("");

  const setError = (name, msg) => {
    const el = form.querySelector('[data-error-for="' + name + '"]');
    if (el) el.textContent = msg || "";
    const input = form.elements[name];
    if (input && input.setAttribute) input.setAttribute("aria-invalid", msg ? "true" : "false");
  };
  const formError = document.getElementById("form-error");
  const clearErrors = () => {
    ["name", "email", "phone", "consent"].forEach((n) => setError(n, ""));
    formError.hidden = true;
    formError.textContent = "";
  };
  const showFormError = (msg) => {
    formError.textContent = msg;
    formError.hidden = false;
  };

  const validate = () => {
    const e = {};
    if (form.elements.name.value.trim().length < 2) e.name = "اكتب اسمك";
    if (!EMAIL_RE.test(form.elements.email.value.trim())) e.email = "اكتب إيميل صحيح";
    const phone = toLatin(form.elements.phone.value).replace(/[\s-]/g, "");
    if (phone && !/^05\d{8}$/.test(phone)) e.phone = "الرقم بصيغة 05xxxxxxxx";
    if (!form.elements.consent.checked) e.consent = "لازم توافق عشان نتواصل معك";
    return e;
  };

  // ---- الاستبيان: سؤال واحد بكل مرة، والصفحة كلها هو بس ----
  const btn = document.getElementById("submit-btn");
  const steps = Array.from(form.querySelectorAll(".q"));
  const total = steps.length;
  const nextBtn = document.getElementById("survey-next");
  const backBtn = document.getElementById("survey-back");
  const stepNo = document.getElementById("survey-step");
  const stepCount = document.getElementById("step-count");
  const bar = document.getElementById("survey-bar");
  const intro = document.getElementById("intro");
  const surveyCard = document.getElementById("survey-card");
  let cur = 0;

  const showStep = (i, moveFocus) => {
    cur = Math.max(0, Math.min(total - 1, i));
    steps.forEach((s, k) => { s.hidden = k !== cur; });
    if (intro) intro.hidden = cur !== 0; // العنوان على أول سؤال بس
    stepNo.textContent = String(cur + 1);
    bar.style.width = ((cur + 1) / total) * 100 + "%";
    backBtn.hidden = cur === 0;
    nextBtn.hidden = cur === total - 1;
    btn.hidden = cur !== total - 1;
    if (!moveFocus) return;
    if (window.scrollY > 0) window.scrollTo(0, 0);
    // السؤال الأخير: المؤشر على الاسم. الباقي: على أول خيار (للوحة المفاتيح)
    const target = cur === total - 1 ? form.elements.name : steps[cur].querySelector("input");
    if (target) target.focus({ preventScroll: true });
  };

  nextBtn.addEventListener("click", () => showStep(cur + 1, true));
  backBtn.addEventListener("click", () => showStep(cur - 1, true));
  // سؤال باختيار واحد: ينتقل لحاله بعد الاختيار
  steps.forEach((s, k) => {
    if (!s.hasAttribute("data-auto")) return;
    s.addEventListener("change", () => setTimeout(() => { if (cur === k) showStep(k + 1, true); }, 220));
  });
  showStep(0, false);

  // ---- الإرسال ----
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    // Enter قبل آخر سؤال = التالي
    if (cur < total - 1) return showStep(cur + 1, true);
    clearErrors();

    const errors = validate();
    const first = Object.keys(errors)[0];
    if (first) {
      Object.entries(errors).forEach(([k, v]) => setError(k, v));
      const el = form.elements[first];
      if (el && el.focus) el.focus();
      return;
    }

    if (!API || API.includes("YOUR-PROJECT-REF")) {
      showFormError("التسجيل ما انفعّل بعد. حاول مرة ثانية بعد شوي.");
      return;
    }

    const body = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim().toLowerCase(),
      phone: toLatin(form.elements.phone.value).replace(/[\s-]/g, ""),
      platforms: Array.from(form.querySelectorAll('input[name="platforms"]:checked')).map((i) => i.value),
      content_type: (form.querySelector('input[name="content_type"]:checked') || {}).value || "",
      monthly_volume: (form.querySelector('input[name="monthly_volume"]:checked') || {}).value || "",
      consent: true,
      website: form.elements.website.value,
    };
    KEYS.forEach((k) => { body[k] = form.elements[k].value; });

    btn.disabled = true;
    const label = btn.textContent;
    btn.textContent = "جاري التسجيل";

    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 15000);
    try {
      const res = await fetch(API + "/montaq-signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: ctl.signal,
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok && data.ok) return showThanks(data);

      if (res.status === 400 && data.fields) {
        Object.entries(data.fields).forEach(([k, v]) => setError(k, v));
        const f = Object.keys(data.fields)[0];
        if (form.elements[f] && form.elements[f].focus) form.elements[f].focus();
      } else if (res.status === 409 && data.error === "duplicate") {
        // شخص واحد = تسجيل واحد
        const field = data.field === "phone" ? "phone" : "email";
        setError(field, field === "phone"
          ? "هذا الرقم سبق وسجّل عندنا."
          : "هذا الإيميل سبق وسجّل عندنا.");
        showFormError("لو هذا أنت، فأنت مسجّل من قبل وبنعلمك أول ما نطلق.");
        if (form.elements[field] && form.elements[field].focus) form.elements[field].focus();
      } else if (res.status === 429) {
        showFormError("جربت أكثر من مرة بوقت قصير. حاول بعد ساعة.");
      } else {
        showFormError("صار خطأ عندنا. حاول مرة ثانية بعد شوي.");
      }
    } catch (err) {
      showFormError("ما وصلنا طلبك، تأكد من الإنترنت وحاول مرة ثانية.");
    } finally {
      clearTimeout(timer);
      btn.disabled = false;
      btn.textContent = label;
    }
  });

  // ---- بعد التسجيل: رسالة الشكر والأسئلة الشائعة (بنفس الشاشة). رابط الدعوة موقّف ----
  function showThanks() {
    const thanks = document.getElementById("thanks");
    surveyCard.hidden = true;
    stepCount.hidden = true;
    bar.style.width = "100%";
    thanks.hidden = false;
    window.scrollTo(0, 0);
    thanks.focus({ preventScroll: true });
  }

  // ---- أزرار النسخ ----
  document.querySelectorAll("[data-copy]").forEach((b) => {
    b.addEventListener("click", async () => {
      const src = document.querySelector(b.dataset.copy);
      const text = src.value !== undefined ? src.value : src.textContent;
      try {
        await navigator.clipboard.writeText(text);
      } catch (e) {
        const r = document.createRange();
        if (src.select) src.select();
        else { r.selectNodeContents(src); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
        document.execCommand("copy");
      }
      const old = b.textContent;
      b.textContent = "تم النسخ";
      setTimeout(() => { b.textContent = old; }, 2000);
    });
  });
})();
