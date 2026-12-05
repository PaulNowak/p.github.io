/* ========== Idle-Mechaniken (ab 1.83, Pauls Wunsch): Talentbaum für Gold, Artefakte, „Während du weg warst“ ==========
   Grundsatz: nichts davon ändert Level oder XP. Alles wirkt nur auf Gold, Truhen und Komfort. */

/* ---------- Talentbaum ----------
   S.perks = {id: Stufe}. Lernen kostet Gold (Eintrag k:"perk", g: −Preis, his → zählt nicht für Serie/Woche, rückgängig möglich).
   Preis = Grundpreis × 2^Stufe. Ein Talent braucht das vorherige im selben Ast (mindestens Stufe 1). */
const PERKS = [
  { id: "goldader", ast: "Gold", name: "Goldader", max: 5, cost: 250, eff: L => `+${L * 5} % Gold auf alle Einträge` },
  { id: "zins", ast: "Gold", need: "goldader", name: "Sparbuch", max: 3, cost: 400, eff: L => `${fmtAmt([0, 0.3, 0.6, 1][L])} % Zinsen pro Tag auf dein Gold (höchstens ${[0, 25, 50, 100][L]} am Tag)` },
  { id: "feilschen", ast: "Gold", need: "zins", name: "Feilschen", max: 3, cost: 600, eff: L => `Belohnungen ${L * 5} % günstiger` },
  { id: "fund", ast: "Truhen", name: "Schatzsucher", max: 3, cost: 300, eff: L => `Zufallsfund ${3 + L} % statt 3 % je Eintrag` },
  { id: "glueck", ast: "Truhen", need: "fund", name: "Glückspilz", max: 2, cost: 600, eff: L => `seltene Truhen ${20 + L * 5} %, epische ${3 + L * 2} %` },
  { id: "spuersinn", ast: "Truhen", need: "glueck", name: "Spürsinn", max: 3, cost: 500, eff: L => `+${L * 3} Prozentpunkte Chance auf ein Artefakt je Truhe` },
  { id: "praemie", ast: "Haus", name: "Ordnungsprämie", max: 3, cost: 250, eff: L => `+${L * 10} % Gold auf Haus-Aufgaben` },
  { id: "blitz", ast: "Haus", need: "praemie", name: "Langer Blitz", max: 2, cost: 300, eff: L => `Blitz dauert ${15 + L * 5} statt 15 Minuten` },
  { id: "rueckblick", ast: "Haus", need: "blitz", name: "Hausmeister-Bericht", max: 1, cost: 400, eff: L => L ? "„Während du weg warst“ zeigt alle fälligen Haus-Aufgaben" : "„Während du weg warst“ zeigt die 3 dringendsten" }
];
const PERK_ASTE = [["Gold", "Mehr Gold und Zinsen"], ["Truhen", "Mehr und bessere Truhen"], ["Haus", "Ordnung lohnt sich mehr"]];
const perkL = id => (S && S.perks && S.perks[id]) || 0;
const perkDef = id => PERKS.find(p => p.id === id);
const perkCost = p => p.cost * 3 * Math.pow(2, perkL(p.id));   // ab 1.84 dreifach (Pauls Wunsch)
const perkOpen = p => !p.need || perkL(p.need) >= 1;
const blitzMin = () => ORD.blitzMin + 5 * perkL("blitz");
const effPrice = r => Math.max(1, Math.round(r.price * (1 - 0.05 * perkL("feilschen"))));
function learnPerk(id) {
  const p = perkDef(id); if (!p || perkL(id) >= p.max || !perkOpen(p)) return null;
  const c = perkCost(p); if (goldBalance() < c) return null;
  const now = Date.now(), mk = monthKey(now), e = { id: uid(), t: now, k: "perk", perk: id, lv: perkL(id) + 1, name: `${p.name} Stufe ${perkL(id) + 1}`, g: -c, his: true };
  S.perks = S.perks || {}; S.perks[id] = perkL(id) + 1;
  (LOGS[mk] = LOGS[mk] || []).push(e); saveState(); saveLog(mk);
  return e;
}
/* Rückgängig eines Talent-Kaufs: Stufe zurück (nur wenn es die letzte Stufe dieses Talents war) */
function undoPerk(e) { if (e.k === "perk" && S.perks && S.perks[e.perk] === e.lv) S.perks[e.perk] = e.lv - 1; }

/* ---------- Artefakte ----------
   S.arts = {id: Stufe 1–5}. Beim Öffnen einer Truhe: Chance gewöhnlich 4 %, selten 12 %, episch 35 % (+ Spürsinn).
   Doppelter Fund = Stufe +1. Bonus: +5 % Gold je Stufe auf Einträge, die das Attribut voranbringen (Haus: Haus-Aufgaben). */
const ARTS = [
  { id: "aKelch", attr: "6bc7c5ac", icon: "♨", name: "Kelch der Erholung" }, { id: "aKraeut", attr: "6bc7c5ac", icon: "✿", name: "Kräuterbeutel" },
  { id: "aHantel", attr: "8ade31d0", icon: "⚒", name: "Hantel des Titanen" }, { id: "aGuertel", attr: "8ade31d0", icon: "⛨", name: "Kriegsgürtel" },
  { id: "aStiefel", attr: "S1", icon: "➶", name: "Windläufer-Stiefel" }, { id: "aAtem", attr: "S1", icon: "◎", name: "Atemstein" },
  { id: "aRing", attr: "fdd59cf2", icon: "♛", name: "Siegelring" }, { id: "aFeder", attr: "fdd59cf2", icon: "✒", name: "Goldene Feder" },
  { id: "aKompass", attr: "S2", icon: "✧", name: "Kompass der Freiheit" }, { id: "aKiste", attr: "S2", icon: "▣", name: "Vorratskiste" },
  { id: "aBesen", attr: "haus", icon: "⌂", name: "Besen der Ordnung" }, { id: "aSchl", attr: "haus", icon: "⚿", name: "Hausschlüssel" }
];
const ART_MAX = 5, ART_CHANCE = { 1: 0.04, 2: 0.12, 3: 0.35 };
const artL = id => (S && S.arts && S.arts[id]) || 0;
const artAttrName = a => a.attr === "haus" ? "Haus & Garten" : (S.nodes[a.attr]?.name || "Attribut");
function artBonus(attr) { return ARTS.filter(a => a.attr === attr).reduce((s, a) => s + 0.05 * artL(a.id), 0); }
function rollArtifact(c) {
  const ch = (ART_CHANCE[c.tier] || 0.04) + 0.03 * perkL("spuersinn"); if (rng() >= ch) return null;
  const pool = ARTS.filter(a => artL(a.id) < ART_MAX); if (!pool.length) return null;
  const a = pool[Math.floor(rng() * pool.length)];
  S.arts = S.arts || {}; S.arts[a.id] = artL(a.id) + 1; c.art = a.id; c.artL = S.arts[a.id];
  return a;
}
/* Gold-Faktor eines Eintrags: Goldader + Ordnungsprämie + Artefakt des stärksten Attributs */
function goldMult(e) {
  let m = 1 + 0.05 * perkL("goldader");
  const t = S.tasks[e.task];
  if (t && t.ord) m += 0.1 * perkL("praemie") + artBonus("haus");
  else { const top = (e.xa || []).filter(p => p[1] > 0).sort((a, b) => b[1] - a[1])[0]; if (top) m += artBonus(top[0]); }
  return m;
}

/* ---------- Zinsen ----------
   Einmal pro Tag (beim ersten Öffnen): Zinsen auf das Gold, für verpasste Tage nachgeholt (höchstens 30). */
function interestTick(now = Date.now()) {
  const L = perkL("zins"); if (!L || !goldCfg().on) { if (S) S.zinsT = dayStart(now); return 0; }
  const today = dayStart(now), from = S.zinsT || today; if (from >= today) { S.zinsT = today; return 0; }
  const days = Math.min(30, Math.round((today - from) / DAY)), rate = [0, 0.003, 0.006, 0.01][L], cap = [0, 25, 50, 100][L];
  let bal = goldBalance(), sum = 0; for (let k = 0; k < days; k++) { const z = Math.min(cap, Math.floor(Math.max(0, bal) * rate)); sum += z; bal += z; }
  S.zinsT = today;
  if (sum > 0) { const mk = monthKey(now), e = { id: uid(), t: now, k: "zins", name: "Zinsen", days, g: sum, his: true }; (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk); }
  saveState();
  return sum;
}

/* ---------- „Während du weg warst“ ----------
   Nach mindestens 6 Stunden Pause: Karte oben auf „Held“ mit Zinsen, Level-Veränderung, Hauszustand, Fälligem und Truhen. */
const AWAY_MIN = 6 * 3600e3;
let awayDone = false;
function awayTick() {
  if (!S || awayDone) return; awayDone = true;
  const now = Date.now(), seen = S.seen || 0;
  const zins = interestTick(now);
  if (seen && now - seen >= AWAY_MIN) {
    const H = S.hist || {}, k0 = toDateInput(seen), snap = H[k0], m = model(), items = [];
    if (zins > 0) items.push({ icon: "◉", text: `Zinsen: +${fmt(zins)} Gold`, good: true });
    if (snap) { const d = m.level - snap.c; if (Math.abs(d) >= 0.05) items.push({ icon: d > 0 ? "▲" : "▼", text: `Charakter ${d > 0 ? "+" : "−"}${fmt1(Math.abs(d))} Level`, good: d > 0 });
      for (const r of m.roots) { const a0 = (snap.a || {})[r.id]; if (a0 == null) continue; const da = m.info[r.id].level - a0; if (Math.abs(da) >= 0.5) items.push({ icon: da > 0 ? "▲" : "▼", text: `${r.name} ${da > 0 ? "+" : "−"}${fmt1(Math.abs(da))}`, good: da > 0, id: r.id }); } }
    if (S.ord && typeof ordHouseZ === "function") {
      let zs = 0, zw = 0; for (const t of ordTasks()) { const c = ordCond(t, seen, ordLastBefore(t.id, seen)); if (c == null) continue; const w = Math.max(0.1, +t.ord.w || 1); zs += w * c; zw += w; }
      const z0 = zw ? zs / zw : null, z1 = ordHouseZ(now); if (z0 != null && z1 != null && Math.abs(z1 - z0) >= 0.01) items.push({ icon: "⌂", text: `Hauszustand ${Math.round(z0 * 100)} → ${Math.round(z1 * 100)} %`, good: z1 > z0, act: "haus" });
      const due = ordTasks().filter(t => ordCond(t, now) != null && ordDue(t, now).due).sort((a, b) => (ordCond(a) ?? 1) - (ordCond(b) ?? 1));
      if (due.length) items.push({ icon: "!", text: `${due.length} Haus-Aufgaben fällig: ${due.slice(0, perkL("rueckblick") ? 99 : 3).map(t => t.name).join(", ")}${!perkL("rueckblick") && due.length > 3 ? " …" : ""}`, act: "haus" });
    }
    const nc = goldCfg().on ? rewardStats().closed.length : 0; if (nc) items.push({ icon: "▣", text: `${nc} ${nc === 1 ? "Truhe wartet" : "Truhen warten"} auf dich`, good: true, act: "loot" });
    if (items.length) S.away = { t: now, since: seen, items };
  }
  S.seen = now; saveState();
}
function seenTick() { if (!S) return; const now = Date.now(); if (now - (S.seen || 0) > 10 * 60000) { S.seen = now; saveState(); } }
function awayCardHtml() {
  const a = S.away; if (!a || !a.items || Date.now() - a.t > 12 * 3600e3) return "";
  const h = Math.round((a.t - a.since) / 3600e3), when = h >= 48 ? `${Math.round(h / 24)} Tage` : `${h} Stunden`;
  return `<section class="sheetcard awaycard" style="gap:10px;margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><h3 style="margin:0">Während du weg warst</h3><button class="link small" data-act="awayclose">Schließen</button></div>
    <div class="small muted">Seit ${esc(when)}</div>
    <div style="display:grid;gap:8px">${a.items.map(it => `<${it.act || it.id ? "button" : "div"} class="awayrow"${it.act ? ` data-act="tab" data-tab="${it.act}"` : it.id ? ` data-act="open" data-id="${esc(it.id)}"` : ""}><span class="awayico${it.good ? " good" : it.good === false ? " bad" : ""}" aria-hidden="true">${esc(it.icon)}</span><span>${esc(it.text)}</span></${it.act || it.id ? "button" : "div"}>`).join("")}</div></section>`;
}

/* ---------- Ansicht im Schatz-Tab: Talente und Sammlung ---------- */
function lootTabs() {
  const t = UI.lootTab || "schatz";
  return `<div class="chiprow" role="group" aria-label="Bereich" style="margin-bottom:14px">${[["schatz", "Schatz"], ["talente", "Talente"], ["sammlung", "Sammlung"]].map(([k, l]) => `<button data-act="loottab" data-id="${k}" aria-pressed="${k === t}">${l}${k === "sammlung" ? ` <span class="muted num">${ARTS.filter(a => artL(a.id)).length}/${ARTS.length}</span>` : ""}</button>`).join("")}</div>`;
}
function viewPerks() {
  const bal = goldBalance();
  let h = `<div class="small muted" style="margin-bottom:12px">Talente kosten Gold und wirken dauerhaft, aber nur auf Gold, Truhen und Komfort, nie auf Level. Jede Stufe kostet das Doppelte der vorigen.</div>`;
  for (const [ast, sub] of PERK_ASTE) {
    h += `<section><div class="sechead"><h3>${esc(ast)}</h3><span class="small muted">${esc(sub)}</span></div><div class="perktree">`;
    for (const p of PERKS.filter(x => x.ast === ast)) {
      const L = perkL(p.id), open = perkOpen(p), full = L >= p.max, c = perkCost(p), can = open && !full && bal >= c;
      h += `<div class="perk${L ? " on" : ""}${open ? "" : " locked"}"><div class="perk-dots" aria-label="Stufe ${L} von ${p.max}">${Array.from({ length: p.max }, (_, k) => `<i class="${k < L ? "on" : ""}"></i>`).join("")}</div>
        <div class="perk-main"><b>${esc(p.name)}</b><span class="small">${esc(p.eff(Math.max(1, L)))}${L && !full ? `<br><span class="muted">Nächste Stufe: ${esc(p.eff(L + 1))}</span>` : ""}</span>${open ? "" : `<span class="small muted">braucht ${esc(perkDef(p.need).name)}</span>`}</div>
        ${full ? `<span class="small" style="color:var(--gold);font-weight:700">Voll</span>` : `<button class="btn${can ? " gold" : ""}" data-act="perklearn" data-id="${p.id}" ${can ? "" : "disabled"}>${coin}${fmt(c)}</button>`}</div>`;
    }
    h += `</div></section>`;
  }
  return h;
}
function viewArts() {
  const n = ARTS.filter(a => artL(a.id)).length;
  let h = `<div class="small muted" style="margin-bottom:12px">Artefakte findest du selten beim Öffnen von Truhen (gewöhnlich ${ART_CHANCE[1] * 100 + 3 * perkL("spuersinn")} %, selten ${ART_CHANCE[2] * 100 + 3 * perkL("spuersinn")} %, episch ${ART_CHANCE[3] * 100 + 3 * perkL("spuersinn")} %). Jedes gibt +5 % Gold je Stufe auf Einträge, die sein Attribut voranbringen. Doppelte Funde heben die Stufe (bis ${ART_MAX}).</div>
    <div class="sheetcard" style="gap:6px;margin-bottom:14px"><div style="display:flex;justify-content:space-between"><b>Sammlung</b><span class="num">${n} / ${ARTS.length}</span></div>${bar(n / ARTS.length, "thin xp")}</div>`;
  const groups = [...new Set(ARTS.map(a => a.attr))];
  h += `<div class="artgrid">`;
  for (const g of groups) for (const a of ARTS.filter(x => x.attr === g)) {
    const L = artL(a.id), col = g === "haus" ? "var(--gold)" : colorOf(g);
    h += L ? `<div class="art on" style="--pc:${col}"><span class="art-ico" aria-hidden="true">${esc(a.icon)}</span><b>${esc(a.name)}</b><span class="small muted">${esc(artAttrName(a))}</span><span class="art-stars" aria-label="Stufe ${L} von ${ART_MAX}">${"★".repeat(L)}<span class="muted">${"★".repeat(ART_MAX - L)}</span></span><span class="small num" style="color:var(--gold)">+${L * 5} % Gold</span></div>`
      : `<div class="art"><span class="art-ico" aria-hidden="true">?</span><b class="muted">Unbekannt</b><span class="small muted">${esc(artAttrName(a))}</span></div>`;
  }
  return h + `</div>`;
}

/* Abzeichen für die Sammlung */
BADGES.push(
  { id: "art1", icon: "✦", name: "Fundstück", desc: "Erstes Artefakt", tier: 1, val: () => ARTS.filter(a => artL(a.id)).length, goal: 1 },
  { id: "art6", icon: "✦", name: "Sammler", desc: "6 verschiedene Artefakte", tier: 2, val: () => ARTS.filter(a => artL(a.id)).length, goal: 6 },
  { id: "art12", icon: "✦", name: "Kurator", desc: "Alle 12 Artefakte", tier: 3, val: () => ARTS.filter(a => artL(a.id)).length, goal: 12 },
  { id: "perk5", icon: "✚", name: "Gelehrt", desc: "5 Talentstufen gelernt", tier: 1, val: () => Object.values((S && S.perks) || {}).reduce((s, v) => s + v, 0), goal: 5 }
);

/* ---------- Ereignisse ---------- */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "loottab") { UI.lootTab = id; render(); }
  else if (a === "awayclose") { delete S.away; saveState(); render(); }
  else if (a === "perklearn") { const p = perkDef(id); if (!p) return; if (!armed(b, `${p.name} für ${fmt(perkCost(p))}?`)) return;
    const e = learnPerk(id); if (!e) { toast("Nicht genug Gold."); return; } const nb = checkBadges(); render();
    toast(`✚ ${esc(e.name)} gelernt · ${goldTxt(e.g)}${nb.length ? `<br>🏅 Abzeichen: ${nb.map(x => esc(x.name)).join(", ")}` : ""}`, e.id); }
});
