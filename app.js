(() => {
  "use strict";

  // Fallback, falls die Seite nicht unter <owner>.github.io/<repo>/ läuft (z. B. lokal).
  const CONFIG = window.JULE.CONFIG;
  const IMG_EXT = /\.(jpe?g|png|webp|gif|avif)$/i;
  const HEIC_EXT = /\.(heic|heif)$/i;

  const R = window.RECEIPT;
  const CATS = window.CATS;
  const items = R.items.map(it => ({ ...it, sum: Math.round(it.q * it.p * 100) / 100 }));
  const drinks = items;

  const eur = (n, d = 2) => n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }) + " €";
  const num = (n, d = 0) => n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
  const $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Plausibilitätscheck: Summe der Zeilen muss zur Getränkesumme passen, sonst laut scheitern.
  const computed = items.reduce((s, it) => s + it.sum, 0);
  if (Math.abs(computed - R.total) > 0.005) {
    console.error(`Getränkesumme passt nicht: berechnet ${computed.toFixed(2)} vs. erwartet ${R.total.toFixed(2)}`);
  }

  // ---------- Aggregationen ----------
  const byCat = {};
  for (const it of items) {
    const c = byCat[it.cat] ||= { key: it.cat, sum: 0, q: 0, liters: 0 };
    c.sum += it.sum; c.q += it.q; c.liters += (it.l || 0) * it.q;
  }
  const catList = Object.values(byCat).sort((a, b) => b.q - a.q);
  const drinkCats = catList;
  const drinkCount = drinks.reduce((s, it) => s + it.q, 0);
  const sortNames = new Set(drinks.map(it => it.name.replace(/ \(.*\)$/, ""))).size;

  // ---------- KPIs ----------
  const kpiSet = (id, val, fmt) => { const e = document.getElementById(id); e.dataset.count = val; e.dataset.fmt = fmt; };
  kpiSet("kpi-drinks", drinkCount, "int");
  kpiSet("kpi-year", drinkCount / 40, "dec1");
  kpiSet("kpi-sorts", sortNames, "int");
  kpiSet("kpi-beer", byCat.beer.liters, "dec1");

  function countUp(e) {
    const target = parseFloat(e.dataset.count);
    const fmt = e.dataset.fmt || (e.dataset.suffix ? "eur" : "int");
    const show = v => e.textContent = fmt === "eur" ? eur(v) : fmt === "dec1" ? num(v, 1) : num(Math.round(v));
    if (reduceMotion) return show(target);
    const t0 = performance.now(), dur = 1400;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
      show(target * ease);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- Donut ----------
  const svg = $("#donut"), legend = $("#legend");
  const NS = "http://www.w3.org/2000/svg";
  let a0 = -Math.PI / 2;
  const arc = (r1, r2, s, e) => {
    const p = (r, a) => [100 + r * Math.cos(a), 100 + r * Math.sin(a)];
    const large = e - s > Math.PI ? 1 : 0;
    const [x1, y1] = p(r2, s), [x2, y2] = p(r2, e), [x3, y3] = p(r1, e), [x4, y4] = p(r1, s);
    return `M${x1} ${y1}A${r2} ${r2} 0 ${large} 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 ${large} 0 ${x4} ${y4}Z`;
  };
  const setFocus = key => {
    svg.classList.toggle("focus", !!key);
    svg.querySelectorAll("path").forEach(p => p.classList.toggle("hot", p.dataset.k === key));
    legend.querySelectorAll("li").forEach(li => li.classList.toggle("hot", li.dataset.k === key));
    const c = byCat[key];
    $("#donut-val").textContent = c ? num(c.q) : num(drinkCount);
    $("#donut-lbl").textContent = c ? `${CATS[key].emoji} ${CATS[key].label} · ${num(c.q / drinkCount * 100, 0)} %` : "Getränke";
  };
  for (const c of drinkCats) {
    const share = c.q / drinkCount, a1 = a0 + share * Math.PI * 2;
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", arc(58, 96, a0 + 0.008, a1 - 0.008));
    path.setAttribute("fill", CATS[c.key].color);
    path.dataset.k = c.key;
    const t = document.createElementNS(NS, "title");
    t.textContent = `${CATS[c.key].label}: ${c.q}×`;
    path.appendChild(t);
    svg.appendChild(path);
    a0 = a1;

    const li = el("li", null, `<span class="sw" style="background:${CATS[c.key].color}"></span><span>${CATS[c.key].emoji} ${CATS[c.key].label}</span><span class="val">${c.q}×</span>`);
    li.dataset.k = c.key;
    legend.appendChild(li);
  }
  [svg, legend].forEach(root => {
    root.addEventListener("mouseover", e => { const k = e.target.closest("[data-k]")?.dataset.k; if (k) setFocus(k); });
    root.addEventListener("click", e => { const k = e.target.closest("[data-k]")?.dataset.k; if (k) setFocus(k); });
    root.addEventListener("mouseleave", () => setFocus(null));
  });

  // ---------- Top 10 ----------
  const merged = {};
  for (const it of drinks) {
    const n = it.name.replace(/ \(.*\)$/, "");
    (merged[n] ||= { name: n, q: 0, cat: it.cat }).q += it.q;
  }
  const top = Object.values(merged).sort((a, b) => b.q - a.q).slice(0, 10);
  const maxQ = top[0].q;
  const bars = $("#topbars");
  for (const t of top) {
    const li = el("li", null, `<span class="name">${CATS[t.cat].emoji} ${t.name}</span><span class="track"><span class="fill" style="background:${CATS[t.cat].color}" data-w="${t.q / maxQ * 100}">${t.q}×</span></span>`);
    bars.appendChild(li);
  }

  // ---------- MVP / Koffein ----------
  const espressoShots = items.filter(it => it.cat === "coffee" || it.name === "Espresso Martini")
    .reduce((s, it) => s + it.q * (it.name === "Espresso doppelt" ? 2 : 1), 0);
  $("#caf-shots").textContent = espressoShots;

  // ---------- Liter ----------
  const L = k => byCat[k]?.liters || 0;
  const literCards = [
    { k: "beer", label: "Bier", sub: "Fast ein ganzes 50-Liter-Fass – nur eben verteilt auf 105 Gläser.", color: "var(--c-beer)" },
    { k: "bubbles", label: "Blubber", sub: "Genug, um viereinhalb Wasserkocher mit Crémant zu füllen. Bitte nicht nachmachen.", color: "var(--c-bubbles)" },
    { k: "soft", label: "Wasser & Softdrinks", sub: "Klingt nach viel. Wartet auf Kapitel 7.", color: "var(--c-soft)" },
    { k: "wine", label: "Wein & Schorle", sub: "Die Weißwein-Fraktion: klein, aber sehr konsequent.", color: "var(--c-wine)" }
  ];
  const maxL = Math.max(...literCards.map(c => L(c.k)));
  const litersBox = $("#liters");
  for (const c of literCards) {
    const card = el("div", "glass", `<div class="vessel"><div class="liquid" style="background:${c.color}" data-h="${L(c.k) / maxL * 100}"></div></div><div><div class="big">${num(L(c.k), 1)}<small> l</small></div><div>${c.label}</div><div class="sub">${c.sub}</div></div>`);
    litersBox.appendChild(card);
  }

  // ---------- Hydration ----------
  const water = items.filter(it => /^Wasser/.test(it.name)).reduce((s, it) => s + it.q, 0);
  const booze = items.filter(it => ["beer", "bubbles", "wine", "cocktail", "shot"].includes(it.cat)).reduce((s, it) => s + it.q, 0);
  $("#vs-water").dataset.count = water;
  $("#vs-booze").dataset.count = booze;
  $("#ratio-water").dataset.w = water / (water + booze) * 100;
  $("#hydro-text").innerHTML = `Auf jedes Wasser kamen <b>${num(booze / water, 1)}</b> alkoholische Getränke. Die alte Regel „ein Glas Wasser pro Drink“ wurde damit zu <b>${num(water / booze * 100)} %</b> erfüllt. Das reicht nicht ganz für die Versetzung, aber für eine gute Geschichte.`;
  $("#tug-caf").dataset.w = espressoShots / booze * 100;
  $("#tug-zzz").dataset.w = 100;
  $("#tug-caf-n").textContent = espressoShots + "×";
  $("#tug-zzz-n").textContent = booze + "×";

  // ---------- Awards ----------
  const shots = items.filter(it => it.cat === "shot");
  const awards = [
    { em: "🥂", h: "Die Anstoß-Brigade", p: `66 Gläser Crémant – <b>${num(66 / 40, 2)}</b> pro Lebensjahr. Angestoßen wurde gründlich, und zwar auf jedes einzelne.` },
    { em: "🍺", h: "Die Zwickel-Lobby", p: `${byName("Zwickel")} Zwickel gegen ${byName("Pils")} Pils. Naturtrüb hat gewonnen, und niemand hat Nachzählung beantragt.` },
    { em: "🎳", h: "The Dude", p: "Drei White Russians. Irgendwer hier hat den Abend mit großer innerer Ruhe verbracht." },
    { em: "🌊", h: "Die Deich-Patrioten", p: "5× Deichbruch. In Wilhelmsburg nimmt man das wörtlich – zum Glück nur flüssig." },
    { em: "🧉", h: "Die Nachtschicht", p: "3× Club-Mate. Wer auf einer Party Mate bestellt, hat noch etwas vor. Oder muss morgen früh raus." },
    { em: "🦄", h: "Die Solisten", p: "Je <b>ein</b> Moscow Mule, Mojito, Obstler und Limoncello. Und eine Himbeerlimonade. Menschen mit einem sehr eigenen Plan." },
    { em: "🚗", h: "Team Vernunft", p: `${items.filter(it => it.cat === "nabeer").reduce((s, it) => s + it.q, 0)} alkoholfreie Biere. Irgendwer musste ja alle heil nach Hause bringen. Danke.` },
    { em: "☕", h: "Die Kaffee-Puristen", p: "Fünfmal wurde Kaffee bestellt – ganz ohne Wodka drin. Die Mutigsten des Abends." },
    { em: "🕵️", h: "Der große Unbekannte", p: "Ein Kurzer ist auf dem Bon unlesbar verwischt. Der Fall bleibt offen. Der Täter auch." },
    { em: "🌙", h: "Der letzte Mensch am Tresen", p: "Ein kleines Pils, letzte Zeile auf dem Bon. Wer es war? Fragt das Geburtstagskind." }
  ];
  function byName(prefix) { return items.filter(it => it.name.startsWith(prefix)).reduce((s, it) => s + it.q, 0); }
  const aw = $("#awards");
  for (const a of awards) aw.appendChild(el("div", "award", `<div class="em">${a.em}</div><h3>${a.h}</h3><p>${a.p}</p>`));

  // ---------- Kassenbon ----------
  const lines = $("#lines"), chips = $("#chips");
  for (const it of items) {
    const li = el("li", null, `<span class="dot" style="background:${CATS[it.cat].color}"></span><span>${it.name}${it.note ? `<span class="note">↳ ${it.note}</span>` : ""}</span><span class="amt">${it.q}×</span>`);
    li.dataset.k = it.cat;
    lines.appendChild(li);
  }
  $("#paper-total").textContent = num(drinkCount);
  const chipKeys = ["all", ...catList.map(c => c.key)];
  for (const k of chipKeys) {
    const b = el("button", "chip", k === "all" ? "Alles" : `${CATS[k].emoji} ${CATS[k].label}`);
    b.type = "button"; b.dataset.k = k; b.setAttribute("aria-pressed", k === "all");
    chips.appendChild(b);
  }
  chips.addEventListener("click", e => {
    const b = e.target.closest(".chip"); if (!b) return;
    chips.querySelectorAll(".chip").forEach(c => c.setAttribute("aria-pressed", c === b));
    const k = b.dataset.k;
    lines.querySelectorAll("li").forEach(li => li.classList.toggle("dim", k !== "all" && li.dataset.k !== k));
    $("#paper-total").textContent = num(k === "all" ? drinkCount : byCat[k].q);
  });

  // ---------- Slide-Reveal + Dots ----------
  const slides = [...document.querySelectorAll(".slide")];
  const dots = $(".dots");
  slides.forEach((s, i) => {
    if (!s.id) s.id = "s" + (i + 1);
    const a = el("a", null, `<span>${s.dataset.title}</span>`);
    a.href = "#" + s.id; a.setAttribute("aria-label", s.dataset.title);
    dots.appendChild(a);
  });
  const fired = new WeakSet();
  const onEnter = s => {
    s.classList.add("in");
    if (fired.has(s)) return;
    fired.add(s);
    s.querySelectorAll("[data-count]").forEach(countUp);
    s.querySelectorAll(".fill[data-w], .ratio span[data-w], .tug-bar span[data-w]").forEach(f => f.style.width = f.dataset.w + "%");
    s.querySelectorAll(".liquid[data-h]").forEach(f => f.style.height = Math.max(6, f.dataset.h * 0.92) + "%");
    if (s.classList.contains("mvp")) burst(0.5, 0.4, 60);
  };
  const io = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (en.isIntersecting) {
        onEnter(en.target);
        const i = slides.indexOf(en.target);
        dots.querySelectorAll("a").forEach((d, j) => d.classList.toggle("on", i === j));
      }
    }
  }, { threshold: 0, rootMargin: "-30% 0px -30% 0px" });
  slides.forEach(s => io.observe(s));

  // ---------- Konfetti ----------
  const cv = $("#confetti"), ctx = cv.getContext("2d");
  let parts = [], running = false;
  const colors = ["#f2c65c", "#ff7a6b", "#a77bf0", "#5cc6d6", "#f7e3a3", "#d65d7a"];
  const resize = () => { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; };
  addEventListener("resize", resize); resize();
  function burst(x = 0.5, y = 0.3, n = 140) {
    if (reduceMotion) return;
    const d = devicePixelRatio;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, sp = (4 + Math.random() * 9) * d;
      parts.push({ x: x * cv.width, y: y * cv.height, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 6 * d,
        w: (6 + Math.random() * 6) * d, h: (8 + Math.random() * 10) * d, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
        c: colors[i % colors.length], life: 0 });
    }
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const d = devicePixelRatio;
    parts = parts.filter(p => p.y < cv.height + 40 && p.life < 400);
    for (const p of parts) {
      p.vy += 0.25 * d; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life++;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life / 8))); ctx.restore();
    }
    if (parts.length) requestAnimationFrame(tick); else { running = false; ctx.clearRect(0, 0, cv.width, cv.height); }
  }
  setTimeout(() => { burst(0.25, 0.35); burst(0.75, 0.35); }, 400);
  $(".confetti-btn").addEventListener("click", e => burst(e.clientX / innerWidth, e.clientY / innerHeight, 120));
  $("#again").addEventListener("click", () => { burst(0.2, 0.5); burst(0.5, 0.3); burst(0.8, 0.5); });

  // ---------- Lightbox ----------
  const lb = $("#lightbox"), lbImg = $("#lb-img"), lbCount = $("#lb-count");
  let lbList = [], lbIdx = 0, showTimer = null;
  function openLb(list, idx) {
    lbList = list; lbIdx = idx; render(); lb.hidden = false; document.body.style.overflow = "hidden";
    lb.querySelector(".lb-close").focus();
  }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ""; stopShow(); }
  function render() {
    const it = lbList[lbIdx];
    lbImg.src = it.src; lbImg.alt = it.alt;
    lbCount.textContent = lbList.length > 1 ? `${lbIdx + 1} / ${lbList.length}${showTimer ? " · Diashow" : ""}` : "";
    lb.querySelector(".lb-prev").hidden = lb.querySelector(".lb-next").hidden = lbList.length < 2;
    const nxt = lbList[(lbIdx + 1) % lbList.length]; if (nxt) new Image().src = nxt.src;
  }
  const go = d => { lbIdx = (lbIdx + d + lbList.length) % lbList.length; render(); };
  function stopShow() { clearInterval(showTimer); showTimer = null; }
  lb.querySelector(".lb-close").addEventListener("click", closeLb);
  lb.querySelector(".lb-prev").addEventListener("click", () => { stopShow(); go(-1); });
  lb.querySelector(".lb-next").addEventListener("click", () => { stopShow(); go(1); });
  lb.addEventListener("click", e => { if (e.target === lb) closeLb(); });
  addEventListener("keydown", e => {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowRight") { stopShow(); go(1); }
    if (e.key === "ArrowLeft") { stopShow(); go(-1); }
  });
  let tx = null;
  lb.addEventListener("touchstart", e => { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", e => {
    if (tx == null) return;
    const dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) { stopShow(); go(dx < 0 ? 1 : -1); }
  });

  // ---------- Galerie ----------
  const { repoInfo, decryptToken, putFile } = window.JULE;
  const gal = $("#gallery"), status = $("#gallery-status"), showBtn = $("#slideshow-btn"), upBtn = $("#upload-btn");
  const photos = [];
  const uploadOn = !!window.UPLOAD_CONFIG;

  async function loadPhotos() {
    const { owner, repo } = repoInfo();
    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${CONFIG.photoDir}`, { headers: { Accept: "application/vnd.github+json" } });
      if (res.status === 404) return [];
      if (!res.ok) throw new Error(`GitHub API ${res.status}`);
      // download_url (raw.githubusercontent.com) ist sofort nach dem Upload verfügbar, ohne auf das Pages-Deployment zu warten.
      return (await res.json()).filter(f => f.type === "file").map(f => ({ name: f.name, url: f.download_url }));
    } catch (err) {
      console.warn("Foto-Liste über GitHub API fehlgeschlagen, versuche photos.json:", err);
      try {
        const res = await fetch("photos.json", { cache: "no-store" });
        if (!res.ok) throw new Error(`photos.json ${res.status}`);
        return (await res.json()).map(n => ({ name: n, url: `${CONFIG.photoDir}/${encodeURIComponent(n)}` }));
      } catch (err2) {
        console.error("Auch photos.json nicht verfügbar:", err2);
        return null;
      }
    }
  }

  function renderGallery() {
    gal.innerHTML = "";
    if (!photos.length) {
      status.textContent = "";
      gal.appendChild(el("div", "empty", uploadOn
        ? "Noch keine Fotos hier. 📷<br>Sei die erste Person und tippe auf <b>Fotos hinzufügen</b>."
        : "Noch keine Fotos hier. 📷<br>Bilder einfach in den Ordner <code>photos/</code> des Repositories hochladen – sie erscheinen dann automatisch."));
      showBtn.disabled = true;
      return;
    }
    status.textContent = `${photos.length} Fotos · antippen zum Vergrößern`;
    photos.forEach((p, i) => {
      p.alt = `Foto ${i + 1} vom Fest`;
      const b = el("button");
      b.type = "button"; b.setAttribute("aria-label", `${p.alt} vergrößern`);
      const img = el("img"); img.src = p.src; img.alt = p.alt; img.loading = "lazy"; img.decoding = "async";
      b.appendChild(img);
      b.addEventListener("click", () => openLb(photos, i));
      gal.appendChild(b);
    });
    showBtn.disabled = false;
  }
  showBtn.addEventListener("click", () => {
    if (!photos.length) return;
    openLb(photos, 0);
    stopShow();
    showTimer = setInterval(() => go(1), 3500);
    render();
  });

  (async () => {
    const entries = await loadPhotos();
    if (entries === null) {
      status.textContent = "";
      gal.appendChild(el("div", "empty", "Die Fotoliste konnte gerade nicht geladen werden (GitHub-Limit?). Bitte in ein paar Minuten neu laden."));
      return;
    }
    const heic = entries.filter(f => HEIC_EXT.test(f.name)).length;
    entries.filter(f => IMG_EXT.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true }))
      .forEach(f => photos.push({ src: f.url, name: f.name }));
    renderGallery();
    if (location.hash === "#fotos") requestAnimationFrame(() => $("#fotos").scrollIntoView({ behavior: "instant" }));
    if (heic) console.warn(`${heic} HEIC-Datei(en) in photos/ werden übersprungen – Browser außer Safari zeigen HEIC nicht an. Bitte als JPG exportieren.`);
  })();

  // ---------- Upload ----------
  const MAX_EDGE = 2000;
  const dlg = $("#up-dlg"), pwIn = $("#up-pw"), fileIn = $("#up-files"), list = $("#up-list"), pwMsg = $("#up-pw-msg");
  const PW_KEY = "jule40-pw";
  let token = null, busy = false;

  if (uploadOn) upBtn.hidden = false;
  try { pwIn.value = localStorage.getItem(PW_KEY) || ""; } catch { /* Speicher nicht verfügbar – dann eben neu eintippen */ }
  upBtn.addEventListener("click", () => dlg.showModal());
  $("#up-close").addEventListener("click", () => { if (!busy) dlg.close(); });

  async function unlock() {
    if (token) return token;
    const pw = pwIn.value.trim();
    if (!pw) throw new Error("Bitte zuerst das Party-Passwort eingeben.");
    try { token = await decryptToken(window.UPLOAD_CONFIG, pw); }
    catch { throw new Error("Passwort stimmt nicht – frag beim Geburtstagskind nach."); }
    try { localStorage.setItem(PW_KEY, pw); } catch { /* egal */ }
    return token;
  }

  // Zeichnen auf Canvas verkleinert das Bild, dreht es laut EXIF richtig und entfernt alle Metadaten (inkl. GPS).
  function toJpeg(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const k = Math.min(1, MAX_EDGE / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? resolve(b) : reject(new Error("Bild konnte nicht umgewandelt werden.")), "image/jpeg", 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Format wird von diesem Browser nicht unterstützt (HEIC? Am iPhone in Safari klappt es).")); };
      img.src = url;
    });
  }
  const blobToB64 = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = () => rej(r.error); r.readAsDataURL(b); });

  fileIn.addEventListener("change", async () => {
    const files = [...fileIn.files];
    fileIn.value = "";
    if (!files.length || busy) return;
    pwMsg.textContent = "";
    try { await unlock(); } catch (e) { pwMsg.textContent = e.message; pwIn.focus(); return; }
    busy = true;
    let ok = 0;
    for (const f of files) {
      const li = el("li", null, `<span class="up-name"></span><span class="up-state">wartet …</span>`);
      li.querySelector(".up-name").textContent = f.name;
      list.prepend(li);
      const state = li.querySelector(".up-state");
      try {
        state.textContent = "verkleinern …";
        const jpg = await toJpeg(f);
        state.textContent = "hochladen …";
        const name = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg`;
        await putFile(token, `${CONFIG.photoDir}/${name}`, await blobToB64(jpg), "Foto über die Website hinzugefügt");
        photos.push({ src: URL.createObjectURL(jpg), name });
        state.textContent = "✓ fertig"; li.classList.add("ok"); ok++;
      } catch (e) {
        console.error("Upload fehlgeschlagen:", f.name, e);
        state.textContent = "✕ " + e.message; li.classList.add("err");
        if (/Token/.test(e.message)) { token = null; break; }
      }
    }
    busy = false;
    if (ok) { renderGallery(); burst(0.5, 0.3, 80); }
  });
})();
