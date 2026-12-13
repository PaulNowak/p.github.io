/* ========== Waffenkammer (2.48, Pauls Wunsch; Konzept grind-konzept-turnier-belohnungen.md) ==========
   Gold-Shop für Ausrüstung, Tränke und dauerhafte Stärkung. Grundsatz: wirkt nur im Kampf (Turnier und Rivalen-Duelle),
   nie auf Level oder XP; die Rangliste bleibt nach Level. Tränke nur im Turnier, höchstens einer pro Tag.
   Bewusst klein gehalten (Pauls Vorgabe „strenger“): Szenario Silber-Mittelfeld → +2,5 Level, Form +3 %, 1–2 Teile
   ≈ +4–5 Plätze, davon die Teile ≈ 1 Platz.
   - Ausrüstung: 5 Plätze, je ein Attribut. Seltenheit Gewöhnlich +1 (1.500) · Selten +2 (4.500) · Episch +4 (9.000, ab einmal
     Silber-K.-o.) · Legendär +6 (20.000, ab einmal Gold-K.-o.) · Mythisch +9 (45.000, ab einmal Halbfinale). Ein Kauf ersetzt das
     alte Teil, das alte bringt 50 % seines Preises zurück. (2.49: obere Stufen günstiger und stärker, vorher +3/12.000 · +5/30.000 ·
     +8/75.000 bei 25 % – in 15 Turnieren kamen so nur +3,4 bis +4,1 Kampfwert zusammen, jetzt +5 bis +6,3.)
     Der Laden zeigt die echte Wirkung auf den Kampfwert (je nach Rang des Attributs zählen 10–35 %).
   - Tränke: Kampfelixier +2 Kampfwert heute (600) · Konzentrationstrank Form holt 12 % des Abstands zu 100 % auf (800; bis 2.51 +2 Formpunkte) · Heldentrank +3 Kampfwert
     im nächsten K.-o.-Kampf (2.500).
   - Dauerhaft: Kampferfahrung +0,5/+1/+2/+3 Kampfwert (8.000/20.000/45.000/100.000) · Turnierroutine 5/10/15 % des Abstands zu 100 % Form
     (10.000/25.000/60.000; bis 2.51 +1/+2/+3 Formpunkte) · Nervenstärke +1/+2 im K.-o. (12.000/35.000, ab einmal Gold-K.-o.). */
const GEAR_SLOTS = [
  { id: "waffe", ab: "STR", name: "Waffe", names: ["Holzschwert", "Stahlklinge", "Runenschwert", "Drachenzahn", "Klinge des Monarchen"] },
  { id: "stiefel", ab: "AGI", name: "Stiefel", names: ["Lederstiefel", "Läuferstiefel", "Windschritt", "Schattenschritt", "Blitzschritt"] },
  { id: "ruestung", ab: "VIT", name: "Rüstung", names: ["Lederwams", "Kettenhemd", "Plattenpanzer", "Drachenschuppen", "Rüstung des Unbeugsamen"] },
  { id: "amulett", ab: "INT", name: "Amulett", names: ["Kupferamulett", "Silberamulett", "Amulett der Weitsicht", "Auge des Strategen", "Siegel des Herrschers"] },
  { id: "ring", ab: "PER", name: "Ring", names: ["Eisenring", "Jadering", "Ring der Sinne", "Ring des Jägers", "Ring der Freiheit"] }
];
const GEAR_TIERS = [
  { name: "Gewöhnlich", b: 1, price: 1500, color: "#C8874A" },
  { name: "Selten", b: 2, price: 4500, color: "#4DA8FF" },
  { name: "Episch", b: 4, price: 9000, color: "#A98BFF", need: 64, needTxt: "einmal Silber-K.-o." },
  { name: "Legendär", b: 6, price: 20000, color: "#F2A93B", need: 32, needTxt: "einmal Gold-K.-o." },
  { name: "Mythisch", b: 9, price: 45000, color: "#FF4F7B", need: 4, needTxt: "einmal Halbfinale" }
];
const GEAR_REFUND = 0.5;
/* Wirkung eines Teils auf den Kampfwert (mit allem, was schon angelegt ist) */
function gearKwGain(slot, t) {
  const st = sysStats(), base = DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return x ? x.L : 1; }), s = gearSlot(slot), i = DUEL_ORDER.indexOf(s.ab);
  const cur = DUEL_ORDER.map((ab, j) => combatL(ab, base[j])), nx = cur.slice(), d = GEAR_TIERS[t].b - (gearTier(slot) >= 0 ? GEAR_TIERS[gearTier(slot)].b : 0);
  nx[i] = clamp(cur[i] + d, 1, 100); return duelF(nx) - duelF(cur);
}
const POTIONS = [
  { id: "elixier", name: "Kampfelixier", eff: "+2 Kampfwert in allen Turnierkämpfen heute", price: 600, T: 2 },
  { id: "fokus", name: "Konzentrationstrank", eff: "Form holt heute in allen Turnierkämpfen 12 % des Abstands zu 100 % auf (z. B. 70 % → 73,6 %)", price: 800, gap: 0.12 },
  { id: "held", name: "Heldentrank", eff: "+3 Kampfwert im nächsten K.-o.-Kampf", price: 2500, T: 3, ko: true }
];
/* 2.51 (Pauls Wunsch „uneindeutig erklärt“): what = was es tut, eff = Gesamtwert einer Stufe; Stufen ersetzen sich, sie addieren sich nicht. */
const BOOSTS = [
  { id: "erfahrung", name: "Kampferfahrung", what: "Alle fünf Attribute zählen im Kampf höher. Gilt im Turnier und in Rivalen-Duellen.", w: "im Turnier und in Rivalen-Duellen", s: v => `+${fmtAmt(v)}`, eff: v => `+${fmtAmt(v)} Kampfwert`, tiers: [[0.5, 8000], [1, 20000], [2, 45000], [3, 100000]] },
  { id: "routine", name: "Turnierroutine", what: "Deine Form zählt im Turnier näher an der Bestform: Jede Stufe holt einen Teil des Abstands zu 100 % auf (Stufe 1: 5 %, also 70 % → 71,5 % und 90 % → 90,5 %). Weil oben jeder Prozentpunkt mehr zählt, bringt das bei jeder Form etwa gleich viel.", w: "in jedem Turnierkampf", s: v => `${v} %`, eff: v => `${v} % des Abstands zur Bestform`, tiers: [[5, 10000], [10, 25000], [15, 60000]] },
  { id: "nerven", name: "Nervenstärke", need: 32, needTxt: "frei nach einmal Gold-K.-o.", what: "Extra-Kampfwert in jedem K.-o.-Kampf des Turniers (Gold- und Silber-K.-o.), nicht in der Gruppenphase.", w: "in jedem K.-o.-Kampf des Turniers", s: v => `+${v}`, eff: v => `+${v} Kampfwert`, tiers: [[1, 12000], [2, 35000]] }
];
/* Wirkung in Kampfwert und als Siegchance in einem engen Kampf (2.51). DUEL_EVEN_SD aus der Kampf-Simulation:
   +1 Kampfwert macht aus 50 : 50 etwa 59 : 41 (je nach Gegnertyp +8 bis +10 Punkte), +2 etwa 67 : 33, +3 etwa 74 : 26. */
const DUEL_EVEN_SD = 4.4;
const evenOdds = d => clamp(Math.round(100 * tourPhi(d / DUEL_EVEN_SD)), 1, 99);   // Siegchance in % in einem Kampf, der sonst 50 : 50 stünde
function boostCtx() {
  let W = 0.6; try { if (S && S.tour) W = tourWAt(Date.now()).W; } catch (e) { }
  const st = sysStats(), KW = duelF(DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return combatL(ab, x ? x.L : 1); }));
  return { W, KW };
}
/* Gesamtwirkung von Stufe L (1-basiert, 0 = nicht gelernt) in Kampfwert; Turnierroutine bei der aktuellen Form */
function boostKw(b, L, ctx) {
  const v = L ? b.tiers[L - 1][0] : 0;
  return b.id === "routine" ? (100 - ctx.KW) * (tourG(tourWb(ctx.W, v / 100)) - tourG(ctx.W)) : v;
}
const gearSlot = id => GEAR_SLOTS.find(s => s.id === id);
const gearTier = slot => { const t = S && S.gear ? S.gear[slot] : null; return t == null ? -1 : t; };
const gearOfAb = ab => GEAR_SLOTS.find(s => s.ab === ab);
const gearBonus = ab => { const s = gearOfAb(ab), t = s ? gearTier(s.id) : -1; return t >= 0 ? GEAR_TIERS[t].b : 0; };
const gearName = (slot, t) => gearSlot(slot).names[t];
const boostDef = id => BOOSTS.find(b => b.id === id);
const boostL = id => { const b = boostDef(id); return Math.min((S && S.boosts && S.boosts[id]) || 0, b ? b.tiers.length : 0); };
const boostV = id => { const L = boostL(id); return L ? boostDef(id).tiers[L - 1][0] : 0; };
const tourBestPlace = () => (S && S.tourBest) || 999;
const tierOpen = need => !need || tourBestPlace() <= need;
/* Kampf-Attribut mit Ausrüstung und Kampferfahrung (für Rivalen-Duell und Turnier) */
const combatL = (ab, L) => clamp(L + gearBonus(ab) + boostV("erfahrung"), 1, 100);
/* Form mit Zuschlag (2.52): holt den Anteil gap des Abstands zu 100 % auf. Vorher +x Prozentpunkte – das brachte bei Form 50–70 %
   kaum etwas (+1 % ≈ +0,4 Kampfwert) und ab 90 % sehr viel (+3 % ≈ +6,7), weil die Form-Kurve oben steil ist. So bleibt die Wirkung
   bei jeder Form etwa gleich (Stufe 1 ≈ +0,7 bis +1,1 Kampfwert bei Kampfwert 53). */
const tourWb = (W, gap) => Math.min(1, W + (gap || 0) * (1 - W));
/* Turnier-Zuschläge für einen Kampf: Form-Anteil und Kampfwert (Tränke, Routine, Nervenstärke, Heldentrank) */
function tourBoosts(t, ko, key) {
  const day = dayStart(t), P = (S && S.potions) || [];
  let gap = boostV("routine") / 100, dT = 0, held = null;
  for (const p of P) if (p.day === day) { const d = POTIONS.find(x => x.id === p.id); if (!d || d.ko) continue; gap += d.gap || 0; dT += d.T || 0; }
  if (ko) { dT += boostV("nerven"); held = P.find(p => p.id === "held" && p.t <= t && (!p.used || p.used === key)); if (held) dT += POTIONS.find(x => x.id === "held").T; }
  return { gap, dT, held };
}
const potionToday = () => ((S && S.potions) || []).find(p => p.day === dayStart(Date.now()));
const potionHeldOpen = () => ((S && S.potions) || []).find(p => p.id === "held" && !p.used);
function tourRunning(now = Date.now()) { const T = S && S.tour; return !!T && now >= T.start && now < tourAt(T, TOUR.days, 1); }

/* ---------- Kaufen ---------- */
function gearLog(e) { const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); touch(); saveState(); saveLog(mk); return e; }
function buyGear(slot, t) {
  const s = gearSlot(slot), d = GEAR_TIERS[t], cur = gearTier(slot); if (!s || !d || t <= cur || !tierOpen(d.need)) return null;
  const refund = cur >= 0 ? Math.round(GEAR_TIERS[cur].price * GEAR_REFUND) : 0, cost = d.price - refund; if (goldBalance() < cost) return null;
  S.gear = S.gear || {}; S.gear[slot] = t;
  return gearLog({ id: uid(), t: Date.now(), k: "gear", kind: "item", slot, tier: t, prev: cur, name: `${gearName(slot, t)} (${s.name}, ${d.name})`, g: -cost, his: true });
}
function buyBoost(id) {
  const b = boostDef(id), L = boostL(id); if (!b || L >= b.tiers.length || !tierOpen(b.need)) return null;
  const cost = b.tiers[L][1]; if (goldBalance() < cost) return null;
  S.boosts = S.boosts || {}; S.boosts[id] = L + 1;
  return gearLog({ id: uid(), t: Date.now(), k: "gear", kind: "boost", boost: id, lv: L + 1, name: `${b.name} Stufe ${L + 1}`, g: -cost, his: true });
}
function buyPotion(id) {
  const d = POTIONS.find(x => x.id === id); if (!d || potionToday() || !tourRunning() || (d.ko && potionHeldOpen())) return null;
  if (goldBalance() < d.price) return null;
  const now = Date.now(); S.potions = (S.potions || []).filter(p => p.t > now - 90 * DAY || (p.id === "held" && !p.used)).concat([{ id, t: now, day: dayStart(now) }]);
  return gearLog({ id: uid(), t: now, k: "gear", kind: "potion", potion: id, name: d.name, g: -d.price, his: true });
}
/* Rückgängig (aus undoEntry) */
function undoGear(e) {
  if (e.k !== "gear") return;
  if (e.kind === "item" && S.gear && S.gear[e.slot] === e.tier) { if (e.prev >= 0) S.gear[e.slot] = e.prev; else delete S.gear[e.slot]; }
  else if (e.kind === "boost" && S.boosts && S.boosts[e.boost] === e.lv) S.boosts[e.boost] = e.lv - 1;
  else if (e.kind === "potion" && S.potions) { const i = S.potions.findIndex(p => p.id === e.potion && Math.abs(p.t - e.t) < 2000 && !p.used); if (i >= 0) S.potions.splice(i, 1); }
}

/* ---------- Anzeige ---------- */
function gearLineHtml(rootId) {   // Attribut-Karte auf der Startseite
  const n = S.nodes[rootId]; if (!n) return "";
  const st = STAT_MAP.find(x => x[0].test(n.name || "")), ab = st && st[1], s = ab && gearOfAb(ab), t = s ? gearTier(s.id) : -1, ex = boostV("erfahrung");
  if (t < 0) return "";   // nur bei angelegter Ausrüstung
  return `<div class="small muted gearline">⚔ <b style="color:${GEAR_TIERS[t].color}">${esc(gearName(s.id, t))}</b> +${GEAR_TIERS[t].b}${ex ? ` · Kampferfahrung +${fmtAmt(ex)}` : ""} → im Kampf <b class="num">${fmt1(combatL(ab, model().info[rootId].level))}</b></div>`;
}
function viewArmory() {
  const bal = goldBalance(), D = Math.max(10, rewardStats().avgDay || 0), now = Date.now();
  const days = c => { const d = Math.max(0, c - bal) / D; return d < 1 ? "jetzt" : d < 60 ? `≈ ${Math.ceil(d)} Tage Gold` : `≈ ${fmt1(d / 30.4)} Monate Gold`; };
  const st = sysStats(), base = DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return x ? x.L : 1; }), kw0 = duelF(base.map(x => clamp(x, 1, 100))), kw1 = duelF(DUEL_ORDER.map((ab, i) => combatL(ab, base[i])));
  let h = `<div class="sheetcard goldcard"><div class="goldhead"><div><div class="eyebrow">Dein Gold</div><div class="goldbig num">${coin}${fmt(bal)}</div></div>
    <div class="small muted num" style="text-align:right">Ø ${fmt(D)} pro Tag<br>Kampfwert ${fmt1(kw0)} → <b style="color:var(--ink)">${fmt1(kw1)}</b></div></div>
    <div class="small muted">Wirkt nur im Kampf (Turnier und Rivalen-Duelle), nie auf Level oder XP. Höhere Seltenheiten gibt es erst nach Turnier-Erfolgen${tourBestPlace() < 999 ? ` (deine Bestplatzierung: Platz ${tourBestPlace()})` : ""}.</div></div>`;
  /* Ausrüstung */
  h += `<section><div class="sechead"><h3>Ausrüstung</h3><span class="small muted">je Platz ein Teil · altes Teil bringt 50 % zurück</span></div><div class="list">`;
  for (const s of GEAR_SLOTS) {
    const cur = gearTier(s.id), row = st.find(y => y.ab === s.ab);
    const btns = GEAR_TIERS.map((d, t) => { if (t <= cur) return ""; const open = tierOpen(d.need), refund = cur >= 0 ? Math.round(GEAR_TIERS[cur].price * GEAR_REFUND) : 0, cost = d.price - refund, can = open && bal >= cost, kg = gearKwGain(s.id, t);
      return `<button class="gearbuy" style="--gc:${d.color}" data-act="gearbuy" data-id="${s.id}:${t}" ${can ? "" : "disabled"} aria-label="${esc(gearName(s.id, t))} kaufen für ${fmt(cost)} Gold, Kampfwert plus ${fmt1(kg)}"><b>${esc(d.name)} +${d.b}</b><span class="small num">≈ +${fmt1(kg)} Kampfwert</span><span class="num">${fmt(cost)}</span><span class="small">${open ? (can ? "kaufen" : days(cost)) : "🔒 " + esc(d.needTxt)}</span></button>`; }).join("");
    h += `<div class="sheetcard gearcard" style="gap:8px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><b>${esc(s.name)} <span class="small muted">${esc(row ? row.name : s.ab)}</span></b>
      <span class="small">${cur >= 0 ? `<b style="color:${GEAR_TIERS[cur].color}">${esc(gearName(s.id, cur))}</b> +${GEAR_TIERS[cur].b}` : `<span class="muted">leer</span>`}</span></div>
      ${btns ? `<div class="gearrow">${btns}</div>` : `<div class="small muted">Höchste Stufe erreicht.</div>`}</div>`;
  }
  h += `</div></section>`;
  /* Tränke */
  const run = tourRunning(now), pt = potionToday(), ho = potionHeldOpen();
  h += `<section><div class="sechead"><h3>Tränke</h3><span class="small muted">nur im Turnier · höchstens einer pro Tag</span></div><div class="list">${POTIONS.map(d => { const can = run && !pt && !(d.ko && ho) && bal >= d.price;
      const why = !run ? "nur während eines Turniers" : pt ? `heute schon: ${esc(POTIONS.find(x => x.id === pt.id).name)}` : d.ko && ho ? "wartet schon auf den nächsten K.-o.-Kampf" : bal < d.price ? days(d.price) : "";
      return `<div class="task reward"><div class="main"><div class="title">${esc(d.name)}</div><div class="sub">${esc(d.eff)} · ${goldTxt(d.price)}${why ? ` · <span class="muted">${why}</span>` : ""}</div></div><button class="btn${can ? " gold" : ""}" data-act="potionbuy" data-id="${d.id}" ${can ? "" : "disabled"}>Trinken</button></div>`; }).join("")}</div></section>`;
  /* Dauerhaft (2.51: klarer erklärt – was es tut, Stufenleiter wie bei den Talenten, Wirkung als Siegchance) */
  const ctx = boostCtx();
  h += `<section><div class="sechead"><h3>Dauerhafte Stärkung</h3><span class="small muted">einmal lernen · gilt für immer</span></div>
    <div class="small muted" style="margin:-4px 0 10px">Kampfwert ist deine Kampfstärke aus den fünf Attributen (gerade ${fmt1(kw1)}). Jede Stufe ersetzt die vorige: Kampferfahrung Stufe 2 heißt insgesamt +1, nicht +1,5. Zum Gefühl: +1 Kampfwert hebt deine Siegchance in einem engen Kampf von 50 % auf etwa ${evenOdds(1)} %.</div>
    <div class="list">${BOOSTS.map(b => boostCardHtml(b, bal, ctx, days)).join("")}</div></section>`;
  return h;
}
function boostCardHtml(b, bal, ctx, days) {
  const L = boostL(b.id), N = b.tiers.length, open = tierOpen(b.need), nx = L < N ? b.tiers[L] : null, can = open && nx && bal >= nx[1];
  const ladder = b.tiers.map(([v, c], k) => `<span class="pt${k < L ? " on" : k === L ? " next" : ""}"><b>${esc(b.s(v))}</b><span class="num">${k < L ? "✓" : fmt(c)}</span></span>`).join("");
  const kwTxt = k => b.id === "routine" ? ` <span class="muted">≈ +${fmt1(boostKw(b, k, ctx))} Kampfwert bei deiner Form ${fmt(ctx.W * 100)} %</span>` : "";
  let next = `<span class="small" style="color:var(--gold);font-weight:700">Höchste Stufe erreicht</span>`;
  if (nx) {
    const more = L ? ` <span class="muted">(${b.s(nx[0] - b.tiers[L - 1][0])} mehr als jetzt)</span>` : "";
    next = `<div class="perk-next"><span class="small">Stufe ${L + 1}: ${L ? "insgesamt " : ""}<b>${esc(b.eff(nx[0]))}</b>${more}${b.id === "routine" ? "<br>" + kwTxt(L + 1).trim() : ""}<br>Siegchance in einem engen Kampf: 50 % → <b class="num">${evenOdds(boostKw(b, L + 1, ctx))} %</b><br><span class="muted">${open ? (can ? "jetzt leistbar" : esc(days(nx[1]))) : "🔒 " + esc(b.needTxt)}</span></span>
      <button class="btn${can ? " gold" : ""}" data-act="boostbuy" data-id="${b.id}" ${can ? "" : "disabled"} aria-label="${esc(b.name)} Stufe ${L + 1} lernen für ${fmt(nx[1])} Gold">${coin}${fmt(nx[1])}</button></div>`;
  }
  return `<div class="perk solo${L ? " on" : ""}${open ? "" : " locked"}"><div class="perk-main"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${esc(b.name)}</b><span class="small muted num">Stufe ${L} / ${N}</span></div>
    <span class="small muted">${esc(b.what)}</span>
    <span class="small">Jetzt: ${L ? `<b>${esc(b.eff(b.tiers[L - 1][0]))}</b> ${esc(b.w)}${kwTxt(L)}` : `<span class="muted">noch nicht gelernt</span>`}</span>
    <div class="ptiers">${ladder}</div>${next}</div></div>`;
}
/* Turnier-Gegenstände als Belohnungen im Schatz (2.50, Pauls Wunsch): je Platz die nächste Stufe, Tränke, nächste Stufe der Boosts.
   Gleiche Knöpfe wie in der Waffenkammer (zweimal tippen). */
function rewardItemsHtml(bal) {
  const D = Math.max(10, rewardStats().avgDay || 0), run = tourRunning(), pt = potionToday(), ho = potionHeldOpen();
  const days = c => { const d = Math.max(0, c - bal) / D; return d < 1 ? "" : d < 60 ? ` · noch ≈ ${Math.ceil(d)} Tage Gold` : ` · noch ≈ ${fmt1(d / 30.4)} Monate Gold`; };
  const row = (title, sub, cost, act, id, label, can, frac) => `<div class="task reward"><div class="main"><div class="title">${title}</div><div class="sub">${sub}</div>${frac != null ? bar(clamp(frac, 0, 1), "thin xp") : ""}</div><button class="btn${can ? " gold" : ""}" data-act="${act}" data-id="${esc(id)}" ${can ? "" : "disabled"}>${label}</button></div>`;
  let h = "";
  for (const s of GEAR_SLOTS) {
    /* angezeigt wird die beste freigeschaltete Stufe, die man sich leisten kann, sonst die nächste – Stufen lassen sich überspringen */
    const cur = gearTier(s.id), costOf = k => GEAR_TIERS[k].price - (cur >= 0 ? Math.round(GEAR_TIERS[cur].price * GEAR_REFUND) : 0);
    const open = []; for (let k = cur + 1; k < GEAR_TIERS.length; k++) if (tierOpen(GEAR_TIERS[k].need)) open.push(k);
    const aff = open.filter(k => bal >= costOf(k));
    let t = aff.length ? aff[aff.length - 1] : open.length ? open[0] : cur + 1; const locked = !open.length; if (t >= GEAR_TIERS.length) continue;
    const d = GEAR_TIERS[t], refund = cur >= 0 ? Math.round(GEAR_TIERS[cur].price * GEAR_REFUND) : 0, cost = d.price - refund, can = !locked && bal >= cost;
    h += row(`⚔ ${esc(gearName(s.id, t))} <span class="small" style="color:${d.color}">${esc(d.name)}</span>`, `${esc(s.name)} · ${esc((sysStats().find(y => y.ab === s.ab) || {}).name || s.ab)} +${d.b} ≈ +${fmt1(gearKwGain(s.id, t))} Kampfwert · ${goldTxt(cost)}${locked ? ` · 🔒 ${esc(d.needTxt)}` : days(cost)}`, cost, "gearbuy", `${s.id}:${t}`, "Kaufen", can, locked ? null : bal / cost);
  }
  for (const d of POTIONS) { const can = run && !pt && !(d.ko && ho) && bal >= d.price, why = !run ? " · nur während eines Turniers" : pt ? " · heute schon ein Trank" : d.ko && ho ? " · wartet schon auf den K.-o.-Kampf" : days(d.price);
    h += row(`🧪 ${esc(d.name)}`, `${esc(d.eff)} · ${goldTxt(d.price)}${why}`, d.price, "potionbuy", d.id, "Trinken", can, null); }
  const ctx = boostCtx();
  for (const b of BOOSTS) { const L = boostL(b.id), nx = L < b.tiers.length ? b.tiers[L] : null; if (!nx) continue; const open = tierOpen(b.need), can = open && bal >= nx[1];
    h += row(`✚ ${esc(b.name)} <span class="small muted">Stufe ${L + 1} · dauerhaft</span>`, `${L ? "insgesamt " : ""}${esc(b.eff(nx[0]))} ${esc(b.w)} · enger Kampf 50 % → ${evenOdds(boostKw(b, L + 1, ctx))} % Siegchance · ${goldTxt(nx[1])}${open ? days(nx[1]) : ` · 🔒 ${esc(b.needTxt)}`}`, nx[1], "boostbuy", b.id, "Lernen", can, open ? bal / nx[1] : null); }
  return `<div class="eyebrow" style="margin:14px 0 6px">Für das Turnier · wirkt nur im Kampf</div><div class="list">${h}</div><button class="link small" style="margin-top:8px" data-act="loottab" data-id="waffen">Alle Stufen in der Waffenkammer ›</button>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "gearbuy") { const [slot, t] = id.split(":"), d = GEAR_TIERS[+t]; if (!armed(b, `${gearName(slot, +t)} kaufen?`)) return;
    const e = buyGear(slot, +t); if (!e) { toast("Nicht genug Gold oder noch gesperrt."); return; } render(); toast(`⚔ ${esc(e.name)} angelegt · ${goldTxt(e.g)}`, e.id); }
  else if (a === "boostbuy") { const bd = boostDef(id); if (!armed(b, `${bd.name} lernen?`)) return;
    const e = buyBoost(id); if (!e) { toast("Nicht genug Gold oder noch gesperrt."); return; } render(); toast(`✚ ${esc(e.name)} · ${goldTxt(e.g)}`, e.id); }
  else if (a === "potionbuy") { const d = POTIONS.find(x => x.id === id); if (!armed(b, `${d.name} trinken?`)) return;
    const e = buyPotion(id); if (!e) { toast("Heute schon ein Trank, kein Turnier oder nicht genug Gold."); return; } render(); toast(`🧪 ${esc(d.name)}: ${esc(d.eff)} · ${goldTxt(e.g)}`, e.id); }
});
