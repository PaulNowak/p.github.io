/* ========== Waffenkammer (2.48, Pauls Wunsch; Konzept grind-konzept-turnier-belohnungen.md) ==========
   Gold-Shop für Ausrüstung, Tränke und dauerhafte Stärkung. Grundsatz: wirkt nur im Kampf (Turnier und Rivalen-Duelle),
   nie auf Level oder XP; die Rangliste zählt seit 3.184 nach Duelllevel, also mit Ausrüstung. Tränke nur im Turnier, höchstens einer pro Tag.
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
  { id: "ring", ab: "PER", name: "Ring", names: ["Eisenring", "Jadering", "Ring der Sinne", "Ring des Jägers", "Ring des Sehers"] }
];
const GEAR_TIERS = [
  { name: "Gewöhnlich", b: 1, price: 1500, color: "#C8874A" },
  { name: "Selten", b: 2, price: 4500, color: "#4DA8FF" },
  { name: "Episch", b: 4, price: 9000, color: "#A98BFF", need: 64, needTxt: "einmal Silber-K.-o." },
  { name: "Legendär", b: 6, price: 20000, color: "#F2A93B", need: 32, needTxt: "einmal Gold-K.-o." },
  { name: "Mythisch", b: 9, price: 45000, color: "#FF4F7B", need: 4, needTxt: "einmal Halbfinale" }
];
const GEAR_REFUND = 0.5;
const GEAR_HP_PER = 5 / 3, GEAR_INI_PER = 3, GEAR_DMG_PER = 7 / 9;   // 3.42: Waffe je Stufenpunkt +7/9 Schaden je Treffer (Mythisch +7)   // 3.40: Rüstung je Stufenpunkt +1⅔ Lebenspunkte (Mythisch 9 → +15). Abgestimmt per Simulation gegen gleich starke Gegner:
/* Pauls Profil (VIT 35): alt +9 VIT → +11 Siegchance, neu +15 LP → +14; hohe VIT (85): alt +19 (VIT war sein bestes Attribut), neu +11.
   Stiefel bleiben Attributpunkte: reines Tempo beim ersten Schlag brachte selbst mit +36 nur +3 Siegchance (alt +9 AGI: +8).
   3.42 (Pauls Wunsch): Waffe als Gegenstück – fester Schaden auf jeden eigenen Treffer (ein Treffer ≈ 11). Mythisch +7, Siegchance:
   Paul (STR 58) alt +14 → neu +13, STR 85: +17 → +11, STR 30: +7 → +13, ausgeglichen +17 → +12. */
/* Wirkung eines Teils auf den Kampfwert (mit allem, was schon angelegt ist) */
function gearKwGain(slot, t) {
  if (gearFx(slot)) return 0;   // Rüstung/Waffe wirken direkt im Kampf (3.41/3.42)
  const st = sysStats(), base = DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return x ? x.L : 1; }), s = gearSlot(slot), i = DUEL_ORDER.indexOf(s.ab);
  const cur = DUEL_ORDER.map((ab, j) => combatL(ab, base[j])), nx = cur.slice(), d = GEAR_TIERS[t].b - (gearTier(slot) >= 0 ? GEAR_TIERS[gearTier(slot)].b : 0);
  nx[i] = clamp(cur[i] + d, 1, 200); return duelF(nx) - duelF(cur);
}
const POTIONS = [
  { id: "elixier", kurz: "+2 Kampfwert heute", name: "Kampfelixier", eff: "+2 Kampfwert heute – in allen Turnierkämpfen, im Wochenduell und im Raid-Angriff", price: 600, T: 2 },
  { id: "fokus", kurz: "Form heute +12 % Richtung 100 %", name: "Konzentrationstrank", eff: "Form holt heute in allen Turnierkämpfen, im Wochenduell und im Raid-Angriff 12 % des Abstands zu 100 % auf (z. B. 70 % → 73,6 %)", price: 800, gap: 0.12 },
  { id: "held", kurz: "+3 Kampfwert im nächsten K.-o.-Kampf / Wochenduell", name: "Heldentrank", eff: "+3 Kampfwert im nächsten K.-o.-Kampf oder Wochenduell (was zuerst kommt)", price: 1000, T: 3, ko: true },   // 3.141: 2.500 → 1.000 (vorher teurer als 4 Kampfelixiere, obwohl nur ein Kampf)
  /* 3.141 (Pauls Wunsch): Trank für die Fähigkeiten – aktive Fähigkeiten heute voll geladen und mit 1,5-facher Wirkung (Obergrenzen bleiben).
     Simulation mit Pauls Profil: Berserker 3 + Vorbereitet 3 (Platz 2 50 %) +13,5 → zusätzlich ≈ +4–5 Siegchance, mit höheren Rängen mehr. */
  /* 3.142 (Pauls Nachfrage „nicht zu stark?“): „voll geladen ×1,5“ brachte im engen Kampf +7 bis +28, gegen Stärkere bis +42 und umging die Ladung
     aus dem echten Leben. Jetzt Ladung ×2, höchstens 125 %: +3 bis +7 mit Pauls Rängen, später bis ≈ +15 – wer lädt, hat mehr davon. */
  { id: "meister", kurz: "Fähigkeiten heute doppelt geladen", name: "Trank der Meisterschaft", eff: "Die Ladung deiner aktiven Fähigkeiten zählt heute doppelt (höchstens 125 %) – im Turnier, im Wochenduell und im Raid-Angriff", price: 500, sk: 2, skMax: 1.25 }
];
/* 3.141: Wirkung eines Tranks in einem engen Kampf (gleich starker Gegner), gleiche Rechnung wie im Turnier */
function potionOddsTxt(d) {
  try {
    if (d.sk) { const o = typeof skPotionOdds === "function" ? skPotionOdds() : null; if (!o) return "wirkt erst mit aktiven Fähigkeiten";
      return `enger Kampf: heute ${Math.round(o.p1 * 100)} % → mit Trank ${Math.round(o.p2 * 100)} % Siegchance`; }
    if (d.gap) { const c = boostCtx(), kw = Math.max(0, 100 - c.KW) * (tourG(tourWb(c.W, d.gap + boostV("routine") / 100)) - tourG(tourWb(c.W, boostV("routine") / 100)));
      return `≈ +${fmt1(kw)} Kampfwert bei deiner Form ${fmt(c.W * 100)} % · enger Kampf 50 % → ${evenOdds(kw)} %`; }
    if (d.T) return `enger Kampf 50 % → ${evenOdds(d.T)} % Siegchance`;
  } catch (e) {}
  return "";
}
const potionSkToday = (t = Date.now()) => { const P = (S && S.potions) || [], day = dayStart(t), p = P.find(x => x.day === day && x.id === "meister"); return p ? POTIONS.find(x => x.id === "meister") : null; };
/* Dauerhafte Fähigkeiten (Kampferfahrung, Turnierroutine, Nervenstärke) sind seit 2.53 Talente im Ast „Kampf“ (03j_idle.js, S.perks).
   Bis 2.52 lagen sie hier als BOOSTS mit S.boosts; Umzug in der Migration rulesV 45. */
const FIGHT_PERKS = ["erfahrung", "routine", "nerven", "luecke"];
const potionPrice = d => Math.round(d.price * (1 - perkV("alchemie") / 100));   // Alchemist (2.53)
const gearRefundRate = () => Math.max(GEAR_REFUND, perkV("schmied") / 100);   // Schmied (2.53)
const gearRefund = cur => cur >= 0 ? Math.round(GEAR_TIERS[cur].price * gearRefundRate()) : 0;
/* Wirkung in Kampfwert und als Siegchance in einem engen Kampf (2.51). DUEL_EVEN_SD aus der Kampf-Simulation:
   +1 Kampfwert macht aus 50 : 50 etwa 59 : 41 (je nach Gegnertyp +8 bis +10 Punkte), +2 etwa 67 : 33, +3 etwa 74 : 26. */
const DUEL_EVEN_SD = 4.4;
/* 3.141: wie die Siegchance im Turnier und Liga-Duell seit 3.140 – ⅔ Rundenkampf (Duell 2.0: +1 Kampfwert ≈ +7,6, Streuung ≈ 5,8)
   + ⅓ Rivalen-Formel (Streuung 7,5). Vorher nur der alte Rundenkampf (4,4) – das überzeichnete z. B. +0,5 Kampfwert als 50 → 55 %. */
const evenOdds = d => clamp(Math.round(100 * ((1 - TOUR.mix) * tourPhi(d / 5.8) + TOUR.mix * tourPhi(d / TOUR.npcSd))), 1, 99);   // Siegchance in % in einem Kampf, der sonst 50 : 50 stünde
function boostCtx() {
  let W = 0.6; try { if (S && S.tour) W = tourWAt(Date.now()).W; } catch (e) { }
  const st = sysStats(), base = DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return combatBase(ab, x ? x.L : 1); }), KW = duelF(DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return combatL(ab, x ? x.L : 1); }));
  return { W, KW, base };
}
/* Gesamtwirkung von Stufe L (1-basiert, 0 = nicht gelernt) in Kampfwert; Turnierroutine bei der aktuellen Form */
function boostKw(b, L, ctx) {
  const v = L ? b.tiers[L - 1][0] : 0;
  if (b.id === "luecke") { const v0 = ctx.base.map(x => clamp(x, 1, 200)), i = v0.indexOf(Math.min(...v0)), v1 = v0.slice(); v1[i] += v; return duelF(v1) - duelF(v0); }   // Wirkung auf den Kampfwert (2.92)
  return b.id === "routine" ? Math.max(0, 100 - ctx.KW) * (tourG(tourWb(ctx.W, v / 100)) - tourG(ctx.W)) : v;
}
const gearSlot = id => GEAR_SLOTS.find(s => s.id === id);
const gearTier = slot => { const t = S && S.gear ? S.gear[slot] : null; return t == null ? -1 : t; };
const gearOfAb = ab => GEAR_SLOTS.find(s => s.ab === ab);
/* Veredeln (2.92, Pauls Wunsch, Late Game): Mythische Teile ohne Ende aufwerten, je Stufe +1 aufs Attribut, Preis ×1,5 je Stufe */
const GEAR_MAX = 4, PLUS = { base: 25000, f: 1.5 };
const gearPlus = slot => (S && S.gearPlus && S.gearPlus[slot]) || 0;
const plusCost = n => Math.round(PLUS.base * Math.pow(PLUS.f, n - 1) / 1000) * 1000;
/* 3.40 (Pauls Wunsch): Rüstung und Stiefel wirken direkt im Kampf statt über Attributpunkte – feste Lebenspunkte bzw. Tempo beim ersten Schlag.
   Ein fester Schutz hilft bei wenig Konstitution relativ mehr (Lebenspunkte = 30 + 0,2 × VIT). Waffe, Amulett und Ring bleiben Attributpunkte. */
const GEAR_FX = { ruestung: { k: "hpA", per: GEAR_HP_PER, u: "Lebenspunkte", us: "LP", h: "feste Lebenspunkte" }, waffe: { k: "dmgA", per: GEAR_DMG_PER, u: "Schaden je Treffer", us: "Schaden", h: "fester Schaden" } };
const gearFx = slot => !!GEAR_FX[slot];
const gearBonus = ab => { const s = gearOfAb(ab), t = s ? gearTier(s.id) : -1; if (!s || gearFx(s.id)) return 0; return t >= 0 ? GEAR_TIERS[t].b + (t === GEAR_MAX ? gearPlus(s.id) : 0) : 0; };
/* Kampfwirkung von Rüstung/Stiefel; over = {slot, b} ersetzt einen Platz (für die Vorschau) */
function gearSk(over) {
  if (!S) return null; const out = {}; let any = false;
  for (const slot in GEAR_FX) { const b = over && over.slot === slot ? over.b : gearBCur(slot); if (b > 0) { out[GEAR_FX[slot].k] = b * GEAR_FX[slot].per; any = true; } }
  const rs = typeof relicSk === "function" ? relicSk() : null; if (rs) for (const k in rs) { out[k] = k === "lastHp" ? Math.max(out[k] || 0, rs[k]) : (out[k] || 0) + rs[k]; any = true; }   // 3.183: Relikte wirken wie Ausrüstung
  return any ? out : null;
}
/* 3.48: In Duell 2.0 wirken Rüstung und Waffe mit eigenen Faktoren (DUEL2_P.gh/gd), damit Mythisch etwa so viel bringt wie im klassischen Kampf */
const gearFxMul = slot => duelVer() === 2 ? (slot === "ruestung" ? DUEL2_P.gh : DUEL2_P.gd) : 1;
const gearFxTxt = (slot, b, short) => { const f = GEAR_FX[slot]; return `+${fmtAmt(Math.round(b * f.per * gearFxMul(slot) * 10) / 10)} ${short ? f.us : f.u}`; };
/* 3.40: echte Wirkung als Siegchance gegen gleich starke Gegner (24 Profile × 300 Kämpfe, gleicher Zufall), in Prozentpunkten.
   Zwischengespeichert je Kampf-Profil und Ausrüstung. */
let gearOddsMem = { k: "" };
/* 24 gleich starke Gegner mit zufälligem Profil, immer dieselben (auch für die Simulation, 3.176) */
const gearOpps = K => { const o = []; for (let s = 1; s <= 24; s++) { const r = duelRng(s * 7919); o.push(duelFit([0, 0, 0, 0, 0].map(() => 1 + r() * 9), K)); } return o; };
const gearCh = (v, sk, opps) => { let w = 0; opps.forEach((o, i) => { w += duelChance(v, o, 1000 + i, 300, sk || undefined); }); return w / opps.length * 100; };
function gearOdds() {
  const st = sysStats(), base = DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return x ? x.L : 1; }), cur = DUEL_ORDER.map((ab, j) => clamp(combatL(ab, base[j]), 1, 200));
  const k = JSON.stringify([duelVer(), cur.map(x => Math.round(x * 10)), (S && S.gear) || {}, (S && S.gearPlus) || {}]); if (gearOddsMem.k === k && gearOddsMem.S === S) return gearOddsMem.v;
  const K = duelF(cur), opps = gearOpps(K);
  const gs0 = gearSk(), ch = (v, sk) => gearCh(v, sk, opps);
  const p0 = ch(cur, gs0), v = {};
  /* 3.141: Attribut-Teile wie im Turnier – ⅔ Rundenkampf + ⅓ Rivalen-Formel über den Kampfwert; Rüstung/Waffe wirken voll im Rundenkampf */
  const eff = (slot, bNew) => { if (gearFx(slot)) return ch(cur, gearSk({ slot, b: bNew })) - p0; const i = DUEL_ORDER.indexOf(gearSlot(slot).ab), nx = cur.slice(); nx[i] = clamp(cur[i] + bNew - gearBCur(slot), 1, 200); const dK = duelF(nx) - K; return (1 - TOUR.mix) * (ch(nx, gs0) - p0) + TOUR.mix * (tourPhi(dK / TOUR.npcSd) - 0.5) * 100; };
  for (const s of GEAR_SLOTS) { const c = gearTier(s.id), o = {}; for (let t = c + 1; t < GEAR_TIERS.length; t++) o[t] = eff(s.id, GEAR_TIERS[t].b); if (c === GEAR_MAX) o.plus = eff(s.id, gearBCur(s.id) + 1); if (c >= 0) o.cur = -eff(s.id, 0); v[s.id] = o; }   // o.cur: was das jetzige Teil bringt (3.43)
  gearOddsMem = { k, S, v }; return v;
}
const gearEffTxt = (slot, key, bNew, dB) => { const o = (gearOdds()[slot] || {})[key] || 0, s = gearSlot(slot);
  return `${gearFx(slot) ? gearFxTxt(slot, dB) : `${esc(s.ab)} +${dB} ≈ +${fmt1(key === "plus" ? plusKwGain(slot) : gearKwGain(slot, key))} Kampfwert`} · ${oddsTxt(o)}`; };
const oddsTxt = x => `Sieg ${x >= 0 ? "+" : "−"}${fmtAmt(Math.abs(Math.round(x * 10) / 10))} %`;
const gearNameCur = slot => { const t = gearTier(slot), p = gearPlus(slot); return t < 0 ? "" : gearName(slot, t) + (t === GEAR_MAX && p ? ` ✦${p}` : ""); };
const gearBCur = slot => { const t = gearTier(slot); return t < 0 ? 0 : GEAR_TIERS[t].b + (t === GEAR_MAX ? gearPlus(slot) : 0); };
function plusKwGain(slot) {
  if (gearFx(slot)) return 0;
  const st = sysStats(), s = gearSlot(slot), i = DUEL_ORDER.indexOf(s.ab), cur = DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return combatL(ab, x ? x.L : 1); }), nx = cur.slice();
  nx[i] = cur[i] + 1; return duelF(nx) - duelF(cur);
}
function buyPlus(slot) {
  const s = gearSlot(slot); if (!s || gearTier(slot) !== GEAR_MAX) return null;
  const lv = gearPlus(slot) + 1, cost = plusCost(lv); if (goldBalance() < cost) return null;
  S.gearPlus = S.gearPlus || {}; S.gearPlus[slot] = lv;
  return gearLog({ id: uid(), t: Date.now(), k: "gear", kind: "plus", slot, lv, name: `${gearName(slot, GEAR_MAX)} veredelt auf ✦${lv} (${s.name}, ${s.ab} +1)`, g: -cost, his: true });
}
const gearName = (slot, t) => gearSlot(slot).names[t];
const boostV = id => perkV(id);
const tourBestPlace = () => (S && S.tourBest) || 999;
const tierOpen = need => !need || tourBestPlace() <= need;
/* Kampf-Attribut mit Ausrüstung und Kampferfahrung (für Rivalen-Duell und Turnier) */
const combatBase = (ab, L) => L + gearBonus(ab) + boostV("erfahrung");
/* Lückenschluss (2.92): schwächstes Kampf-Attribut (vor dem Talent), zwischengespeichert je Datenstand */
let lueckeMem = { k: null };
function lueckeAb() {
  const k = ver + "|" + JSON.stringify((S && S.gear) || {}) + JSON.stringify((S && S.gearPlus) || {}) + perkL("erfahrung"); if (lueckeMem.k === k && lueckeMem.S === S) return lueckeMem.v;
  let v = null; try { const st = sysStats(); let lo = Infinity; for (const ab of DUEL_ORDER) { const x = st.find(y => y.ab === ab); if (!x) continue; const c = combatBase(ab, x.L); if (c < lo) { lo = c; v = ab; } } } catch (e) { }
  lueckeMem = { k, S, v }; return v;
}
const combatL = (ab, L) => clamp(combatBase(ab, L) + (perkV("luecke") && ab === lueckeAb() ? perkV("luecke") : 0), 1, 200);   // 2.91 (Pauls Wunsch): Ausrüstung und Kampferfahrung dürfen über 100 heben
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
  const ueb = typeof uebAt === "function" ? uebAt(t).v : 0; dT += ueb;   // 3.236: ★ Überwindung (Bonus-Attribut geübt), 1 Kampfwert = 1 Duelllevel
  return { gap, dT, held, ueb };
}
const potionToday = () => ((S && S.potions) || []).find(p => p.day === dayStart(Date.now()));
const potionHeldOpen = () => ((S && S.potions) || []).find(p => p.id === "held" && !p.used);
function tourRunning(now = Date.now()) { const T = S && S.tour; return !!T && now >= T.start && now < tourAt(T, TOUR.days, 1); }
/* 3.205: Tränke gibt es, solange ein Turnier läuft, in einer Raid-Woche oder für ein angenommenes Wochenduell */
function potionRun(now = Date.now()) {
  if (tourRunning(now)) return true;
  const w = S && S.wd && S.wd.cur; if (w && w.pick && !w.res && typeof wdFight === "function" && now < wdFight(w.ws)) return true;
  const r = S && S.raid && S.raid.cur; return !!(r && !r.res && now < dayAdd(r.ws, 7));
}

/* ---------- Kaufen ---------- */
function gearLog(e) { const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); touch(); saveState(); saveLog(mk); return e; }
function buyGear(slot, t) {
  const s = gearSlot(slot), d = GEAR_TIERS[t], cur = gearTier(slot); if (!s || !d || t <= cur || !tierOpen(d.need)) return null;
  const refund = gearRefund(cur), cost = d.price - refund; if (goldBalance() < cost) return null;
  S.gear = S.gear || {}; S.gear[slot] = t;
  return gearLog({ id: uid(), t: Date.now(), k: "gear", kind: "item", slot, tier: t, prev: cur, name: `${gearName(slot, t)} (${s.name}, ${d.name})`, g: -cost, his: true });
}
function buyPotion(id) {
  const d = POTIONS.find(x => x.id === id); if (!d || potionToday() || !potionRun() || (d.ko && potionHeldOpen())) return null;
  const price = potionPrice(d); if (goldBalance() < price) return null;
  const now = Date.now(); S.potions = (S.potions || []).filter(p => p.t > now - 90 * DAY || (p.id === "held" && !p.used)).concat([{ id, t: now, day: dayStart(now) }]);
  return gearLog({ id: uid(), t: now, k: "gear", kind: "potion", potion: id, name: d.name, g: -price, his: true });
}
/* Rückgängig (aus undoEntry) */
function undoGear(e) {
  if (e.k !== "gear") return;
  if (e.kind === "item" && S.gear && S.gear[e.slot] === e.tier) { if (e.prev >= 0) S.gear[e.slot] = e.prev; else delete S.gear[e.slot]; }
  else if (e.kind === "boost" && S.perks && S.perks[e.boost] === e.lv) S.perks[e.boost] = e.lv - 1;   // Kauf aus 2.48–2.52, seit 2.53 Talent
  else if (e.kind === "plus" && S.gearPlus && S.gearPlus[e.slot] === e.lv) { if (e.lv > 1) S.gearPlus[e.slot] = e.lv - 1; else delete S.gearPlus[e.slot]; }   // Veredeln (2.92)
  else if (e.kind === "hall" && S.hallLv === e.lv) S.hallLv = e.lv - 1;   // Ruhmeshalle (2.92)
  else if (e.kind === "potion" && S.potions) { const i = S.potions.findIndex(p => p.id === e.potion && Math.abs(p.t - e.t) < 2000 && !p.used); if (i >= 0) S.potions.splice(i, 1); }
}

/* ---------- Anzeige ---------- */
function gearLineHtml(rootId) {   // Attribut-Karte auf der Startseite
  const n = S.nodes[rootId]; if (!n) return "";
  const st = STAT_MAP.find(x => x[0].test(n.name || "")), ab = st && st[1], s = ab && gearOfAb(ab), t = s ? gearTier(s.id) : -1, ex = boostV("erfahrung");
  if (t < 0) return "";   // nur bei angelegter Ausrüstung
  return `<div class="small muted gearline">⚔ <b style="color:${GEAR_TIERS[t].color}">${esc(gearNameCur(s.id))}</b> ${gearFx(s.id) ? gearFxTxt(s.id, gearBCur(s.id)) : "+" + gearBCur(s.id)}${ex ? ` · Kampferfahrung +${fmtAmt(ex)}` : ""} → im Kampf <b class="num">${fmt1(combatL(ab, model().info[rootId].level))}</b></div>`;
}
function viewArmory() {
  const bal = goldBalance(), D = Math.max(10, rewardStats().avgDay || 0), now = Date.now();
  const days = c => { const d = Math.max(0, c - bal) / D; return d < 1 ? "jetzt" : d < 60 ? `≈ ${Math.ceil(d)} Tage Gold` : `≈ ${fmt1(d / 30.4)} Monate Gold`; };
  const st = sysStats(), base = DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return x ? x.L : 1; }), kw0 = duelF(base.map(x => clamp(x, 1, 100))), kw1 = duelF(DUEL_ORDER.map((ab, i) => combatL(ab, base[i])));
  let h = `<div class="sheetcard goldcard"><div class="goldhead"><div><div class="eyebrow">Dein Gold</div><div class="goldbig num">${coin}${fmt(bal)}</div></div>
    <div class="small muted num" style="text-align:right">Ø ${fmt(D)} pro Tag<br>Kampfwert ${fmt1(kw0)} → <b style="color:var(--ink)">${fmt1(kw1)}</b></div></div>
    <div class="erk small muted">Wirkt nur im Kampf (Turnier und Rivalen-Duelle), nie auf Level oder XP. Höhere Seltenheiten gibt es erst nach Turnier-Erfolgen${tourBestPlace() < 999 ? ` (deine Bestplatzierung: Platz ${tourBestPlace()})` : ""}.</div></div>`;
  /* Ausrüstung */
  /* 3.43 (Pauls Wunsch): vergleichbar machen – was jedes Teil jetzt bringt, und welcher Kauf am meisten Siegchance je Gold bringt */
  const allOd = gearOdds(); let best = null;
  for (const s of GEAR_SLOTS) { const c = gearTier(s.id), o = allOd[s.id] || {};
    for (let t = c + 1; t < GEAR_TIERS.length; t++) { if (!tierOpen(GEAR_TIERS[t].need)) continue; const cost = GEAR_TIERS[t].price - gearRefund(c), g = o[t] || 0; if (g > 0 && (!best || g / cost > best.r)) best = { r: g / cost, g, cost, txt: `${s.name} ${GEAR_TIERS[t].name}` }; }
    if (c === GEAR_MAX && o.plus > 0) { const cost = plusCost(gearPlus(s.id) + 1); if (!best || o.plus / cost > best.r) best = { r: o.plus / cost, g: o.plus, cost, txt: `${s.name} veredeln` }; } }
  h += `<section><div class="sechead"><h3>Ausrüstung</h3><span class="erk small muted">je Platz ein Teil · altes Teil bringt ${fmt(gearRefundRate() * 100)} % zurück</span></div>
    <div class="erk small muted" style="margin:-2px 0 8px">„Sieg“ = Siegchance gegen gleich starke Gegner · rechts oben und ✓: was dein Teil jetzt bringt · übrige Karten: was ein Wechsel dazu bringt.${best ? ` Am meisten je Gold: <b style="color:var(--ink)">${esc(best.txt)}</b> (${oddsTxt(best.g)} für ${fmt(best.cost)}).` : ""}</div><div class="list">`;
  for (const s of GEAR_SLOTS) {
    const cur = gearTier(s.id), row = st.find(y => y.ab === s.ab);
    const od = gearOdds()[s.id] || {}, fx = gearFx(s.id);
    /* 3.139 (Pauls Wunsch): feste Reihenfolge – alle Seltenheiten im Raster, das ausgerüstete Teil ist dort markiert statt rechts oben */
    const ownTile = t => { const d = GEAR_TIERS[t]; return `<div class="gearbuy gearown" style="--gc:${d.color}" aria-label="Ausgerüstet: ${esc(gearNameCur(s.id))}"><b>${esc(d.name)}${fx ? "" : ` +${gearBCur(s.id)}`}</b>${fx ? `<span class="small num">${gearFxTxt(s.id, gearBCur(s.id), true)}</span>` : ""}<span class="small num" style="color:var(--ok)">${oddsTxt(od.cur || 0)}</span><span class="small" style="color:${d.color};font-weight:600">✓ ausgerüstet</span></div>`; };
    const pastTile = t => { const d = GEAR_TIERS[t]; return `<div class="gearbuy gearpast" style="--gc:${d.color}" aria-hidden="true"><b>${esc(d.name)}${fx ? "" : ` +${d.b}`}</b><span class="small muted">übertroffen</span></div>`; };
    const btns = GEAR_TIERS.map((d, t) => { if (t === cur) return ownTile(t); if (t < cur) return pastTile(t); const open = tierOpen(d.need), refund = gearRefund(cur), cost = d.price - refund, can = open && bal >= cost, kg = gearKwGain(s.id, t);
      return `<button class="gearbuy" style="--gc:${d.color}" data-act="gearbuy" data-id="${s.id}:${t}" ${can ? "" : "disabled"} aria-label="${esc(gearName(s.id, t))} kaufen für ${fmt(cost)} Gold, ${fx ? gearFxTxt(s.id, d.b) : `Kampfwert plus ${fmt1(kg)}`}, ${oddsTxt(od[t] || 0)}"><b>${esc(d.name)}${fx ? "" : ` +${d.b}`}</b><span class="small num">${fx ? gearFxTxt(s.id, d.b, true) : `≈ +${fmt1(kg)} Kampfwert`}</span><span class="small num" style="color:var(--ok)">${oddsTxt(od[t] || 0)}</span><span class="num">${fmt(cost)}</span><span class="small">${open ? (can ? "kaufen" : days(cost)) : "🔒 " + esc(d.needTxt)}</span></button>`; }).join("");
    h += `<div class="sheetcard gearcard" style="gap:8px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><b>${esc(s.name)} <span class="small muted">${gearFx(s.id) ? GEAR_FX[s.id].h : `${esc(s.ab)} · ${esc(duelRole(s.ab))}`}</span></b>
      <span class="small muted" style="text-align:right;min-width:0">${cur >= 0 ? `${esc(gearNameCur(s.id))} · <span class="num" style="color:var(--ok)">${oddsTxt(od.cur || 0)}</span>` : "leer"}</span></div>
      <div class="gearrow">${btns}</div>${cur === GEAR_MAX ? plusRowHtml(s, bal, days) : ""}</div>`;
  }
  h += `</div></section>`;
  h += relicHtml();   // 3.183
  /* Tränke */
  const run = potionRun(now), pt = potionToday(), ho = potionHeldOpen();
  h += `<section><div class="sechead"><h3>Tränke</h3><span class="erk small muted">Turnier, Wochenduell und Raid · höchstens einer pro Tag</span></div><div class="list">${POTIONS.map(d => { const pr = potionPrice(d), can = run && !pt && !(d.ko && ho) && bal >= pr;
      const why = !run ? "nur während eines Turniers, eines Raids oder für ein angenommenes Wochenduell" : pt ? `heute schon: ${esc(POTIONS.find(x => x.id === pt.id).name)}` : d.ko && ho ? "wartet schon auf den nächsten K.-o.-Kampf" : bal < pr ? days(pr) : "";
      return `<div class="task reward"><div class="main"><div class="title">${esc(d.name)}</div><div class="sub">${esc(d.eff)}${(x => x ? `<br><span class="muted">${x}</span><br>` : " · ")(potionOddsTxt(d))}${goldTxt(pr)}${pr < d.price ? ` <s class="muted num">${fmt(d.price)}</s>` : ""}${why ? ` · <span class="muted">${why}</span>` : ""}</div></div><button class="btn${can ? " gold" : ""}" data-act="potionbuy" data-id="${d.id}" ${can ? "" : "disabled"}>Trinken</button></div>`; }).join("")}</div></section>`;
  /* Dauerhafte Fähigkeiten: seit 2.53 im Talentbaum */
  h += `<section><div class="sechead"><h3>Fähigkeiten</h3><span class="small muted">dauerhaft · bei den Vorteilen</span></div>
    <button class="sheetcard" style="text-align:left;width:100%;gap:4px" data-act="loottab" data-id="talente"><b>Kampferfahrung, Turnierroutine, Nervenstärke ›</b><span class="erk small muted">Bei den Vorteilen, Ast „Kampf“ – dort auch Siegprämie, Preisgeld, Alchemist und Schmied.</span></button></section>`;
  return h;
}
/* Veredeln-Zeile für Mythisch (2.92) */
function plusRowHtml(s, bal, days) {
  const lv = gearPlus(s.id) + 1, cost = plusCost(lv), can = bal >= cost;
  return `<div style="display:flex;align-items:center;gap:10px"><div class="small" style="flex:1;min-width:0"><b>Veredeln auf ✦${lv}</b> <span class="muted">· ${gearEffTxt(s.id, "plus", 0, 1)} · ${goldTxt(cost)}${can ? "" : ` · ${days(cost)}`}<span class="erk"><br>ohne Ende möglich, jede Stufe kostet das 1,5-Fache</span></span></div><button class="btn${can ? " gold" : ""}" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="plusbuy" data-id="${s.id}" ${can ? "" : "disabled"}>Veredeln</button></div>`;
}
/* Turnier-Gegenstände als Belohnungen im Schatz (2.50, Pauls Wunsch): je Platz die nächste Stufe, Tränke, nächste Stufe der Boosts.
   Gleiche Knöpfe wie in der Waffenkammer (zweimal tippen). */
function rewardItemsHtml(bal) {
  const D = Math.max(10, rewardStats().avgDay || 0), run = potionRun(), pt = potionToday(), ho = potionHeldOpen();
  const days = c => { const d = Math.max(0, c - bal) / D; return d < 1 ? "" : d < 60 ? ` · noch ≈ ${Math.ceil(d)} Tage Gold` : ` · noch ≈ ${fmt1(d / 30.4)} Monate Gold`; };
  const row = (title, sub, cost, act, id, label, can, frac) => `<div class="task reward"><div class="main"><div class="title">${title}</div><div class="sub">${sub}</div>${frac != null ? bar(clamp(frac, 0, 1), "thin xp") : ""}</div><button class="btn${can ? " gold" : ""}" data-act="${act}" data-id="${esc(id)}" ${can ? "" : "disabled"}>${label}</button></div>`;
  let h = "";
  for (const s of GEAR_SLOTS) {
    /* angezeigt wird die beste freigeschaltete Stufe, die man sich leisten kann, sonst die nächste – Stufen lassen sich überspringen */
    const cur = gearTier(s.id), costOf = k => GEAR_TIERS[k].price - gearRefund(cur);
    const open = []; for (let k = cur + 1; k < GEAR_TIERS.length; k++) if (tierOpen(GEAR_TIERS[k].need)) open.push(k);
    const aff = open.filter(k => bal >= costOf(k));
    let t = aff.length ? aff[aff.length - 1] : open.length ? open[0] : cur + 1; const locked = !open.length;
    if (t >= GEAR_TIERS.length) { const lv = gearPlus(s.id) + 1, c = plusCost(lv);   // Mythisch: Veredeln (2.92)
      h += row(`✦ ${esc(gearName(s.id, GEAR_MAX))} veredeln <span class="small" style="color:${GEAR_TIERS[GEAR_MAX].color}">✦${lv}</span>`, `${esc(s.name)} · ${gearEffTxt(s.id, "plus", 0, 1)} · ${goldTxt(c)}${days(c)}`, c, "plusbuy", s.id, "Veredeln", bal >= c, bal / c); continue; }
    const d = GEAR_TIERS[t], refund = gearRefund(cur), cost = d.price - refund, can = !locked && bal >= cost;
    h += row(`⚔ ${esc(gearName(s.id, t))} <span class="small" style="color:${d.color}">${esc(d.name)}</span>`, `${esc(s.name)} · ${gearEffTxt(s.id, t, 0, d.b)} · ${goldTxt(cost)}${locked ? ` · 🔒 ${esc(d.needTxt)}` : days(cost)}`, cost, "gearbuy", `${s.id}:${t}`, "Kaufen", can, locked ? null : bal / cost);
  }
  for (const d of POTIONS) { const pr = potionPrice(d), can = run && !pt && !(d.ko && ho) && bal >= pr, why = !run ? " · nur während Turnier, Raid oder Wochenduell" : pt ? " · heute schon ein Trank" : d.ko && ho ? " · wartet schon auf den K.-o.-Kampf" : days(pr), ot = potionOddsTxt(d);
    h += row(`🧪 ${esc(d.name)}`, `<span class="erk">${esc(d.eff)}</span><span class="nurkurz">${esc(d.kurz)}</span>${ot ? ` · ${ot}` : ""} · ${goldTxt(pr)}${why}`, pr, "potionbuy", d.id, "Trinken", can, null); }
  const ctx = boostCtx();
  for (const id of FIGHT_PERKS) { const b = perkDef(id), L = perkL(id), nx = L < b.tiers.length ? b.tiers[L] : null; if (!nx) continue; const open = perkOpen(b), can = open && bal >= nx[1];
    h += row(`✚ ${esc(b.name)} <span class="small muted">Vorteil · Stufe ${L + 1}</span>`, `${L ? "insgesamt " : ""}${esc(b.eff(nx[0]))} <span class="erk">${esc(b.w)}</span> · enger Kampf 50 % → ${evenOdds(boostKw(b, L + 1, ctx))} % Siegchance · ${goldTxt(nx[1])}${open ? days(nx[1]) : ` · 🔒 ${esc(b.needTxt)}`}`, nx[1], "perklearn", id, "Lernen", can, open ? bal / nx[1] : null); }
  return `<div class="eyebrow" style="margin:14px 0 6px">Für das Turnier · wirkt nur im Kampf</div><div class="list">${h}</div><button class="link small" style="margin-top:8px" data-act="loottab" data-id="waffen">Alle Stufen in der Waffenkammer ›</button>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "gearbuy") { const [slot, t] = id.split(":"), d = GEAR_TIERS[+t]; if (!armed(b, `${gearName(slot, +t)} kaufen?`)) return;
    const e = buyGear(slot, +t); if (!e) { toast("Nicht genug Gold oder noch gesperrt."); return; } render(); toast(`⚔ ${esc(e.name)} angelegt · ${goldTxt(e.g)}`, e.id); }
  else if (a === "plusbuy") { if (!armed(b, "Veredeln?")) return; const e = buyPlus(id); if (!e) { toast("Nicht genug Gold."); return; } render(); toast(`✦ ${esc(e.name)} · ${goldTxt(e.g)}`, e.id); }
  else if (a === "potionbuy") { const d = POTIONS.find(x => x.id === id); if (!armed(b, `${d.name} trinken?`)) return;
    const e = buyPotion(id); if (!e) { toast("Heute schon ein Trank, kein Turnier oder nicht genug Gold."); return; } render(); toast(`🧪 ${esc(d.name)}: ${esc(d.eff)} · ${goldTxt(e.g)}`, e.id); }
});
