/* ==========================================================
   صدقة جارية — السكربت الرئيسي
   يعتمد على duas-data.js (DEFAULT, PHOTO, DUAS)
   الفهرس: 1) أدوات  2) بيانات الشخص  3) الصورة  4) الأدعية
           5) المشاركة والنموذج  6) الحركة  7) التلاوة  8) آمين
   ========================================================== */
(() => {
"use strict";

/* ---------- 1) أدوات ---------- */
const $ = s => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const safe = fn => { try { return fn(); } catch (e) { return undefined; } };
const store = {
  get: k => safe(() => localStorage.getItem(k)),
  set: (k, v) => safe(() => { localStorage.setItem(k, v); return true; })
};
const bump = b => { b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump"); };

/* ظهور تدريجي عند التمرير */
const io = "IntersectionObserver" in window
  ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .08, rootMargin: "0px 0px 80px 0px" })
  : null;
const reveal = (node, i = 0) => {
  node.classList.add("reveal");
  node.style.setProperty("--d", (i % 4) * 0.05 + "s");
  io ? io.observe(node) : node.classList.add("in");
};

/* ---------- 2) بيانات الشخص (من الرابط أو الافتراضي) ---------- */
const q = new URLSearchParams(location.search);
const person = {
  name: (q.get("name") || DEFAULT.name).slice(0, 60),
  gender: ["m", "f"].includes(q.get("g")) ? q.get("g") : DEFAULT.gender
};
const N = person.name, f = person.gender === "f";

$("#name").textContent = N;
$("#sub").textContent = f ? "رحمها الله وغفر لها" : "رحمه الله وغفر له";
$("#ask").textContent = f ? "لا تنسوها من صالح دعائكم" : "لا تنسوه من صالح دعائكم";
$("#go-dua").textContent = f ? "ادعُ لها الآن" : "ادعُ له الآن";
$("#f-name").value = N;
$("#f-g").value = person.gender;
document.title = "صدقة جارية | " + N;
$("#year").textContent = Math.max(2026, new Date().getFullYear());

/* ---------- 3) الصورة ---------- */
/* المحفوظة على الجهاز لهذا الاسم، وإلا الصورة المدمجة للاسم الأساسي */
const PK = "sadaqa:photo:";
const stored = store.get(PK + N) || "";
const photoSrc = stored === "none" ? "" : (stored || (N === DEFAULT.name ? PHOTO : ""));
if (photoSrc) {
  const img = $("#photo");
  img.onload = () => { img.hidden = false; img.parentElement.classList.add("has-photo"); };
  img.alt = "صورة " + N;
  img.decoding = "async";
  img.src = photoSrc;
}

let pendingPhoto;
const shrink = file => new Promise((ok, no) => {
  const r = new FileReader();
  r.onerror = no;
  r.onload = () => {
    const im = new Image();
    im.onerror = no;
    im.onload = () => {
      const k = Math.min(1, 480 / Math.max(im.width, im.height)), c = document.createElement("canvas");
      c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      ok(c.toDataURL("image/jpeg", .85));
    };
    im.src = r.result;
  };
  r.readAsDataURL(file);
});
$("#f-photo").onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try { pendingPhoto = await shrink(file); $("#msg").textContent = "تم اختيار الصورة، اضغط «افتح الصفحة» لتطبيقها"; }
  catch (err) { pendingPhoto = undefined; $("#msg").textContent = "تعذر قراءة هذه الصورة، جرّب صورة أخرى"; }
};
$("#f-rm").onclick = () => { pendingPhoto = "none"; $("#f-photo").value = ""; $("#msg").textContent = "ستُحذف الصورة عند الضغط على «افتح الصفحة»"; };

/* ---------- 4) الأدعية ---------- */
const pron = s => s.replaceAll("~u", f ? "هَا" : "هُ").replaceAll("~i", f ? "هَا" : "هِ");
const duaList = $("#s-dua");
const frag = document.createDocumentFragment();
const copyTexts = new WeakMap();

DUAS.forEach(([title, raw, src, cls], i) => {
  const text = pron(raw);
  const c = el("article", "card" + (cls ? " " + cls + "-card" : ""));
  const b = el("button", "count", "نسخ الدعاء");
  c.append(el("h3", "tag", title), el("p", cls || "text", text), el("p", "src", src), b);
  copyTexts.set(b, text + "\n\n" + src);
  reveal(c, i);
  frag.append(c);
});
duaList.append(frag);

/* نسخ الدعاء: مستمع واحد لكل الأزرار */
duaList.addEventListener("click", async e => {
  const b = e.target.closest(".count"); if (!b) return;
  try { await navigator.clipboard.writeText(copyTexts.get(b)); b.textContent = "تم النسخ ✓"; }
  catch (err) { b.textContent = "حدد النص وانسخه"; }
  bump(b);
});

/* ---------- 5) المشاركة والنموذج ---------- */
$("#share").onclick = () => window.open("https://wa.me/?text=" + encodeURIComponent(`صدقة جارية لـ ${N}، شاركونا الدعاء:\n${location.href}`), "_blank", "noopener");
$("#copy").onclick = async () => {
  try { await navigator.clipboard.writeText(location.href); $("#msg").textContent = "تم نسخ الرابط"; }
  catch (e) { $("#msg").textContent = "انسخ الرابط يدويًا: " + location.href; }
  bump($("#copy"));
};
$("#form").onsubmit = e => {
  e.preventDefault();
  const n = $("#f-name").value.trim(); if (!n) return;
  if (pendingPhoto !== undefined && !store.set(PK + n, pendingPhoto)) { $("#msg").textContent = "تعذر حفظ الصورة على الجهاز"; return; }
  const qs = "?" + new URLSearchParams({ name: n, g: $("#f-g").value });
  if (qs === location.search) location.reload(); else location.search = qs;
};
$("#go-dua").onclick = () => duaList.scrollIntoView({ behavior: "smooth" });

/* ---------- 6) الحركة ---------- */
["#dua-title", ".intro", ".note"].forEach((sel, i) => reveal($(sel), i));
document.querySelectorAll("footer > *").forEach((n, i) => reveal(n, i));
reveal($("#amen-box"), 1);

/* نقاط الضوء في الهيرو (عددها مخفّض لتخفيف الحمل) */
const hero = $(".hero"), dots = document.createDocumentFragment();
for (let i = 0; i < 8; i++) {
  const d = el("span", "dot"), z = 3 + Math.random() * 4;
  d.style.cssText = `left:${Math.random() * 100}%;width:${z}px;height:${z}px;animation-duration:${9 + Math.random() * 10}s;animation-delay:${-Math.random() * 14}s`;
  dots.append(d);
}
hero.prepend(dots);

/* الحديث كلمة كلمة */
const hd = $("#hadith-text");
const words = hd.textContent.trim().split(/\s+/);
hd.textContent = "";
words.forEach((w, i) => { const s = el("span", "w", w); s.style.animationDelay = (.3 + i * .05) + "s"; hd.append(s, " "); });

/* شريط التقدم أثناء التمرير */
const bar = $("#bar");
let maxScroll = 0, ticking = false;
const measure = () => { maxScroll = document.documentElement.scrollHeight - innerHeight; };
measure();
addEventListener("resize", measure, { passive: true });
addEventListener("load", measure);
addEventListener("scroll", () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => { bar.style.transform = `scaleX(${maxScroll > 0 ? Math.min(1, scrollY / maxScroll) : 0})`; ticking = false; });
}, { passive: true });

/* تأثير الموجة عند الضغط على أي زر */
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const r = b.getBoundingClientRect(), z = Math.max(r.width, r.height) * 2, s = el("span", "rip");
  s.style.cssText = `width:${z}px;height:${z}px;left:${e.clientX - r.left - z / 2}px;top:${e.clientY - r.top - z / 2}px`;
  b.append(s); setTimeout(() => s.remove(), 550);
});

/* ---------- 7) التلاوة ---------- */
/* سورة البقرة بصوت مشاري العفاسي: تبدأ مع أول ضغطة أو لمسة وتتكرر */
const audio = $("#quran-audio"), rec = $("#recite"), POS = "sadaqa:audio-pos";
const ICON_PLAY = `<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>`;
const ICON_PAUSE = `<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" fill="currentColor" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>`;

audio.addEventListener("loadedmetadata", () => {
  const t = Number(store.get(POS));
  if (t > 0 && t < audio.duration - 5) audio.currentTime = t;
}, { once: true });

let lastPos = 0;
audio.ontimeupdate = () => {
  if (Math.abs(audio.currentTime - lastPos) > 5) { lastPos = audio.currentTime; store.set(POS, lastPos); }
};
audio.onplay = audio.onpause = () => {
  rec.setAttribute("aria-pressed", String(!audio.paused));
  rec.innerHTML = audio.paused ? ICON_PLAY : ICON_PAUSE;
};

const play = () => { if (audio.error) audio.load(); return audio.play(); };
rec.onclick = () => { stopAutoStart(); audio.paused ? play().catch(() => {}) : audio.pause(); };

/* التشغيل التلقائي مع أول تفاعل، ثم تُزال المستمعات فلا تُعيد التشغيل بعد الإيقاف اليدوي */
const EVS = ["pointerup", "keydown", "touchend"];
function stopAutoStart() { EVS.forEach(ev => document.removeEventListener(ev, autoStart, true)); }
function autoStart(e) {
  if (e.target.closest && e.target.closest("#recite")) return;
  stopAutoStart();
  if (audio.paused) play().catch(() => {});
}
EVS.forEach(ev => document.addEventListener(ev, autoStart, true));

/* محاولة تشغيل مبكرة بعد اكتمال تحميل الصفحة حتى لا تتأخر الواجهة */
addEventListener("load", () => setTimeout(() => {
  if (audio.paused) play().then(stopAutoStart).catch(() => {});
}, 800));

/* ---------- 8) آمين ---------- */
const AK = "sadaqa:amen:" + N, an = $("#amen-n");
let amenCount = Number(store.get(AK)) || 0;
const showAmen = () => { an.textContent = amenCount ? `قلت «آمين» ${amenCount.toLocaleString("ar-EG")} مرة على هذا الجهاز` : ""; };
showAmen();

$("#amen").addEventListener("click", e => {
  amenCount++; store.set(AK, amenCount);
  showAmen(); bump(an);
  const r = e.currentTarget.getBoundingClientRect(), sparks = document.createDocumentFragment();
  for (let i = 0; i < 7; i++) {
    const s = el("span", "spark", "✦");
    s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top}px;--dx:${(Math.random() - .5) * 150}px;--dy:${-60 - Math.random() * 90}px;animation-delay:${i * .03}s`;
    sparks.append(s); setTimeout(() => s.remove(), 1200);
  }
  document.body.append(sparks);
});
})();
