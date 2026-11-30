(() => {
  "use strict";

  const CONFIG = window.JULE.CONFIG;
  const IMG_EXT = /\.(jpe?g|png|webp|gif|avif)(\.enc)?$/i;
  const HEIC_EXT = /\.(heic|heif)$/i;

  const R = window.RECEIPT;
  const CATS = window.CATS;
  const items = R.items.map(it => ({ ...it, sum: Math.round(it.q * it.p * 100) / 100 }));

  const num = (n, d = 0) => n.toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
  const $ = s => document.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Plausibilitätscheck: Summe der Zeilen muss zur Getränkesumme passen, sonst laut scheitern.
  const computed = items.reduce((s, it) => s + it.sum, 0);
  if (Math.abs(computed - R.total) > 0.005) {
    console.error(`Getränkesumme passt nicht: berechnet ${computed.toFixed(2)} vs. erwartet ${R.total.toFixed(2)}`);
  }

  // ---------- Kennzahlen ----------
  const sumQ = f => items.filter(f).reduce((s, it) => s + it.q, 0);
  const byCat = {};
  for (const it of items) {
    const c = byCat[it.cat] ||= { key: it.cat, q: 0, liters: 0 };
    c.q += it.q; c.liters += (it.l || 0) * it.q;
  }
  const catList = Object.values(byCat).sort((a, b) => b.q - a.q);
  const drinkCount = sumQ(() => true);
  const baseName = n => n.replace(/ \(.*\)$/, "");
  const merged = {};
  for (const it of items) (merged[baseName(it.name)] ||= { name: baseName(it.name), q: 0, cat: it.cat }).q += it.q;
  const sortNames = Object.keys(merged).length;
  const top5 = Object.values(merged).sort((a, b) => b.q - a.q).slice(0, 5);
  const K = {
    drinks: drinkCount,
    perYear: drinkCount / 40,
    sorts: sortNames,
    beer: byCat.beer.q,
    beerL: byCat.beer.liters,
    bubblesL: byCat.bubbles.liters,
    zwickel: sumQ(it => it.name.startsWith("Zwickel")),
    pils: sumQ(it => it.name.startsWith("Pils")),
    em: sumQ(it => it.name === "Espresso Martini"),
    shots: items.filter(it => it.cat === "coffee" || it.name === "Espresso Martini").reduce((s, it) => s + it.q * (it.name === "Espresso doppelt" ? 2 : 1), 0),
    booze: sumQ(it => ["beer", "bubbles", "wine", "cocktail", "shot"].includes(it.cat)),
    waterQuiet: sumQ(it => it.name.startsWith("Wasser leise")),
    waterLoud: sumQ(it => it.name.startsWith("Wasser laut")),
    nabeer: byCat.nabeer.q,
    whiteRussian: sumQ(it => it.name === "White Russian"),
    deichbruch: sumQ(it => it.name.startsWith("Deichbruch"))
  };
  K.water = K.waterQuiet + K.waterLoud;
  const topCat = catList[0];

  // ---------- Story-Karten ----------
  const a = (i, html, cls = "", tag = "div") => `<${tag} class="a ${cls}" style="--i:${i}">${html}</${tag}>`;
  const count = (v, d = 0, suffix = "") => `<span data-count="${v}" data-dec="${d}" data-suffix="${suffix}">0</span>`;
  const maxCat = catList[0].q;

  const CARDS = [
    { theme: "night", html: `
      ${a(0, "28.11.2026 · Café Deichdiele", "kick")}
      ${a(1, "Jule<br>ist 40.", "xl", "h2")}
      ${a(2, "Und wir haben nachgezählt.", "l", "p")}
      ${a(4, "Tippen zum Weiterblättern →", "hint", "p")}` },
    { theme: "pink", html: `
      ${a(0, "In einer einzigen Nacht gingen", "l", "p")}
      ${a(1, count(K.drinks), "huge")}
      ${a(2, "Getränke über die Theke.", "l", "p")}
      ${a(3, `Das sind <b>${num(K.perYear, 1)}</b> pro Lebensjahr – und bei höchstens 40 Gästen mindestens genauso viele pro Kopf.`, "s", "p")}` },
    { theme: "lime", html: `
      ${a(0, "Ihr habt", "l", "p")}
      ${a(1, count(K.sorts), "huge")}
      ${a(2, "verschiedene Sorten bestellt.", "l", "p")}
      ${a(3, "Die Karte wurde nicht gelesen.<br>Sie wurde abgearbeitet.", "s", "p")}` },
    { theme: "orange", html: `
      ${a(0, "Top-Genre des Abends", "l", "p")}
      ${a(1, CATS[topCat.key].label, "word")}
      ${a(2, `<b>${K.beer}</b> Gläser, davon <b>${K.zwickel}</b> Zwickel.`, "l", "p")}
      ${a(3, `Zwickel schlägt Pils ${K.zwickel} : ${K.pils}. Hamburg hat abgestimmt – und es wollte es naturtrüb.`, "s", "p")}` },
    { theme: "mint", html: `
      ${a(0, "Der Mix", "l", "p")}
      <ul class="mix">${catList.map((c, i) => a(i + 1, `<span class="ml">${CATS[c.key].emoji} ${CATS[c.key].label}</span><span class="mb"><i style="--w:${c.q / maxCat * 100}%"></i></span><span class="mc">${c.q}</span>`, "", "li")).join("")}</ul>` },
    { theme: "blue", html: `
      ${a(0, "Die Top-Drinks", "l", "p")}
      <ol class="top5">${top5.map((t, i) => a(i + 1, `<span class="n">${i + 1}</span><span class="t">${t.name}</span><span class="c">${t.q}×</span>`, "", "li")).join("")}</ol>
      ${a(7, "Platz 2: Wasser. Ehrlich. Wir sind auch überrascht.", "s", "p")}` },
    { theme: "purple", html: `
      ${a(0, "Drink des Abends", "l", "p")}
      ${a(1, "Espresso<br>Martini", "word")}
      ${a(2, count(K.em, 0, "×"), "huge")}
      ${a(3, "Damit gehört diese Party vermutlich zu den koffeinhaltigsten 1&nbsp;% aller 40. Geburtstage.*", "s", "p")}
      ${a(4, "* Nicht geprüft. Fühlt sich aber richtig an.", "foot", "p")}`, burst: true },
    { theme: "night", html: `
      ${a(0, "Die Schlaf-Bilanz", "word sm")}
      ${a(1, "Alle Körper im Raum bekamen in dieser Nacht widersprüchliche Anweisungen:", "s", "p")}
      <div class="tug">
        ${a(2, `<span class="tl">☕ „Bleib wach!“</span><span class="tb caf"><i style="--w:${K.shots / K.booze * 100}%"></i></span><b>${K.shots}×</b>`, "tr")}
        ${a(3, `<span class="tl">🛌 „Leg dich hin!“</span><span class="tb zzz"><i style="--w:100%"></i></span><b>${K.booze}×</b>`, "tr")}
      </div>
      <ul class="forecast">
        ${a(4, "<span>Einschlafen</span><b>theoretisch möglich</b>", "", "li")}
        ${a(5, "<span>Durchschlafen</span><b>nicht im Angebot</b>", "", "li")}
        ${a(6, "<span>Sonntag</span><b>gestrichen</b>", "", "li")}
        ${a(7, "<span>Montag</span><b>wird schwierig</b>", "", "li")}
      </ul>` },
    { theme: "yellow", html: `
      ${a(0, count(K.beerL, 1), "huge")}
      ${a(1, "Liter Bier.", "l", "p")}
      ${a(2, `Fast ein ganzes 50-Liter-Fass – nur eben verteilt auf ${K.beer} Gläser.`, "s", "p")}
      ${a(3, `Dazu <b>${num(K.bubblesL, 1)} l</b> Blubber. Das sind viereinhalb Wasserkocher voller Crémant.`, "s", "p")}` },
    { theme: "cyan", html: `
      ${a(0, "Die Party war laut.", "l", "p")}
      ${a(1, "Das Wasser war leise.", "l", "p")}
      <div class="duo">
        ${a(2, `<span>${count(K.waterQuiet)}</span>Wasser leise`)}
        ${a(3, `<span>${count(K.waterLoud)}</span>Wasser laut`)}
      </div>
      ${a(4, `Auf jedes Wasser kamen <b>${num(K.booze / K.water, 1)}</b> alkoholische Getränke. Die Regel „ein Wasser pro Drink“: zu <b>${num(K.water / K.booze * 100)}&nbsp;%</b> erfüllt.`, "s", "p")}` },
    { theme: "pink", html: `
      ${a(0, "Party-Typ des Abends", "l", "p")}
      ${a(1, "Koffein &amp; Konfetti", "word")}
      <ul class="traits">
        ${a(2, "🥂 Startet mit Blubber", "", "li")}
        ${a(3, "🍺 Bleibt beim Zwickel", "", "li")}
        ${a(4, "☕ Eskaliert mit Espresso", "", "li")}
        ${a(5, "🌙 Endet mit einem kleinen Pils", "", "li")}
      </ul>
      ${a(6, "Abgeleitet aus der Reihenfolge auf dem Bon. Historiker:innen dürfen widersprechen.", "foot", "p")}` },
    { theme: "orange", html: `
      ${a(0, "In den Nebenrollen", "l", "p")}
      <ul class="cast">
        ${a(1, `<span class="e">🎳</span><div><b>The Dude</b><br>${K.whiteRussian} White Russians. Sehr große innere Ruhe.</div>`, "", "li")}
        ${a(2, `<span class="e">🌊</span><div><b>Die Deich-Patrioten</b><br>${K.deichbruch}× Deichbruch. Zum Glück nur flüssig.</div>`, "", "li")}
        ${a(3, `<span class="e">🚗</span><div><b>Team Vernunft</b><br>${K.nabeer} alkoholfreie Biere. Danke fürs Heimbringen.</div>`, "", "li")}
        ${a(4, `<span class="e">🌙</span><div><b>Der letzte Mensch am Tresen</b><br>Ein kleines Pils. Letzte Zeile auf dem Bon.</div>`, "", "li")}
      </ul>` },
    { theme: "summary", final: true, html: `
      <div class="sum">
        ${a(0, `<span>Jule 4.0</span><span>28.11.2026</span>`, "sum-head")}
        <div class="sum-grid">
          ${a(1, `<small>Drink des Abends</small><b>Espresso Martini</b>`)}
          ${a(2, `<small>Top-Genre</small><b>${CATS[topCat.key].label}</b>`)}
          ${a(3, `<small>Getränke</small><b>${K.drinks}</b>`)}
          ${a(4, `<small>Sorten</small><b>${K.sorts}</b>`)}
          ${a(5, `<small>Liter Bier</small><b>${num(K.beerL, 1)}</b>`)}
          ${a(6, `<small>Espresso-Shots</small><b>${K.shots}</b>`)}
        </div>
        ${a(7, `<small>Party-Typ</small><b>Koffein &amp; Konfetti</b>`, "sum-type")}
      </div>
      ${a(8, "📸 Screenshot machen und in die Gruppe schicken", "hint", "p")}
      <div class="card-actions">
        ${a(9, `<button class="btn" type="button" data-act="fotos">Zu den Fotos</button><button class="btn ghost" type="button" data-act="replay">↺ Nochmal</button>`, "row")}
      </div>`, burst: true }
  ];

  // ---------- Story-Player ----------
  const DUR = 7000;
  const story = $("#story"), cardsBox = $("#cards"), barsBox = $("#bars"), pauseBtn = $("#story-pause");
  CARDS.forEach((c, i) => {
    const card = el("section", "card", c.html);
    card.dataset.theme = c.theme;
    card.setAttribute("aria-hidden", "true");
    cardsBox.appendChild(card);
    const bar = el("span", "bar", "<i></i>");
    if (!c.final) bar.querySelector("i").addEventListener("animationend", () => { if (i === idx) next(); });
    barsBox.appendChild(bar);
  });
  const cardEls = [...cardsBox.children], barEls = [...barsBox.children];
  let idx = 0, paused = false, lastFocus = null;

  function show(i) {
    idx = Math.max(0, Math.min(CARDS.length - 1, i));
    cardEls.forEach((c, j) => { c.classList.toggle("on", j === idx); c.setAttribute("aria-hidden", j !== idx); });
    barEls.forEach((b, j) => {
      b.classList.toggle("done", j < idx);
      b.classList.remove("on");
      if (j === idx) { void b.offsetWidth; b.classList.add("on"); }
    });
    const card = cardEls[idx];
    card.querySelectorAll("[data-count]").forEach(countUp);
    if (CARDS[idx].burst) setTimeout(() => burst(0.5, 0.35, 90), 500);
    setPaused(false);
  }
  function next() { if (idx < CARDS.length - 1) show(idx + 1); }
  function prev() { show(idx - 1); }
  function setPaused(p) {
    paused = p;
    story.classList.toggle("paused", p);
    pauseBtn.textContent = p ? "▶" : "❚❚";
    pauseBtn.setAttribute("aria-label", p ? "Weiter abspielen" : "Pause");
  }
  function openStory(at = 0) {
    lastFocus = document.activeElement;
    story.hidden = false;
    document.body.style.overflow = "hidden";
    story.style.setProperty("--dur", (reduceMotion ? DUR * 1.5 : DUR) + "ms");
    show(at);
    $("#story-close").focus();
    startMusic();
  }
  function closeStory() {
    story.hidden = true;
    document.body.style.overflow = "";
    barEls.forEach(b => b.classList.remove("on"));
    if (lastFocus) lastFocus.focus();
    if (spCtrl) spCtrl.pause();
  }

  // ---------- Musik im Rückblick (Spotify iFrame API) ----------
  // Lädt beim ersten Öffnen einen kompakten Player und versucht, ihn zu starten.
  // Browser können das automatische Abspielen blockieren – dann bleibt der Play-Knopf im Player.
  const SPOTIFY_URI = "spotify:playlist:0uMcf2ytvDEw5I2m2D1G4j";
  let spCtrl = null, spLoading = false, spStarted = false;
  function startMusic() {
    if (spCtrl) { spStarted ? spCtrl.resume() : spCtrl.play(); spStarted = true; return; }
    if (spLoading) return;
    spLoading = true;
    window.onSpotifyIframeApiReady = api => {
      api.createController($("#sp-embed"), { uri: SPOTIFY_URI, width: "100%", height: 80 }, ctrl => {
        spCtrl = ctrl;
        if (!story.hidden) { ctrl.play(); spStarted = true; }
      });
    };
    const sc = document.createElement("script");
    sc.src = "https://open.spotify.com/embed/iframe-api/v1";
    sc.async = true;
    sc.onerror = () => { console.warn("Spotify-Player konnte nicht geladen werden."); $("#story-music").hidden = true; story.classList.add("no-music"); };
    document.head.appendChild(sc);
  }

  // Tippen links/rechts, gedrückt halten = Pause
  let holdT = null, held = false;
  for (const [sel, fn] of [[".tap-prev", prev], [".tap-next", next]]) {
    const t = story.querySelector(sel);
    t.addEventListener("pointerdown", () => { held = false; holdT = setTimeout(() => { held = true; setPaused(true); }, 250); });
    t.addEventListener("pointerup", () => { clearTimeout(holdT); if (held) setPaused(false); });
    t.addEventListener("pointerleave", () => { clearTimeout(holdT); if (held) { held = false; setPaused(false); } });
    t.addEventListener("click", () => { if (held) { held = false; return; } fn(); });
  }
  let sx = null, sy = null;
  story.addEventListener("touchstart", e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  story.addEventListener("touchend", e => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; sx = sy = null;
    if (dy > 90 && Math.abs(dy) > Math.abs(dx)) closeStory();
  });
  pauseBtn.addEventListener("click", () => setPaused(!paused));
  $("#story-close").addEventListener("click", closeStory);
  cardsBox.addEventListener("click", e => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "replay") show(0);
    if (act === "fotos") { closeStory(); $("#fotos").scrollIntoView({ behavior: "smooth" }); }
  });
  addEventListener("keydown", e => {
    if (story.hidden || !$("#lightbox").hidden) return;
    if (e.key === "Escape") closeStory();
    else if (e.key === "ArrowRight") next();
    else if (e.key === "ArrowLeft") prev();
    else if (e.key === " ") { e.preventDefault(); setPaused(!paused); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden && !story.hidden) setPaused(true); });
  $("#start").addEventListener("click", () => openStory(0));
  $("#restart").addEventListener("click", () => openStory(0));

  function countUp(e) {
    const target = parseFloat(e.dataset.count), d = +e.dataset.dec || 0, suf = e.dataset.suffix || "";
    const show = v => e.textContent = num(v, d) + suf;
    if (reduceMotion) return show(target);
    const t0 = performance.now(), dur = 1300;
    const step = t => {
      const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
      show(d ? target * ease : Math.round(target * ease));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- Kassenbon ----------
  const lines = $("#lines"), chips = $("#chips");
  for (const it of items) {
    const li = el("li", null, `<span class="dot" style="background:${CATS[it.cat].color}"></span><span>${it.name}${it.note ? `<span class="note">↳ ${it.note}</span>` : ""}</span><span class="amt">${it.q}×</span>`);
    li.dataset.k = it.cat;
    lines.appendChild(li);
  }
  $("#paper-total").textContent = num(drinkCount);
  for (const k of ["all", ...catList.map(c => c.key)]) {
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

  // ---------- Konfetti ----------
  const cv = $("#confetti"), ctx = cv.getContext("2d");
  let parts = [], running = false;
  const colors = ["#c6f432", "#ff4fa3", "#ff6b2c", "#2d46b9", "#f9e94e", "#9b5de5", "#3ee6d0"];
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
  $("#again").addEventListener("click", () => { burst(0.2, 0.5); burst(0.5, 0.3); burst(0.8, 0.5); });

  // ---------- Lightbox ----------
  const lb = $("#lightbox"), lbImg = $("#lb-img"), lbCount = $("#lb-count");
  let lbList = [], lbIdx = 0, showTimer = null;
  function openLb(list, idx) {
    lbList = list; lbIdx = idx; render(); lb.hidden = false; document.body.style.overflow = "hidden";
    lb.querySelector(".lb-close").focus();
  }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ""; stopShow(); }
  async function render() {
    const my = lbIdx, it = lbList[lbIdx];
    lbCount.textContent = lbList.length > 1 ? `${lbIdx + 1} / ${lbList.length}${showTimer ? " · Diashow" : ""}` : "";
    lb.querySelector(".lb-prev").hidden = lb.querySelector(".lb-next").hidden = lbList.length < 2;
    try { await ensure(it); } catch (e) { console.error("Foto konnte nicht geladen werden:", it.name, e); lbCount.textContent = "Foto konnte nicht geladen werden"; return; }
    if (my !== lbIdx) return;
    lbImg.src = it.src; lbImg.alt = it.alt;
    const nxt = lbList[(lbIdx + 1) % lbList.length]; if (nxt) ensure(nxt).catch(() => {});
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
  const { repoInfo, decryptToken, putFile, photoKey, encryptBytes, decryptBytes, mimeOf, bytesToB64 } = window.JULE;
  let pkey = null;

  // Verschlüsselte Fotos (*.enc) werden erst geladen und entschlüsselt, wenn sie gebraucht werden.
  let active = 0; const queue = [];
  const slot = () => new Promise(r => { if (active < 4) { active++; r(); } else queue.push(r); });
  const free = () => { const n = queue.shift(); if (n) n(); else active--; };
  function ensure(p) {
    if (p.src) return Promise.resolve(p);
    return p.loading ||= (async () => {
      await slot();
      try {
        const res = await fetch(p.url);
        if (!res.ok) throw new Error(`Download ${res.status}`);
        const plain = await decryptBytes(pkey, await res.arrayBuffer());
        p.src = URL.createObjectURL(new Blob([plain], { type: mimeOf(p.name) }));
        return p;
      } finally { free(); p.loading = null; }
    })();
  }
  const lazy = new IntersectionObserver(entries => {
    for (const en of entries) {
      if (!en.isIntersecting) continue;
      lazy.unobserve(en.target);
      const p = en.target._photo, img = en.target.querySelector("img");
      ensure(p).then(() => { img.src = p.src; en.target.classList.remove("pending"); })
        .catch(e => { console.error("Foto konnte nicht entschlüsselt werden:", p.name, e); en.target.classList.add("broken"); });
    }
  }, { rootMargin: "800px 0px" });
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
        : "Noch keine Fotos hier. 📷<br>Die Beweisfotos werden gerade entwickelt – schau bald wieder vorbei."));
      showBtn.disabled = true;
      return;
    }
    status.textContent = `${photos.length} Fotos · antippen zum Vergrößern`;
    photos.forEach((p, i) => {
      p.alt = `Foto ${i + 1} vom Fest`;
      const b = el("button");
      b.type = "button"; b.setAttribute("aria-label", `${p.alt} vergrößern`);
      const img = el("img"); img.alt = p.alt; img.decoding = "async";
      b.appendChild(img);
      if (p.src) { img.src = p.src; img.loading = "lazy"; }
      else { b.classList.add("pending"); b._photo = p; lazy.observe(b); }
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

  async function loadGallery() {
    const entries = await loadPhotos();
    if (entries === null) {
      status.textContent = "";
      gal.appendChild(el("div", "empty", "Die Fotoliste konnte gerade nicht geladen werden (GitHub-Limit?). Bitte in ein paar Minuten neu laden."));
      return;
    }
    const heic = entries.filter(f => HEIC_EXT.test(f.name)).length;
    entries.filter(f => IMG_EXT.test(f.name))
      .sort((a, b) => a.name.localeCompare(b.name, "de", { numeric: true }))
      .forEach(f => photos.push(/\.enc$/i.test(f.name) ? { url: f.url, name: f.name } : { src: f.url, name: f.name }));
    renderGallery();
    if (location.hash === "#fotos") requestAnimationFrame(() => $("#fotos").scrollIntoView({ behavior: "instant" }));
    if (heic) console.warn(`${heic} HEIC-Datei(en) in photos/ werden übersprungen – Browser außer Safari zeigen HEIC nicht an. Bitte als JPG exportieren.`);
  }

  // ---------- Upload ----------
  const MAX_EDGE = 2000;
  const dlg = $("#up-dlg"), fileIn = $("#up-files"), list = $("#up-list"), pwMsg = $("#up-pw-msg");
  const PW_KEY = "jule40-pw";
  let token = null, busy = false;

  if (uploadOn) upBtn.hidden = false;
  upBtn.addEventListener("click", () => dlg.showModal());
  $("#up-close").addEventListener("click", () => { if (!busy) dlg.close(); });

  // Der Token kommt aus dem Login (siehe unten) – kein zweites Passwort nötig.
  function unlock() {
    if (!token) throw new Error("Zugang fehlt – bitte Seite neu laden und neu anmelden.");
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

  fileIn.addEventListener("change", async () => {
    const files = [...fileIn.files];
    fileIn.value = "";
    if (!files.length || busy) return;
    pwMsg.textContent = "";
    try { unlock(); } catch (e) { pwMsg.textContent = e.message; return; }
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
        const name = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}.jpg.enc`;
        state.textContent = "verschlüsseln …";
        const sealed = await encryptBytes(pkey, await jpg.arrayBuffer());
        state.textContent = "hochladen …";
        await putFile(token, `${CONFIG.photoDir}/${name}`, bytesToB64(sealed), "Foto über die Website hinzugefügt");
        photos.push({ src: URL.createObjectURL(jpg), name });
        state.textContent = "✓ fertig"; li.classList.add("ok"); ok++;
      } catch (e) {
        console.error("Upload fehlgeschlagen:", f.name, e);
        state.textContent = "✕ " + e.message; li.classList.add("err");
        if (/Token/.test(e.message)) { pwMsg.textContent = "Der Upload-Zugang ist abgelaufen – bitte beim Geburtstagskind melden."; break; }
      }
    }
    busy = false;
    if (ok) { renderGallery(); burst(0.5, 0.3, 80); }
  });

  // ---------- Login ----------
  // Sichtschutz, keine echte Zugriffskontrolle: Das Repo ist öffentlich.
  // Das Passwort entschlüsselt den Upload-Token; damit ist man gleichzeitig angemeldet und upload-berechtigt.
  const gate = $("#gate"), gateForm = $("#gate-form"), gatePw = $("#gate-pw"), gateMsg = $("#gate-msg"), gateBtn = $("#gate-btn");
  function enter() {
    document.body.classList.remove("locked");
    gate.hidden = true;
    loadGallery();
    setTimeout(() => { burst(0.25, 0.3); burst(0.75, 0.3); }, 300);
  }
  async function login(pw, silent) {
    gateBtn.disabled = true; gateMsg.textContent = silent ? "Einen Moment …" : "";
    try { [token, pkey] = await Promise.all([decryptToken(window.UPLOAD_CONFIG, pw), photoKey(pw)]); }
    catch {
      gateBtn.disabled = false;
      gateMsg.textContent = silent ? "" : "Passwort stimmt nicht – frag beim Geburtstagskind nach.";
      if (!silent) gatePw.select();
      return false;
    }
    try { localStorage.setItem(PW_KEY, pw); } catch { /* ohne Speicher: beim nächsten Besuch neu eintippen */ }
    enter();
    return true;
  }
  gateForm.addEventListener("submit", e => { e.preventDefault(); const pw = gatePw.value.trim(); if (pw) login(pw, false); });
  if (!uploadOn) {
    console.warn("upload-config.js ist leer – ohne Passwort-Konfiguration gibt es keinen Login, die Seite ist offen.");
    enter();
  } else {
    let saved = "";
    try { saved = localStorage.getItem(PW_KEY) || ""; } catch { /* kein Speicher */ }
    if (saved) login(saved, true); else gatePw.focus();
  }
})();
