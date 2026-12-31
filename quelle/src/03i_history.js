/* ========== Entwicklung: Historie von Charakter und Attributen (ab 1.82, Pauls Wunsch) ==========
   - Tages-Schnappschüsse (S.hist["JJJJ-MM-TT"] = {t, c, a: {Attribut-ID: Level}}): beim Rendern, wenn sich ein Wert um ≥ 0,01 ändert.
   - Tage vor dem ersten Schnappschuss werden aus den Einträgen rekonstruiert: Ziel-Level-XP (e.xl, e.xa ab 1.49) rückwärts
     vom ersten Schnappschuss abgezogen (Charakter: xl ÷ 10.000; Attribut: xa ÷ (Anteil × 10.000)). Verfall und Zeit-Effekte
     (Gesundheits-Zyklen, Hauszustand) fehlen dort, darum als „rekonstruiert“ gekennzeichnet.
   - Tage ohne Öffnen nach dem ersten Schnappschuss: letzter bekannter Stand. */
const HIST_RANGES = [["7", "7 Tage", 7], ["30", "30 Tage", 30], ["90", "90 Tage", 90], ["all", "Alles", 3650]];
const dayKey = t => toDateInput(t);
/* 2.31: zusätzlich n = {Knoten-ID: Level} für alle Talente und Messwerte unter den Attributen (Detailseite je Attribut) */
function histNodeIds(m) { const out = []; const walk = (id, d) => { for (const c of m.kids[id] || []) { out.push(c.id); if (d < 3) walk(c.id, d + 1); } }; for (const r of m.roots) if ((m.info[r.id].share || 0) > 0) walk(r.id, 1); return out; }
function histTick() {
  if (!S) return;
  const m = model(), k = dayKey(Date.now()), a = {}, n = {};
  for (const r of m.roots) if ((m.info[r.id].share || 0) > 0) a[r.id] = Math.round(m.info[r.id].level * 100) / 100;
  for (const id of histNodeIds(m)) if (m.info[id]) n[id] = Math.round(m.info[id].level * 10) / 10;
  const snap = { t: Date.now(), c: Math.round(m.level * 100) / 100, a, n };
  S.hist = S.hist || {};
  const old = S.hist[k];
  const changed = !old || Math.abs(old.c - snap.c) >= 0.01 || Object.keys(a).some(id => Math.abs((old.a || {})[id] - a[id]) >= 0.01 || (old.a || {})[id] == null)
    || Object.keys(n).some(id => old.n == null || old.n[id] == null || Math.abs(old.n[id] - n[id]) >= 0.1);
  if (changed) { S.hist[k] = snap; saveState(); }
}
/* Tagesreihe: [{t, c, a, rec}] von from bis heute */
let histCache = { ver: -1 };
function histSeries() {
  if (histCache.ver === ver && histCache.S === S) return histCache.list;
  const m = model(), now = Date.now(), H = S.hist || {}, keys = Object.keys(H).sort();
  let first = Infinity; for (const mk in LOGS) for (const e of LOGS[mk]) if (!e.his && e.t < first) first = e.t;
  if (keys.length) first = Math.min(first, H[keys[0]].t);
  const start = dayStart(first === Infinity ? now : first), share = {}; for (const r of m.roots) share[r.id] = m.info[r.id].share || 0;
  const base = keys.length ? H[keys[0]] : { t: now, c: m.level, a: Object.fromEntries(m.roots.map(r => [r.id, m.info[r.id].level])) };
  const ents = []; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.xl && e.t <= base.t) ents.push(e);
  const list = []; let last = null;
  for (let d = start; d <= dayStart(now); d += DAY) {
    const k = dayKey(d);
    if (H[k]) { last = { t: d, c: H[k].c, a: H[k].a, n: H[k].n, rec: false }; list.push(last); continue; }
    if (d + DAY - 1 >= base.t && last) { list.push(Object.assign({}, last, { t: d })); continue; }
    const end = d + DAY - 1; let c = base.c; const a = Object.assign({}, base.a);
    for (const e of ents) if (e.t > end) { c -= xpOf(e) / XP_PER_LEVEL; for (const [id, x] of e.xa || []) if (a[id] != null && share[id] > 0) a[id] -= x / (share[id] * XP_PER_LEVEL); }
    last = { t: d, c: clamp(c, 0, LV_MAX), a: Object.fromEntries(Object.entries(a).map(([id, v]) => [id, clamp(v, 0, LV_MAX)])), rec: true };
    list.push(last);
  }
  histCache = { ver, S, list };
  return list;
}
const histRange = () => HIST_RANGES.find(r => r[0] === UI.histRange) || HIST_RANGES[1];
const fmtShort = t => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "short" }).replace(".", "");
const signed = v => (v > 0.005 ? "+" : v < -0.005 ? "−" : "±") + fmt1(Math.abs(v));

/* Linien-Diagramm (SVG, 2 px Linie, ruhiges Raster, Fadenkreuz per Antippen) */
function lineChart(pts, opt) {
  const W = 340, H = opt.h || 150, P = { l: 30, r: 10, t: 12, b: 22 };
  if (!pts.length) return "";
  const ext = opt.ext || [], ev = ext.flatMap(e => e.vals.filter(v => v != null));   // weitere Linien (Erzrivalen, 2.04)
  let lo = Math.min(...pts.map(p => p.v), ...ev), hi = Math.max(...pts.map(p => p.v), ...ev);
  for (const g of opt.guides || []) if (g.v <= hi + 6 && g.v >= lo - 6) { lo = Math.min(lo, g.v); hi = Math.max(hi, g.v); }
  const span = Math.max(opt.minSpan || 4, hi - lo); lo = Math.max(0, (lo + hi) / 2 - span / 2 - span * 0.08); hi = Math.min(Math.max(100, hi), lo + span * 1.16);   // 3.158: über 100 möglich
  const x = i => P.l + (pts.length < 2 ? (W - P.l - P.r) / 2 : i * (W - P.l - P.r) / (pts.length - 1)), y = v => P.t + (1 - (v - lo) / (hi - lo || 1)) * (H - P.t - P.b);
  const ticks = []; const step = span > 30 ? 10 : span > 12 ? 5 : span > 5 ? 2 : 1; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  let s = `<svg class="hchart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opt.label)}" data-pts='${esc(JSON.stringify(pts.map(p => [p.t, Math.round(p.v * 10) / 10, p.rec ? 1 : 0])))}' data-x0="${P.l}" data-x1="${W - P.r}" data-unit="${esc(opt.unit || "Level")}"${ext.length ? ` data-ext='${esc(JSON.stringify(ext.map(e => [e.name, e.vals.map(v => v == null ? null : Math.round(v * 10) / 10)])))}'` : ""}>`;
  for (const v of ticks) s += `<line x1="${P.l}" x2="${W - P.r}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="hgrid"/><text x="${P.l - 6}" y="${(y(v) + 4).toFixed(1)}" text-anchor="end" class="haxis">${v}</text>`;
  for (const g of opt.guides || []) if (g.v >= lo && g.v <= hi) s += `<line x1="${P.l}" x2="${W - P.r}" y1="${y(g.v).toFixed(1)}" y2="${y(g.v).toFixed(1)}" class="hguide"/><text x="${W - P.r}" y="${(y(g.v) - 4).toFixed(1)}" text-anchor="end" class="hguidet">${esc(g.label)}</text>`;
  const recEnd = pts.reduce((k, p, i) => p.rec ? i : k, -1);
  const path = (a, b) => pts.slice(a, b + 1).map((p, i) => `${(i ? "L" : "M")}${x(a + i).toFixed(1)},${y(p.v).toFixed(1)}`).join("");
  const col = opt.color || "var(--gold)";
  if (opt.area && pts.length > 1) s += `<path d="${path(0, pts.length - 1)}L${x(pts.length - 1).toFixed(1)},${H - P.b}L${x(0).toFixed(1)},${H - P.b}Z" fill="${col}" opacity=".12"/>`;
  if (recEnd >= 0) s += `<path d="${path(0, Math.min(recEnd + 1, pts.length - 1))}" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>`;
  if (recEnd < pts.length - 1) s += `<path d="${path(Math.max(0, recEnd), pts.length - 1)}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
  for (const e of ext) { let d = "", pen = "M"; e.vals.forEach((v, i) => { if (v == null) { pen = "M"; return; } d += `${pen}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = "L"; });
    const li = e.vals.length - 1; if (d) s += `<path d="${d}" fill="none" stroke="${e.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` + (e.vals[li] != null ? `<circle cx="${x(li).toFixed(1)}" cy="${y(e.vals[li]).toFixed(1)}" r="3.5" fill="${e.color}" stroke="var(--raised)" stroke-width="2"/>` : ""); }
  const L = pts[pts.length - 1]; s += `<circle cx="${x(pts.length - 1).toFixed(1)}" cy="${y(L.v).toFixed(1)}" r="4.5" fill="${col}" stroke="var(--raised)" stroke-width="2"/>`;
  const labs = pts.length > 1 ? [0, pts.length - 1] : [0]; for (const i of labs) s += `<text x="${x(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 && pts.length > 1 ? "start" : "end"}" class="haxis">${esc(i === pts.length - 1 ? "Heute" : fmtShort(pts[i].t))}</text>`;
  s += `<line class="hcross" x1="0" x2="0" y1="${P.t}" y2="${H - P.b}" style="display:none"/>`;
  return s + `</svg>`;
}
/* Sparkline für Attribut-Karten */
function spark(pts, color) {
  const W = 120, H = 36; if (pts.length < 2) return `<svg viewBox="0 0 ${W} ${H}" class="hspark" aria-hidden="true"><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="${color}" stroke-width="2"/></svg>`;
  let lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)); if (hi - lo < 2) { lo = (lo + hi) / 2 - 1; hi = lo + 2; }
  const d = pts.map((p, i) => `${i ? "L" : "M"}${(i * W / (pts.length - 1)).toFixed(1)},${(3 + (1 - (p.v - lo) / (hi - lo)) * (H - 6)).toFixed(1)}`).join("");
  return `<svg viewBox="0 0 ${W} ${H}" class="hspark" aria-hidden="true" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
/* XP pro Woche (letzte 12 Wochen) */
function weekBars() {
  const ws = weekStart(Date.now()), weeks = []; for (let k = 11; k >= 0; k--) weeks.push({ t: ws - k * 7 * DAY, xp: 0 });
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.his) continue; const i = weeks.findIndex(w => e.t >= w.t && e.t < w.t + 7 * DAY); if (i >= 0) weeks[i].xp += weekXpOf(e); }
  const max = Math.max(1, ...weeks.map(w => Math.abs(w.xp))), W = 340, H = 110, bw = (W - 8) / 12;
  let s = `<svg class="hbars" viewBox="0 0 ${W} ${H}" role="img" aria-label="XP pro Woche, letzte 12 Wochen: ${weeks.map(w => fmt(w.xp)).join(", ")}">`;
  weeks.forEach((w, i) => { const h = Math.max(w.xp ? 3 : 0, Math.abs(w.xp) / max * (H - 30)), x0 = 4 + i * bw + 2, cur = i === 11;
    s += `<g><title>Woche ab ${fmtShort(w.t)}: ${fmt(w.xp)} XP</title><rect x="${x0.toFixed(1)}" y="${(H - 18 - h).toFixed(1)}" width="${(bw - 4).toFixed(1)}" height="${h.toFixed(1)}" rx="3" fill="${w.xp < 0 ? "var(--warn)" : "var(--gold)"}" opacity="${cur ? 1 : 0.55}"/></g>`;
    if (i % 3 === 2 || cur) s += `<text x="${(x0 + (bw - 4) / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" class="haxis">${cur ? "jetzt" : fmtShort(w.t)}</text>`; });
  const top = weeks.reduce((a, b) => b.xp > a.xp ? b : a); if (top.xp > 0) { const i = weeks.indexOf(top); s += `<text x="${(4 + i * bw + bw / 2).toFixed(1)}" y="${(H - 22 - Math.abs(top.xp) / max * (H - 30)).toFixed(1)}" text-anchor="middle" class="haxis strong">${fmt(top.xp / 1000)}k</text>`; }
  return s + `</svg>`;
}
/* Meilensteine aus der Reihe (Level, Rang, Klasse) und Abzeichen */
function milestones(list) {
  const out = []; let pc = null;
  for (const p of list) { if (pc != null) {
      for (let L = Math.floor(pc) + 1; L <= Math.floor(p.c); L++) out.push({ t: p.t, icon: "▲", text: `Charakter-Level ${L}`, rec: p.rec });
      const r0 = rankFor(pc), r1 = rankFor(p.c); if (r1[0] > r0[0]) out.push({ t: p.t, icon: "♛", text: `Neuer Rang: ${r1[1]}`, rec: p.rec, big: true });
      const c0 = classFor(pc), c1 = classFor(p.c); if (c1[1] !== c0[1] && S.classes.indexOf(c1) > S.classes.indexOf(c0)) out.push({ t: p.t, icon: "◆", text: `Klasse ${c1[1]} erreicht`, rec: p.rec, big: true }); }
    pc = p.c; }
  if (S.rivals && S.rivals.passed) for (const [id, t] of Object.entries(S.rivals.passed)) { const r = rvAny(id); if (r && t > (S.rivals.init || 0)) out.push({ t, icon: "⚔", text: `Rivale überholt: ${rivalName(r)}`, big: r[3] >= 55 }); }   // Rangliste (1.91)
  for (const b of BADGES) if (S.badges && S.badges[b.id] && S.badgesInit) out.push({ t: S.badges[b.id].t, icon: b.icon, text: `Abzeichen: ${b.name}` });
  return out.map((x, i) => Object.assign(x, { i })).sort((a, b) => b.t - a.t || b.i - a.i);
}

/* Kopf für Historie, Verlauf und Saga (ab 1.90 Unterseiten von „Held“, Saga seit 3.174 statt Rangliste): Zurück + Umschalter */
function subTop(cur) {
  return `<div style="display:flex;align-items:center;gap:10px;min-width:0"><button class="iconbtn" data-act="tab" data-tab="held" aria-label="Zurück zu Held">${ICON.back}</button><span class="sr-only">${cur === "hist" ? "Historie" : cur === "saga" ? "Saga" : cur === "muster" ? "Muster" : "Verlauf"}</span></div>`;
}
const subSwitch = cur => `<div class="seg" role="group" aria-label="Ansicht" style="margin-bottom:14px">${[["hist", "Historie"], ["log", "Verlauf"], ["muster", "Muster"], ["saga", "Saga"]].map(([k, l]) => `<button type="button" data-act="tab" data-tab="${k}" aria-pressed="${k === cur}">${l}</button>`).join("")}</div>`;
function viewHistory() {
  if (UI.histAttr && S.nodes[UI.histAttr]) return viewHistAttr(UI.histAttr);
  let h = topbar(subTop("hist")) + subSwitch("hist");
  const all = histSeries(), R = histRange(), m = model();
  const list = all.slice(-R[2]), first = list[0], last = list[list.length - 1];
  if (!list.length) return h + `<div class="empty">Noch keine Daten.</div>`;
  const dC = last.c - first.c, rec = list.some(p => p.rec);
  h += `<div class="chiprow hrange" role="group" aria-label="Zeitraum" style="margin-bottom:12px">${HIST_RANGES.map(r => `<button data-act="histrange" data-id="${r[0]}" aria-pressed="${r[0] === R[0]}">${r[1]}</button>`).join("")}</div>`;
  /* Charakter */
  const L = m.level, nr = nextRank(L), cls = classFor(L);
  h += `<div class="sheetcard" style="gap:10px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><div><div class="eyebrow">Charakter</div><div class="bignum num" style="font-size:52px"${lvStyle(L)}>${fmt1(L)}</div></div>
      <div style="text-align:right"><div class="num" style="font-size:22px;font-weight:800;color:${dC >= 0 ? "var(--ok)" : "var(--warn)"}">${signed(dC)}</div><div class="small muted">${R[0] === "all" ? "seit Beginn" : `in ${R[1]}`}</div></div></div>
    <div class="erk htip small muted num" aria-live="polite">Antippen zeigt den Stand eines Tages.</div>
    ${lineChart(list.map(p => ({ t: p.t, v: p.c, rec: p.rec })), { label: `Charakter-Level von ${fmt1(first.c)} auf ${fmt1(last.c)}`, area: true, color: "var(--gold)", guides: nr ? [{ v: nr[0], label: `${nr[1]} ${nr[0]}` }] : [], h: 170 })}
    <div class="small muted">${esc(rankFor(L)[1])} · Klasse ${esc(cls[1])}${nr ? ` · nächster Rang ${esc(nr[1])} ab ${nr[0]}` : ""}${rec ? `<br><span style="letter-spacing:2px">- -</span> gestrichelt: aus Einträgen rekonstruiert (vor dem ersten gespeicherten Tagesstand)` : ""}</div></div>`;
  h += archHistHtml(list, L);
  /* Attribute */
  const roots = m.roots.filter(r => (m.info[r.id].share || 0) > 0);
  h += `<section><div class="sechead"><h3>Attribute</h3><span class="small muted">${R[0] === "all" ? "seit Beginn" : R[1]} · antippen für Details</span></div><div class="hgrid2">`;
  for (const r of roots) {
    const pts = list.map(p => ({ t: p.t, v: (p.a || {})[r.id] })).filter(p => p.v != null), now = m.info[r.id].level, d = pts.length ? now - pts[0].v : 0;
    h += `<button class="hcard" data-act="histattr" data-id="${esc(r.id)}" style="--pc:${colorOf(r.id)}" aria-label="Verlauf ${esc(r.name)}">
      <span class="hcard-top"><span class="hcard-name">${esc(r.name)}</span><span class="small muted num">${pct(m.info[r.id].share)}</span></span>
      <span class="hcard-val"><b class="num">${fmt1(now)}</b><span class="num" style="color:${d > 0.05 ? "var(--ok)" : d < -0.05 ? "var(--warn)" : "var(--muted)"}">${signed(d)}</span></span>
      ${spark(pts, colorOf(r.id))}</button>`;
  }
  h += `</div></section>`;
  /* Wochen-XP */
  const wk = weekBars();
  h += `<section><div class="sechead"><h3>XP pro Woche</h3><span class="small muted">letzte 12 Wochen</span></div><div class="sheetcard" style="gap:8px">${wk}</div></section>`;
  /* Meilensteine */
  const ms = milestones(all).filter(x => R[0] === "all" || x.t >= first.t).slice(0, 15);
  h += `<section><div class="sechead"><h3>Meilensteine</h3><span class="small muted">${ms.length ? `${ms.length} ${ms.length === 1 ? "Ereignis" : "Ereignisse"}` : ""}</span></div>`;
  h += ms.length ? `<div class="htimeline">${ms.map(x => `<div class="hms${x.big ? " big" : ""}"><span class="hms-ico" aria-hidden="true">${esc(x.icon)}</span><span class="hms-main"><b>${esc(x.text)}</b><span class="small muted">${esc(fmtDay(x.t))}${x.rec ? " · rekonstruiert" : ""}</span></span></div>`).join("")}</div>`
    : `<div class="empty">Noch keine Meilensteine in diesem Zeitraum. Das nächste Level ist der erste.</div>`;
  return h + `</section>`;
}

/* Antippen/Ziehen im Diagramm: Stand des nächsten Tages anzeigen */
function histPoint(ev) {
  const svg = ev.target.closest && ev.target.closest("svg.hchart"); if (!svg) return;
  const pts = JSON.parse(svg.dataset.pts || "[]"); if (!pts.length) return;
  const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, x = (ev.clientX - r.left) / r.width * vb.width, x0 = +svg.dataset.x0, x1 = +svg.dataset.x1;
  const i = clamp(Math.round((x - x0) / ((x1 - x0) / Math.max(1, pts.length - 1))), 0, pts.length - 1), px = pts.length < 2 ? (x0 + x1) / 2 : x0 + i * (x1 - x0) / (pts.length - 1);
  const cr = svg.querySelector(".hcross"); if (cr) { cr.setAttribute("x1", px); cr.setAttribute("x2", px); cr.style.display = ""; }
  const ext = JSON.parse(svg.dataset.ext || "[]").filter(e => e[1][i] != null).map(e => ` · ${esc(e[0])} ${fmt1(e[1][i])}`).join("");
  const tip = svg.parentElement.querySelector(".htip"); if (tip) tip.innerHTML = `<b style="color:var(--ink)">${esc(fmtDay(pts[i][0]))}</b> · ${ext ? "Du" : svg.dataset.unit} ${fmt1(pts[i][1])}${pts[i][2] ? " (rekonstruiert)" : ""}${ext}`;
}
document.addEventListener("pointermove", ev => { if (ev.pointerType !== "mouse" && !ev.buttons) return; histPoint(ev); });
document.addEventListener("pointerdown", histPoint);
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='histrange']"); if (!b) return; UI.histRange = b.dataset.id; render(); });
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='histattr']"); if (!b) return; UI.histAttr = b.dataset.id || null; render(); scrollTop0(); });

/* ---------- Detailseite je Attribut (2.31, Pauls Wunsch „Historie übersichtlich auf alle Attribute“) ----------
   Großer Verlauf des Attributs wie beim Charakter, darunter jedes Talent und jeder Messwert mit eigener Kurve.
   Werte der Unterpunkte: Tagesstände ab 2.31 (S.hist[Tag].n); davor bei Messwerten aus ihrem eigenen Werte-Verlauf (n.hist), sonst nicht vorhanden. */
function nodeHistVal(n, p) {
  if (p.n && p.n[n.id] != null) return p.n[n.id];
  if (n.kind === "wert" && Array.isArray(n.hist) && n.hist.length && !(typeof healthItem === "function" && healthItem(n.id)) && !(typeof AUTO_WERT !== "undefined" && AUTO_WERT[n.id])) {
    const end = p.t + DAY - 1; let v = null; for (const [t, x] of n.hist) if (t <= end) v = x; else break;
    if (v != null) return clamp(levelForValue(Object.assign({}, n, { cur: v })), 0, LV_MAX);
  }
  return null;
}
function viewHistAttr(id) {
  const m = model(), n = S.nodes[id], info = m.info[id] || {}, col = colorOf(id), R = histRange(), all = histSeries(), list = all.slice(-R[2]);
  let h = topbar(`<div style="display:flex;align-items:center;gap:10px;min-width:0"><button class="iconbtn" data-act="histattr" data-id="" aria-label="Zurück zur Historie">${ICON.back}</button><span class="small muted">Historie</span></div>`);
  h += `<div class="chiprow hrange" role="group" aria-label="Zeitraum" style="margin-bottom:12px">${HIST_RANGES.map(r => `<button data-act="histrange" data-id="${r[0]}" aria-pressed="${r[0] === R[0]}">${r[1]}</button>`).join("")}</div>`;
  const pts = list.map(p => ({ t: p.t, v: (p.a || {})[id], rec: p.rec })).filter(p => p.v != null), L = info.level || 0, d = pts.length ? L - pts[0].v : 0;
  const nx = (typeof JOB_AT !== "undefined" ? JOB_AT : []).find(v => v > L), st = typeof sysStats === "function" ? sysStats().find(x => x.id === id) : null;
  h += `<div class="sheetcard" style="gap:10px;border-color:color-mix(in srgb,${col} 45%,var(--line))">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><div style="min-width:0"><div class="eyebrow" style="color:${col}">${st ? esc(st.ab) + " · " : ""}${pct(info.share || 0)} vom Charakter</div><h2 style="margin:2px 0 0;overflow-wrap:anywhere">${esc(n.name)}</h2><div class="bignum num" style="font-size:48px"${lvStyle(L)}>${fmt1(L)}</div></div>
      <div style="text-align:right"><div class="num" style="font-size:22px;font-weight:800;color:${d >= 0 ? "var(--ok)" : "var(--warn)"}">${signed(d)}</div><div class="small muted">${R[0] === "all" ? "seit Beginn" : `in ${R[1]}`}</div></div></div>
    <div class="erk htip small muted num" aria-live="polite">Antippen zeigt den Stand eines Tages.</div>
    ${pts.length ? lineChart(pts, { label: `${n.name} von ${fmt1(pts[0].v)} auf ${fmt1(L)}`, area: true, color: col, guides: nx ? [{ v: nx, label: `Titel-Stufe ab ${nx}` }] : [], h: 170 }) : `<div class="empty">Noch kein Verlauf.</div>`}
    ${pts.some(p => p.rec) ? `<div class="small muted"><span style="letter-spacing:2px">- -</span> gestrichelt: aus Einträgen rekonstruiert</div>` : ""}</div>`;
  const kids = m.kids[id] || [];
  if (kids.length) {
    h += `<section><div class="sechead"><h3>Talente und Messwerte</h3><span class="small muted">${R[0] === "all" ? "seit Beginn" : R[1]}</span></div><div class="sheetcard" style="padding:0;gap:0">`;
    const row = (c, sub) => { const cn = S.nodes[c.id]; if (!cn) return ""; const cp = list.map(p => ({ t: p.t, v: nodeHistVal(cn, p) })).filter(p => p.v != null), cl = m.info[c.id]?.level || 0, cd = cp.length ? cl - cp[0].v : null;
      const since = cp.length && cp[0].t > list[0].t + DAY ? `seit ${fmtShort(cp[0].t)}` : "";
      return `<button class="hnode${sub ? " sub" : ""}" data-act="open" data-id="${esc(c.id)}" data-tab="held"><span style="min-width:0"><b>${esc(cn.name)}</b><span class="small muted" style="display:block">${cn.kind === "wert" ? "Messwert" : "Talent"}${since ? " · " + since : ""}</span></span>
        <span style="text-align:right"><b class="num"${lvStyle(cl)}>${fmt1(cl)}</b><span class="small num" style="display:block;color:${cd == null ? "var(--muted)" : cd > 0.05 ? "var(--ok)" : cd < -0.05 ? "var(--warn)" : "var(--muted)"}">${cd == null ? "–" : signed(cd)}</span></span>${spark(cp.length ? cp : [{ v: cl }], col)}</button>`; };
    for (const c of kids) { h += row(c, false); for (const g of m.kids[c.id] || []) h += row(g, true); }
    h += `</div><div class="erk small muted" style="margin-top:8px">Kurven der Talente und Messwerte zeigen die gespeicherten Tagesstände (ab Version 2.31) und bei Messwerten deine früheren Eingaben. Antippen öffnet die Seite.</div></section>`;
  }
  h += `<button class="btn" data-act="open" data-id="${esc(id)}" data-tab="held" style="margin-top:14px">${esc(n.name)} öffnen</button>`;
  return h;
}

/* Du und deine Erzrivalen (2.04, Pauls Wunsch): Tagesstände aus S.rivals.arch.h (seit 2.02) neben deiner Kurve.
   3.144 (Pauls Wunsch): dazu die wachsenden Hauptfiguren mit festem Pfad (Mirio, Shoto, Gon, Killua) – ihre Werte kommen aus dem Pfad
   (rivalLevel für jeden Tag, ab Pfadbeginn). Chips wählen, wer in der Grafik steht (S.settings.growSel, Standard: die drei Erzrivalen). */
const GROW_CHARS = [["meDL", "var(--ink)", "Du (Duelllevel)"], ["rvA1", "#E8743B", "Bakugo"], ["rvA2", "#8E7CFF", "Jinwoo"], ["rv41", "#2FA36B", "Deku"], ["rv09", "#F2C94C", "Mirio"], ["rv54", "#E0607E", "Shoto"], ["rv96", "#9BD34A", "Gon"], ["rv83", "#56CCF2", "Killua"], ["rv51", "#B04FD8", "Frieza"]];
const GROW_DEF = ["meDL", "rvA1", "rvA2", "rv41"];
const growSel = () => { const g = S.settings && S.settings.growSel; return Array.isArray(g) ? g : GROW_DEF; };
function archHistHtml(list, L) {
  const A = S.rivals && S.rivals.arch; if (!A || !A.h) return "";
  const dk = A.dk ?? DEKU.start, arch = { rvA1: [0, A.bk], rvA2: [1, A.jw], rv41: [2, dk] }, sel = growSel();
  const keys = Object.keys(A.h).sort(), since = keys.length ? new Date(keys[0] + "T12:00").getTime() : Date.now();
  const rows = GROW_CHARS.map(([id, color, short]) => { let vals;
    if (id === "meDL") {   // 3.177: dein Duelllevel bei Durchschnittsform, aufgezeichnet seit 3.177
      vals = list.map(p => (A.h[dayKey(p.t)] || [])[3] ?? null); vals[vals.length - 1] = archRef(); const f = vals.find(x => x != null), now = vals[vals.length - 1];
      return { id, color, name: "dein Duelllevel", short, vals, now, d: now - f, on: sel.includes(id) }; }
    const r = RIVALS.find(x => x[0] === id); if (!r) return null;
    if (arch[id]) { const [k, now] = arch[id]; vals = list.map(p => (A.h[dayKey(p.t)] || [])[k] ?? null); vals[vals.length - 1] = now; }
    else { const P = typeof RIVAL_PATH !== "undefined" && RIVAL_PATH[id], t0 = P ? rpT(P[0][0]) - DAY / 2 : 0; vals = list.map(p => p.t + DAY / 2 >= t0 ? rivalLevel(r, Math.min(Date.now(), p.t + DAY / 2)) : null); vals[vals.length - 1] = rivalLv(r); }
    const f = vals.find(x => x != null), now = vals[vals.length - 1]; const nm = rivalName(r), sn = nm.includes(short) || (id === "rv41" && /Midoriya|Izuku/.test(nm)) ? short : nm;   // kurz für die Chips, eigene Namen bleiben
    return { id, color, name: nm, short: sn, vals, now, d: f != null && now != null ? now - f : 0, on: sel.includes(id) }; }).filter(Boolean);
  const dc = d => d > 0.05 ? "var(--ok)" : d < -0.05 ? "var(--warn)" : "var(--muted)";
  const chip = (c, n, v, d, id, on) => `<button type="button" class="gchip"${id ? ` data-act="growsel" data-id="${id}" aria-pressed="${on}"` : ` aria-pressed="true" disabled`} style="--gc:${c}"><span class="gdash"></span><b>${esc(n)}</b> <span class="num">${fmt1(v)}</span> <span class="num" style="color:${dc(d)}">${signed(d)}</span></button>`;
  const on = rows.filter(x => x.on);
  return `<section><div class="sechead"><h3>⚔ Wachstum</h3><span class="small muted">Erzrivalen seit ${esc(fmtShort(since))}</span></div><div class="sheetcard" style="gap:10px">
    <div class="gchips" role="group" aria-label="Figuren in der Grafik">${chip("var(--gold)", "Du", L, L - list[0].c, null, true)}${rows.map(x => chip(x.color, x.short, x.now, x.d, x.id, x.on)).join("")}</div>
    <div class="erk htip small muted num" aria-live="polite">Antippen zeigt die Stände eines Tages · Namen antippen blendet sie ein oder aus.</div>
    ${lineChart(list.map(p => ({ t: p.t, v: p.c, rec: p.rec })), { label: `Dein Level${on.length ? " und das von " + on.map(x => x.name).join(", ") : ""}`, color: "var(--gold)", ext: on.map(x => ({ name: x.name, color: x.color, vals: x.vals })), h: 170, minSpan: 6 })}
    <div class="erk small muted">Die Erzrivalen messen sich seit Version 3.177 an deinem Duelllevel (Werte, Ausrüstung, Fähigkeiten und Durchschnittsform); deine Linie dazu wird seitdem aufgezeichnet. Mirio, Shoto, Gon und Killua haben feste Wege und lassen sich von Deku mitziehen. Die Veränderung bezieht sich auf den gewählten Zeitraum.</div></div></section>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest('[data-act="growsel"]'); if (!b || !S) return;
  const id = b.dataset.id, cur = growSel().slice(), i = cur.indexOf(id); if (i >= 0) cur.splice(i, 1); else cur.push(id);
  S.settings = S.settings || {}; S.settings.growSel = GROW_CHARS.map(x => x[0]).filter(x => cur.includes(x)); saveState(); render();
});
