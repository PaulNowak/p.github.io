/* ========== Simulation (3.151, Pauls Wunsch 25.12.2026) ==========
   „Alle Eingaben manuell treffen, Fähigkeitspunkte komplett neu verteilen, ein Datum angeben – und gegen Rivalen einzeln sehen, wie ich abschneide.
   Form, Ordnung etc. angeben, Standard ist immer der aktuelle Wert, Simulationen mit Titel speichern.“
   - Alle Eingaben liegen in einer flachen Liste (simLive): „m:<Messwert>“ Wert bzw. Level, „w“ Form, „z“ Ordnung, „fast“/„heat“ Gesundheits-Boni, „ba:…“ ★ Bonus-Attribut (3.152),
     „rk:<Fähigkeit>“ Rang, „sl:<Platz>“ Ausbaustufe, „ac:<Platz>“ Fähigkeit, „ch:<Attribut>“ Ladung, „gear:“/„plus:“ Ausrüstung, „perk:“ Kampfvorteile.
   - Der Entwurf speichert nur Änderungen (ov); alles andere folgt dem aktuellen Stand. Eine gespeicherte Simulation friert zusätzlich den Stand
     beim Speichern ein (fix), damit sie später dasselbe zeigt; „Auf heute aktualisieren“ löst das wieder.
   - Gerechnet wird mit denselben Funktionen wie im echten Liga-Duell (duelOdds, skMix, rivalFitVec …). Ohne Änderung kommt genau die heutige Siegchance heraus.
   - Datum: Rivalen mit ihrem Level an diesem Tag (feste Pfade; Erzrivalen über archStep, wenn du gleichmäßig auf dein simuliertes Level wächst),
     Grenzen von Einkommen/Vermögen/Lebensstandard (+3 % pro Jahr), laufende Gewichtsumstellung und Säulen-Regel des Jahres.
   Nichts davon ändert Spielstand, Gold, XP oder Punkte. */
const KEY_SIM = "grind.sim.v1", SIM_MAX = 40;
let SIM = null;
const simNew = () => ({ id: null, title: "", date: null, ov: {}, fix: null, fixT: null, dirty: false });
function simD() {
  if (SIM && SIM.own === S.createdAt) return SIM;
  let d = null; try { d = JSON.parse(store.get(KEY_SIM) || "null"); } catch (e) {}
  SIM = Object.assign(simNew(), d && d.own === S.createdAt ? d : {}); SIM.own = S.createdAt; simOldFix(SIM); return SIM;
}
const simOldFix = D => { if (D.fix && D.fix["ba:to"] === undefined) D.fix["ba:to"] = ""; if (D.fix && D.fix["ba:u"] === undefined) D.fix["ba:u"] = -1; };   // 3.168: vorher gespeicherte Simulationen rechnen weiter mit dem stärksten Attribut
function simKeep() { store.set(KEY_SIM, JSON.stringify(SIM)); }
const simTime = date => !date || date === toDateInput(Date.now()) ? Date.now() : new Date(date + "T12:00").getTime();
const simToday = t => toDateInput(t) === toDateInput(Date.now());
const simDateTxt = t => simToday(t) ? "heute" : fmtDate(t);

/* ---------- Messwerte und Attribute ---------- */
/* Gewicht eines Knotens an Tag t (laufende Umstellung bei Freiheit, WEIGHT_RAMPS) */
function simW(c, t) { const r = WEIGHT_RAMPS.find(x => x.parent === c.parent && x.to[c.id] != null); return r && !simToday(t) ? r.from[c.id] + (r.to[c.id] - r.from[c.id]) * rampStep(r, t) / r.days : effW(c); }
function simMeasures(ab, t) {
  const m = model(), st = sysStats().find(s => s.ab === ab), out = [], norm = S.settings.normalize !== false; if (!st) return out;
  const walk = (id, sh, d) => { const ks = (m.kids[id] || []).filter(c => m.info[c.id] && !m.info[c.id].skip), tw = norm ? ks.reduce((a, c) => a + simW(c, t), 0) : 100;
    for (const c of ks) { const s = tw ? sh * simW(c, t) / tw : 0; if (!(s > 0)) continue; if ((ab === "VIT" && d === 0) || !(m.kids[c.id] || []).length) out.push({ id: c.id, n: c, sh: s }); else walk(c.id, s, d + 1); } };
  walk(st.id, 1, 0); return out;
}
/* Eingabe als echter Wert (kg, €, Zeit …) oder als Level (Gesundheits-Talente, Quests, Skills) */
const simHasVal = (n, ab) => ab !== "VIT" && n.kind === "wert" && refOf(n) != null && goalOf(n) != null && n.cur != null && n.cur !== "";
const simRG = (n, t) => { const g = grows(n) ? growthFactor(t) : 1; return grows(n) ? [Math.round(n.ref * g), Math.round(n.goal * g)] : [n.ref, n.goal]; };
function simLvOf(n, v, t) { const [ref, goal] = simRG(n, t), span = goal - ref; if (!span) return 0;
  return lvSoft(Math.max(0, n.scale === "log" ? (v > 0 ? 30 + 70 * Math.log(v / ref) / Math.log(goal / ref) : 0) : 30 + 70 * (v - ref) / span)); }   // 3.158: über 100 abnehmend
function simValOf(n, L, t) { const [ref, goal] = simRG(n, t); L = lvHard(L); return n.scale === "log" ? ref * Math.exp((L - 30) / 70 * Math.log(goal / ref)) : ref + (L - 30) / 70 * (goal - ref); }
/* Lebensstandard: Eingabe ohne Unordnung; der Hausanteil zählt dann nach dem Hauszustand */
const simLsFull = () => { const f = finCfg(); return (+f.hauswert || 0) + (+f.auto || 0) + (+f.ausstattung || 0); };
const simLsShare = () => { const f = finCfg(), v = simLsFull(); return v > 0 ? (+f.hauswert || 0) / v : 0; };
const simLs = n => n.id === "stLebSum" && !!S.ord;

let simLiveMem = { k: "" };
function simLive() {
  const now = Date.now(), k = `${ver}|${Math.floor(now / 600e3)}`; if (simLiveMem.k === k && simLiveMem.S === S) return simLiveMem.v;
  const v = {}, m = model();
  for (const ab of SK_AB) for (const x of simMeasures(ab, now)) v["m:" + x.id] = simLs(x.n) && simHasVal(x.n, ab) ? simLsFull() : simHasVal(x.n, ab) ? +x.n.cur : m.info[x.id].level || 0;
  v.tc = simTcNow(); v.w = duelW(now); if (S.ord) v.z = ordHouseZAvg(now) ?? 1;
  const hb = levelBoni(HEALTH_ATTR); for (const b of hb) v[b.k] = b.v;
  const st0 = baStats(), Z = S.ba || {}; v["ba:on"] = baOn() && baTask() ? 1 : 0; v["ba:L"] = st0.L; v["ba:r"] = Z.r || 0; v["ba:w"] = Z.w || 0; v["ba:z"] = Z.z || 0;
  v["ba:u"] = -1;   // 3.246: ★ Überwindung „wie eingetragen“
  v["ba:p"] = st0.last != null ? Math.max(0, (now - st0.last) / DAY) : 0; v["ba:sd"] = baStrongN();
  { const x = sysStats().find(s => s.id === baToId()); v["ba:to"] = x && SK_AB.includes(x.ab) ? x.ab : ""; }   // 3.168: Ziel-Attribut, "" = noch nichts gewählt (stärkstes)
  for (const d of SKILLS) v["rk:" + d.id] = skRank(d.id);
  for (let i = 0; i < 5; i++) { v["sl:" + i] = (S.sk && S.sk.slot ? S.sk.slot[i] : i === 0 ? 1 : 0) || 0; v["ac:" + i] = (S.sk && S.sk.act && S.sk.act[i]) || ""; }
  for (const ab of SK_AB) v["ch:" + ab] = skCharge(ab, now);
  for (const s of GEAR_SLOTS) { v["gear:" + s.id] = gearTier(s.id); v["plus:" + s.id] = gearPlus(s.id); }
  v["perk:erfahrung"] = perkL("erfahrung"); v["perk:luecke"] = perkL("luecke");
  simLiveMem = { k, S, v }; return v;
}
/* 3.159 (Pauls Wunsch): Turnierklassen – im Turnier sind die Gegner je Klasse stärker (seit 3.175 Herausforderer +1, Elite +2, Meister +3, je Meister-Stern +1).
   „tc“: −1 = Liga-Duell ohne Zuschlag, 0–3 = Klasse, ab 4 = Meister mit (tc − 3) Sternen. Standard: deine Klasse fürs nächste Turnier. */
/* 3.183: Siege, die zur gewählten Turnierklasse gehören (mindestens die heutigen) */
const simTWins = D => { const k = Math.round(+simGet(D, "tc")); return Math.max(tourWinsNow(), k >= 3 ? k - 2 : 0); };
const simTcNow = () => { const k = tourClassOf(S.tourBest); return k === 3 ? 3 + tourStarsOf(tourWinsNow()) : k; };
const simTcT = k => k < 0 ? 0 : k <= 3 ? TOUR_CLS[k].T : TOUR_CLS[3].T + (k - 3) * TOUR_STAR.T;
const simTcName = k => k < 0 ? "Liga-Duell" : k <= 3 ? TOUR_CLS[k].name : `Meister ★${k - 3}`;
const simTcOpts = () => { const o = []; for (let k = 0; k <= 13; k++) o.push([k, `${simTcName(k)}${simTcT(k) ? ` (Gegner +${simTcT(k)})` : ""}`]); return o; };
const simTcTxt = D => { const k = Math.max(0, Math.round(+simGet(D, "tc"))), T = simTcT(k), cb = typeof clsBoost === "function" ? clsBoost(simTime(D.date)) : 0, x = T - cb;
  return `Seit 3.169 wachsen alle Rivalen fest um den Zuschlag deiner Klasse (bis zum Datum +${fmt1(cb)}).${Math.abs(x) >= 0.05 ? ` Mit ${esc(simTcName(k))} wären sie ${x > 0 ? `noch +${fmt1(x)}` : `${fmt1(x)}`} Level stärker.` : ""}${k === simTcNow() ? " Deine Klasse fürs nächste Turnier." : ""}`; };
const simGet = (D, k) => D.ov[k] !== undefined ? D.ov[k] : D.fix && D.fix[k] !== undefined ? D.fix[k] : simLive()[k];
const simBase = (D, k) => D.fix && D.fix[k] !== undefined ? D.fix[k] : simLive()[k];

/* Attribut-Level aus den Eingaben, ohne ★ Bonus. res: Rest zum echten Level (Rundungen), damit ohne Änderung genau das heutige Level herauskommt */
function simAttrRaw(D, ab, t, shift = 0) {
  let L = 0; const z = simGet(D, "z"), ms = simMeasures(ab, t).map(x => {
    const val = simHasVal(x.n, ab), raw = +simGet(D, "m:" + x.id) || 0; let v = raw, l0 = val ? simLvOf(x.n, v, t) : clamp(v, 0, simLvMax(x.n, ab));
    if (shift) { l0 = clamp(l0 + shift, 0, val ? LV_MAX : simLvMax(x.n, ab)); if (val) v = simValOf(x.n, l0, t); }
    let l = l0; if (val && simLs(x.n)) l = simLvOf(x.n, v * (1 - simLsShare() * (1 - ordFactorOf(z))), t);
    L += x.sh * l; return Object.assign(x, { val, raw, L: l, L0: l0 }); });
  if (ab === "INT" && S.ord) L = Math.max(0, L - ordMalusOf(z));
  if (ab === "VIT") for (const k of ["fast", "heat"]) L = Math.max(L, Math.min(100, L + (+simGet(D, k) || 0)));
  return { L, ms };
}
/* ★ Bonus-Attribut (3.152, Pauls Wunsch: „auch konfigurierbar, inkl. Bonus und Konsequenzen“). Regeln wie in 03u_bonus.js:
   Bonus = Wertung × min(Level, Reife-Grenze) aufs gewählte Attribut (ohne Wahl aufs stärkste, 3.168), 0 wenn es ruht (Pause länger als die Ruhegrenze) oder nicht freigeschaltet ist.
   Fähigkeitspunkte hängen nur am Level, nicht an Wertung, Reife oder Ruhen. */
function simBa(D) {
  const g = k => +simGet(D, "ba:" + k) || 0, on = !!g("on"), L = clamp(g("L"), 0, BA_MAX), r = clamp(g("r"), 0, BA.R.length - 1), w = clamp(g("w"), 0, BA.W.length - 1), z = clamp(g("z"), 0, BA.Z.length - 1), pause = g("p");
  const rest = L > 0 && pause > BA.Z[z] + 1e-9, cap = BA.R[r];
  return { on, L, r, w, z, pause, rest, cap, to: String(simGet(D, "ba:to") || ""), B: on && !rest ? BA.W[w] / 100 * Math.min(L, cap) : 0, pts: on ? Math.max((S.ba && S.ba.skp) || 0, baSkAt(L)) : 0, sd: g("sd") };
}
/* Verteilung des Bonus auf die Attribut-Level (gewähltes zuerst, sonst das stärkste; Überlauf ins nächste) – wie baApply */
function simBaSplit(base, B, to) { const o = {}; for (const ab of Object.keys(base).sort((a, b) => (b === to) - (a === to) || base[b] - base[a])) { if (B <= 1e-9) break; const d = Math.min(LV_MAX - base[ab], B); if (d > 0) { o[ab] = d; B -= d; } } return o; }
let simResMem = { k: null };
function simRes(ab) {
  const k = `${ver}|${Math.floor(Date.now() / 600e3)}`; if (simResMem.k !== k || simResMem.S !== S) simResMem = { k, S, v: {} };
  if (simResMem.v[ab] == null) { const st = sysStats().find(s => s.ab === ab), i = st && model().info[st.id]; simResMem.v[ab] = i ? i.level - (i.ba || 0) - simAttrRaw({ ov: {}, fix: null }, ab, Date.now()).L : 0; }
  return simResMem.v[ab];
}
/* Kampfwerte mit Ausrüstung und Kampfvorteilen der Simulation (wie combatL, gearSk). Eigene Funktion seit 3.176, damit sich einzelne Teile vergleichen lassen */
function simFight(D, attrs) {
  const gb = slot => { const g = +simGet(D, "gear:" + slot); return g >= 0 ? GEAR_TIERS[g].b + (g === GEAR_MAX ? +simGet(D, "plus:" + slot) || 0 : 0) : 0; };
  const pv = id => { const l = +simGet(D, "perk:" + id) || 0; return l ? perkDef(id).tiers[l - 1][0] : 0; };
  const v = DUEL_ORDER.map(ab => { const a = attrs[ab], g = gearOfAb(ab); return a ? a.L + (g && !gearFx(g.id) ? gb(g.id) : 0) + pv("erfahrung") : 1; }), lu = pv("luecke"); let low = null;
  if (lu) { let j = -1; DUEL_ORDER.forEach((ab, i) => { if (attrs[ab] && (j < 0 || v[i] < v[j])) j = i; }); if (j >= 0) { v[j] += lu; low = DUEL_ORDER[j]; } }
  let gs = null; for (const slot in GEAR_FX) { const b = gb(slot); if (b > 0) (gs = gs || {})[GEAR_FX[slot].k] = b * GEAR_FX[slot].per; }
  const rs = relicSk(); if (rs) { gs = gs || {}; for (const k in rs) gs[k] = k === "lastHp" ? Math.max(gs[k] || 0, rs[k]) : (gs[k] || 0) + rs[k]; }   // 3.183: deine Relikte
  return { vec: v.map(x => clamp(x, 1, duelVer() === 2 ? 200 : 100)), gs, low };
}
/* 3.246: ★ Überwindung in der Simulation. -1 = aus deinen Einträgen gerechnet (wie im Spiel: gilt bis zum Ende des Folgetags), sonst die gewählte Stufe */
function simUeb(D, t) { const u = simGet(D, "ba:u"); return u == null || +u < 0 ? uebAt(simToday(t) ? Date.now() : t).v : clamp(+u, 0, UEB.st[0][1]); }
function simEval(D, noBa = false) {   // noBa: ohne ★ Bonus, zum Vergleich
  const t = simTime(D.date), m = model(), st = sysStats(), E = { D, t, today: simToday(t), attrs: {}, W: clamp(+simGet(D, "w") || 0, 0, 1) }, info = {};
  for (const s of st) { const a = simAttrRaw(D, s.ab, t), L = clamp(a.L + simRes(s.ab), 0, LV_MAX); E.attrs[s.ab] = { id: s.id, name: s.name, ms: a.ms, base: L, L }; info[s.id] = { level: L, share: 0 }; }
  /* Charakter-Level: Säulen-Regel wie in model(), danach ★ Bonus aufs gewählte Attribut */
  const roots = m.roots.filter(r => info[r.id]), pil = pillarWeights(roots, info, new Date(t).getFullYear()), tw = roots.reduce((a, r) => a + Math.max(0, +r.weight || 0), 0);
  E.L = 0; for (const r of roots) { const p = pil && pil.byId[r.id], i = info[r.id]; i.share = pil ? (p ? p.w / pil.total : 0) : S.settings.normalize !== false ? (tw ? Math.max(0, +r.weight || 0) / tw : 0) : (+r.weight || 0) / 100; E.L += i.level * i.share; }
  E.ba = simBa(D); if (noBa) E.ba.B = 0; E.L += baApply(roots, info, E.ba.B, (E.attrs[E.ba.to] || {}).id || null);
  for (const ab in E.attrs) { E.attrs[ab].L = info[E.attrs[ab].id].level; E.attrs[ab].ba = info[E.attrs[ab].id].ba || 0; }
  { const F = simFight(D, E.attrs); E.vec = F.vec; E.gs = F.gs; }   // Ausrüstung und Kampfvorteile
  /* Fähigkeiten: Plätze × Ladung */
  const act = []; for (let i = 0; i < 5; i++) { const d = skDef(simGet(D, "ac:" + i)), r = d ? +simGet(D, "rk:" + d.id) || 0 : 0, s = +simGet(D, "sl:" + i) || 0; if (d && r && s) act.push([d, r, SK_SLOTS[i][s - 1][0] / 100 * clamp(+simGet(D, "ch:" + d.ab), 0.3, 1)]); }
  E.skO = skMix(act, E.vec);
  E.KW = duelF(E.vec); E.Tp = tourTp(E.KW, tourWb(E.W, 0), 0);
  E.ref = () => { const T0 = tourTp(E.KW, tourWb(rvForm(E.W), 0), 0); return duelRate(tourShift(E.vec, T0), T0, E.skO, E.gs).L; };   // 3.177: Duelllevel bei Durchschnittsform, Maßstab der Erzrivalen
  E.rivalL = r => simRivalL(r, E.t, E.ref);
  E.rate = () => duelRate(tourShift(E.vec, E.Tp), E.Tp, E.skO, E.gs); E.dl = () => { const x = dlMem.get(dlKey(tourShift(E.vec, E.Tp), E.Tp, E.skO, E.gs)); return x ? x.L : null; };   // 3.166: Duelllevel (rate rechnet, dl nur aus dem Speicher)
  /* Wie tourBoosts: Überwindung zählt als Kampfwert auf das Turnier-Duelllevel, nicht auf Rangliste und Siegchancen */
  E.ueb = simUeb(D, t);
  const uA = () => { const T = tourTp(E.KW, tourWb(E.W, 0), E.ueb); return [tourShift(E.vec, T), T, E.skO, E.gs]; };
  E.uRate = () => E.ueb ? duelRate(...uA()).L : E.rate().L; E.uDl = () => { if (!E.ueb) return E.dl(); const x = dlMem.get(dlKey(...uA())); return x ? x.L : null; };
  E.tc = Math.round(+simGet(D, "tc")); if (!(E.tc >= 0)) E.tc = Math.max(0, simTcNow()); E.tcT = simTcT(E.tc) - (typeof clsBoost === "function" ? clsBoost(E.t) : 0);   // 3.159: Turnierklasse; 3.169: Zuschlag steckt schon im Level (clsBoost), hier nur der Unterschied
  E.key = JSON.stringify([E.today ? toDateInput(E.t) : D.date, Math.round(E.L * 1e4), E.vec.map(x => Math.round(x * 1e6)), Math.round(E.W * 1e6), E.gs, E.skO, E.tcT]);
  return E;
}

/* ---------- Rivalen am gewählten Tag ---------- */
/* 3.177: Die Erzrivalen messen sich an deinem Duelllevel bei Durchschnittsform (die simulierte Form gilt als dein Schnitt, gezählt zwischen 50 und 70 %). Bis zum gewählten Tag wächst es gleichmäßig vom heutigen (archRef) auf das simulierte (ref). */
let simArchMem = { k: "" };
function simArch(t, ref) {
  const R1 = ref(), now = Date.now(), k = `${ver}|${dayStart(now)}|${toDateInput(t)}|${Math.round(R1 * 100)}`; if (simArchMem.k === k && simArchMem.S === S) return simArchMem.v;
  const R0 = archRef(now), A = Object.assign({}, S.rivals.arch, { t: now }), w = (t - now) / (7 * DAY), n = clamp(Math.ceil(w * 7), 1, 800);
  for (let i = 1; i <= n; i++) archStep(A, R0 + (R1 - R0) * i / n, now + (t - now) * i / n);
  simArchMem = { k, S, v: A }; return A;
}
function simRivalL(r, t, ref) {
  if (simToday(t) || t < Date.now()) return rivalLv(r, simToday(t) ? Date.now() : t);
  const has = S.rivals && S.rivals.arch && S.rivals.arch.mv === RVG.v;
  if (isArch(r) && has) { const A = simArch(t, ref); return r[0] === "rvA1" ? A.bk : r[0] === "rvA2" ? A.jw : A.dk; }
  return rivalLevel(r, t, true, has && PATH_PULL[r[0]] ? simArch(t, ref).dk : undefined);   // 3.156: Dekus Zug in der Simulation
}
const simNick = (r, L) => (rivalEditLoad()[r[0]] || {}).nick || (r[0] === "rvA2" ? archStage(L) : r[0] === "rv41" ? dekuStage(L) : r[2]);
function simOdds(E, r) {
  const L = E.rivalL(r), d = duelStats(r, Date.now(), Object.assign({}, E, { rivalL: () => L })), B = duelVec(d, "rv");
  return duelOdds(duelVec(d, "me"), B, d.L, duelSeed(r), { W: E.W, skO: E.skO, gs: E.gs, skB: rivalSk(B, d.L, r[0]) }).p;   // 3.159: d.L mit Klassen-Zuschlag
}
const simPct = p => { const c = Math.round(p * 100); return c < 1 && p > 0 ? "<1" : c > 99 && p < 1 ? ">99" : String(c); };
const simCol = p => p >= 0.5 ? "var(--ok)" : p >= 0.2 ? "var(--gold)" : "var(--muted)";

/* 3.170 (Pauls Hinweis): Die Rivalen-Liste der Simulation ordnet nach Duelllevel, für dich und die Gegner gleich gemessen wie im Duell-Blatt.
   Das Duelllevel eines Rivalen hängt nur an seinem Level (mit Klassen-Zuschlag), darum rechnet die App es je Datum nur einmal. */
function simRvIn(E, r) { const L = E.rivalL(r) + (E.tcT || 0), hi = duelVer() === 2 ? 200 : 100, B = rivalFitVec(r[0], RIVAL_PROFILE[r[0]] || [6, 6, 6, 6, 6], L).map(x => clamp(x, 1, hi)); return [B, L, rivalSk(B, L, r[0]), null]; }
const simRvDl = (E, r) => { const x = dlMem.get(dlKey(...simRvIn(E, r))); return x ? x.L : null; };   // nur aus dem Speicher
const simRvRate = (E, r) => duelRate(...simRvIn(E, r)).L;
const SIM_NEAR = 14;   // Das Duelllevel weicht höchstens etwa 7 vom Level ab: Weiter entfernte Rivalen können dich in der Reihenfolge nicht mehr überholen
/* Zuerst gebraucht: alle, die an dir vorbei könnten, und die 30 nächsten (mehr zeigt „In deiner Nähe“ nicht) */
function simNearSet(E) { const m = E.dl() ?? E.L; return new Set(RIVALS.map(r => [Math.abs(E.rivalL(r) + (E.tcT || 0) - m), r[0]]).sort((a, b) => a[0] - b[0]).filter((x, i) => i < 30 || x[0] <= SIM_NEAR).map(x => x[1])); }
/* Alle Siegchancen in kleinen Häppchen im Hintergrund, damit die Eingabe flüssig bleibt. Zwischengespeichert je Kampfprofil (auch „heute“). */
const simMemP = new Map(); let simJob = 0;
function simPs(key) { let x = simMemP.get(key); if (!x) { x = {}; simMemP.set(key, x); while (simMemP.size > 12) { const k = simMemP.keys().next().value; if (k === key) break; simMemP.delete(k); } } return x; }
const simNowE = () => simEval(simNew());
const simCount = P => Object.values(P).filter(p => p >= 0.5).length;
function simRun() {
  clearTimeout(simJob);
  simJob = setTimeout(() => {
    if (!S || UI.tab !== "sim") return;
    const E = simEval(simD()), N = simNowE(), pe = simPs(E.key), pn = simPs(N.key), q = [];
    if (E.dl() == null) E.rate(); if (N.dl() == null) N.rate(); if (E.uDl() == null) E.uRate(); if (N.uDl() == null) N.uRate(); simKw(E, N);
    const near = F => RIVALS.map(r => [Math.abs(F.rivalL(r) + (F.tcT || 0) - F.dl()), r]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const list = () => { const rl = document.getElementById("so-rl"); if (rl) rl.innerHTML = simRivalList(simD(), E, N); };   // eigener Rang und Reihenfolge ziehen nach
    const rv = UI.simV === "riv" ? near(E).filter(r => simRvDl(E, r) == null) : [], nr = simNearSet(E), rvN = rv.filter(r => nr.has(r[0])), rvF = rv.filter(r => !nr.has(r[0])); list();
    for (const r of near(E)) if (pe[r[0]] == null) q.push([E, pe, r]);
    if (N.key !== E.key) for (const r of near(N)) if (pn[r[0]] == null) q.push([N, pn, r]);
    const step = () => {
      if (!S || UI.tab !== "sim") return; const t0 = performance.now();
      while (q.length && performance.now() - t0 < 18) { const [F, P, r] = q.shift(); if (P[r[0]] == null) P[r[0]] = simOdds(F, r); simCell(r[0], pe, pn); }
      simWins(pe, pn);
      /* Erst die Siegchancen, dann die Duelllevel der Rivalen in deiner Nähe (neu sortieren), zuletzt alle übrigen */
      if (!q.length && (rvN.length || rvF.length)) { const l = rvN.length ? rvN : rvF; simRvRate(E, l.shift()); if (!l.length) list(); }
      if (q.length || rvN.length || rvF.length) simJob = setTimeout(step, 12);
    };
    step();
  }, 250);
}
function simCellHtml(id, pe, pn) { const p = pe[id], n = pn[id]; return `<b class="num" style="color:${p == null ? "var(--muted)" : simCol(p)}">${p == null ? "…" : simPct(p) + "\u00a0%"}</b><span class="small muted num">heute ${n == null ? "…" : simPct(n) + "\u00a0%"}</span>`; }
function simCell(id, pe, pn) { const el = document.getElementById("sop-" + id); if (el) el.innerHTML = simCellHtml(id, pe, pn); }
function simWinsHtml(pe, pn) { const N = RIVALS.length, a = Object.keys(pe).length >= N, b = Object.keys(pn).length >= N; return `<b class="num">${a ? simCount(pe) : "…"}</b><span class="small muted">Favorit gegen</span><span class="small muted num">heute ${b ? simCount(pn) : "…"} von ${N}</span>`; }
function simKwHtml(E, N) { const a = E.uDl(), b = N.uDl(), r = E.dl(); return `<b class="num">${a == null ? "…" : fmt1(a)}</b><span class="small muted">Duelllevel${E.ueb ? ` <span style="color:var(--gold);white-space:nowrap">★ +${E.ueb}</span>` : ""}</span><span class="small muted num">heute ${b == null ? "…" : fmt1(b)}</span>${E.ueb ? `<span class="small muted num">ohne ★ ${r == null ? "…" : fmt1(r)}</span>` : ""}`; }
function simKw(E, N) { const el = document.getElementById("so-kw"); if (el) el.innerHTML = simKwHtml(E, N); }
function simWins(pe, pn) { const el = document.getElementById("so-wins"); if (el) el.innerHTML = simWinsHtml(pe, pn); }

/* ---------- Fähigkeitspunkte: was die simulierten Werte bringen, komplett neu verteilt ---------- */
/* Etappen zählen wie im Spiel: Bei Kraft und Ausdauer erst mit einem neuen Test, darum nur bei höheren Werten als heute. Verdiente Punkte bleiben immer. */
function simPoints(D, E) {
  const P = skPoints(), o = { own: {}, spent: {}, total: 0, pool: 0, used: 0 }; let rawSum = 0;
  for (const ab of SK_AB) {
    const ms = (E.attrs[ab] || { ms: [] }).ms;
    const lin = (P.ev[ab] || []).reduce((a, x) => { const y = ms.find(z => z.id === x.id), i = y && y.L > x.L + 1e-6 ? skIdx(y.L, x.id) : 0; return a + (x.full ? x.lin : Math.max(x.lin, x.wsf.slice(x.base, Math.max(x.base, i)).reduce((p, q) => p + q, 0))); }, 0);
    const raw = skCurve(lin), q = skSplit(raw); o.own[ab] = q.own; o.total += q.n; o.pool += q.pool; rawSum += raw;   // 3.179: gleiche Kurve wie im Spiel
    o.spent[ab] = SKILLS.filter(s => s.ab === ab).reduce((a, d) => a + SK_COST[+simGet(D, "rk:" + d.id) || 0], 0); o.used += o.spent[ab];
  }
  o.pool = Math.max(o.pool, Math.floor(rawSum * SK_FLEX + 1e-6)) + E.ba.pts; o.total += E.ba.pts; o.ba = E.ba.pts;
  o.tw = ARENA.skWin * simTWins(D); o.pool += o.tw; o.total += o.tw;   // 3.183: +10 je Turniersieg (Siege nach der gewählten Klasse, mindestens deine heutigen)
  o.need = SK_AB.reduce((a, ab) => a + Math.max(0, o.spent[ab] - o.own[ab]), 0);   // über den eigenen Punkten des Attributs: erst freier Topf, dann Umtausch 2 : 1
  const rest = Math.max(0, o.need - o.pool), cv = SK_AB.reduce((a, ab) => a + Math.floor(Math.max(0, o.own[ab] - o.spent[ab]) / SK_CONV), 0);
  o.fromPool = Math.min(o.need, o.pool); o.conv = Math.min(rest, cv); o.miss = rest - o.conv; return o;
}

/* ---------- Eingaben lesen und schreiben ---------- */
const simNode = k => S.nodes[k.slice(2)];
const simLvMax = (n, ab) => ab === "VIT" || !n || n.kind === "quest" || n.kind === "koerper" ? 100 : LV_MAX;   // 3.158
const simAbOf = id => SK_AB.find(ab => simMeasures(ab, Date.now()).some(x => x.id === id));
function simKind(k) {
  if (k.startsWith("a:")) return { u: "", lo: 1, hi: k === "a:VIT" ? 100 : LV_MAX, st: 1 };   // 3.158: über 100 möglich
  if (k.startsWith("m:")) { const n = simNode(k), ab = simAbOf(k.slice(2)); return n && simHasVal(n, ab) ? { u: n.unit || "", val: 1, lo: 0, hi: 1e9, dec: /€/.test(n.unit || "") || k === "m:stLebSum" ? 0 : 1 } : { u: "Level", lo: 0, hi: simLvMax(n, ab) }; }
  if (k === "w" || k === "z") return { u: "%", f: 100, lo: 0, hi: 1, st: 0.05 };
  if (k.startsWith("ch:")) return { u: "%", f: 100, lo: 0.3, hi: 1, st: 0.1 };
  if (k === "fast") return { u: "Level", lo: 0, hi: FAST.max, st: 1 };
  if (k === "heat") return { u: "Level", lo: 0, hi: HEAT.max, st: 1 };
  if (k === "ba:L") return { u: "Level", lo: 0, hi: BA_MAX, st: 1 };   // 3.199: bis 150
  if (k === "ba:p") return { u: "Tage", lo: 0, hi: 999, st: 5, dec: 0 };
  if (k === "ba:sd") return { u: "Tage", lo: 0, hi: 5000, st: 10, dec: 0 };
  if (k.startsWith("plus:")) return { u: "", lo: 0, hi: 99, st: 1, dec: 0 };
  return { u: "", lo: -1, hi: 99, dec: 0 };
}
function simShow(k, v) {
  const d = simKind(k); if (v == null || !isFinite(v)) return "";
  if (d.u === "s") { const s = Math.round(v); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
  const x = v * (d.f || 1); return d.dec === 0 ? fmt(x) : d.f ? fmt(x) : fmt1(x);
}
function simParse(k, txt) {
  const d = simKind(k); let v;
  if (d.u === "s") { const m = /^\s*(\d+)\s*[:.,]\s*(\d{1,2})\s*$/.exec(txt); v = m ? +m[1] * 60 + +m[2] : parseNum(txt); } else v = parseNum(String(txt).replace(/[^\d.,-]/g, ""));
  return isFinite(v) ? clamp(v / (d.f || 1), d.lo, d.hi) : NaN;
}
function simPut(k, v) { const D = simD(), b = simBase(D, k); if (v === b || (typeof v === "number" && typeof b === "number" && Math.abs(v - b) < 1e-6)) delete D.ov[k]; else D.ov[k] = v; D.dirty = true; }
/* Attribut direkt setzen: alle Messwerte um gleich viele Level verschieben, bis das Attribut passt. So passen auch Etappen und Fähigkeitspunkte dazu. */
function simSetAttr(ab, target) {
  const D = simD(), t = simTime(D.date), E = simEval(D), a = E.attrs[ab]; if (!a) return; const res = simRes(ab), base = {}; for (const x in E.attrs) base[x] = E.attrs[x].base;
  const f = s => { base[ab] = clamp(simAttrRaw(D, ab, t, s).L + res, 0, LV_MAX); return base[ab] + (simBaSplit(base, E.ba.B, E.ba.to)[ab] || 0); }; let lo = -150, hi = 150;
  for (let i = 0; i < 44; i++) { const m = (lo + hi) / 2; if (f(m) < target) lo = m; else hi = m; }
  const s = (lo + hi) / 2;
  for (const x of simAttrRaw(D, ab, t).ms) { const L = clamp(x.L0 + s, 0, LV_MAX); if (Math.abs(L - x.L0) > 1e-6) simPut("m:" + x.id, x.val ? simValOf(x.n, L, t) : L); }
}
function simResetAttr(ab) { const D = simD(); for (const x of simMeasures(ab, Date.now())) delete D.ov["m:" + x.id]; D.dirty = true; }
function simSet(k, v) { if (k.startsWith("a:")) simSetAttr(k.slice(2), v); else simPut(k, v); }
function simVal(D, E, k) { return k.startsWith("a:") ? E.attrs[k.slice(2)].L : +simGet(D, k); }

/* ---------- Ansicht ---------- */
const simUnit = d => d.u && d.u !== "s" ? " " + d.u : "";
function simHint(D, E, N, k) {
  const at = k.startsWith("a:"), now = at ? N.attrs[k.slice(2)].L : simLive()[k], ch = at ? E.attrs[k.slice(2)].ms.some(x => D.ov["m:" + x.id] !== undefined) : D.ov[k] !== undefined, d = simKind(k);
  const tx = `heute ${esc(simShow(k, now)) + esc(simUnit(d))}`;
  const lv = d.val ? (() => { for (const ab in E.attrs) { const x = E.attrs[ab].ms.find(y => "m:" + y.id === k); if (x) return ` · Level ${fmt1(x.L)}`; } return ""; })() : "";
  return ch ? `<button type="button" class="simback" data-act="simback" data-id="${esc(k)}" aria-label="Zurück auf ${tx}">↺ ${tx}</button><span class="muted">${lv}</span>` : `<span class="muted">${tx}${lv}</span>`;
}
function simRow(D, E, N, k, label, sub) {
  const d = simKind(k), st = d.st != null;
  return `<div class="simrow"><label for="si-${esc(k)}"><b>${label}</b>${sub ? ` <span class="small muted">${sub}</span>` : ""}${d.u === "s" ? ` <span class="small muted">min:s</span>` : ""}<span class="small simhint" id="so-h-${esc(k)}">${simHint(D, E, N, k)}</span></label>
    <span class="simstep">${st ? `<button type="button" data-act="simstep" data-id="${esc(k)}|-1" aria-label="${label} verringern">−</button>` : ""}<input class="input num" id="si-${esc(k)}" data-sim="${esc(k)}" type="text" inputmode="${d.u === "s" ? "text" : "decimal"}" autocomplete="off" value="${esc(simShow(k, simVal(D, E, k)))}">${st ? `<button type="button" data-act="simstep" data-id="${esc(k)}|1" aria-label="${label} erhöhen">+</button>` : ""}</span></div>`;
}
const simSel = (D, k, label, opts) => { const v = String(simGet(D, k)), ch = D.ov[k] !== undefined; return `<div class="simrow"><label for="si-${k}"><b>${label}</b>${ch ? `<span class="small simhint"><button type="button" class="simback" data-act="simback" data-id="${k}" aria-label="${label.replace(/<[^>]+>/g, "")} zurücksetzen">↺ heute ${esc((opts.find(o => String(o[0]) === String(simLive()[k])) || ["", "–"])[1])}</button></span>` : ""}</label><select class="input" id="si-${k}" data-sim="${k}">${opts.map(([a, b]) => `<option value="${esc(String(a))}"${String(a) === v ? " selected" : ""}>${esc(b)}</option>`).join("")}</select></div>`; };
const simList = () => (S.sims || []).slice().sort((a, b) => b.t - a.t);
/* Knöpfe im Kopf: Entwurf speichern · geladene Simulation direkt aktualisieren, kopieren, umbenennen oder Änderungen verwerfen */
function simBtns(D) {
  const b = (act, l, c = "") => `<button type="button" class="btn${c}" style="flex:1 1 130px" data-act="${act}">${l}</button>`;
  if (!D.id) return `<div class="btnrow">${b("simsave", "Speichern", " gold")}${b("simclear", "Zurücksetzen")}</div>`;
  return D.dirty ? `<div class="btnrow">${b("simupd", "Änderungen speichern", " gold")}${b("simrevert", "Verwerfen")}</div><button type="button" class="link small" style="margin-top:6px" data-act="simcopy">Als neue Simulation speichern</button>`
    : `<div class="btnrow">${b("simsave", "Umbenennen")}${b("simcopy", "Kopieren")}${b("simclear", "Neue Simulation")}</div>`;
}
const simHasDraft = D => D.dirty && (!!D.id || !!D.date || Object.keys(D.ov).length > 0);
function simHead(D, E, N) {
  const fig = (id, big, l, s) => `<div id="so-${id}"><b class="num">${big}</b><span class="small muted">${l}</span><span class="small muted num">${s}</span></div>`;
  const n = Object.keys(D.ov).length;
  return `<div class="sheetcard" style="gap:12px;margin-bottom:14px"><div id="so-title"><div class="eyebrow">${D.id ? "Gespeicherte Simulation" : "Simulation"} · ${esc(simDateTxt(E.t))}${D.id && D.dirty ? " · geändert" : ""}</div><h3 style="margin:0;overflow-wrap:anywhere">${esc(D.title || (n || !E.today ? "Neuer Entwurf" : "Dein Stand von heute"))}</h3></div>
    <div class="simfigs">${fig("lv", fmt1(E.L), "Level", `heute ${fmt1(N.L)}`)}<div id="so-kw">${simKwHtml(E, N)}</div><div id="so-wins">${simWinsHtml(simPs(E.key), simPs(N.key))}</div></div>
    <div class="small" id="so-men">Nach Level <b class="num">Top ${fmt1(100 - menPct(E.L))} %</b> der Männer <span class="muted num">· heute Top ${fmt1(100 - menPct(N.L))} %</span><span class="erk muted"> (Schätzung)</span></div>
    <div id="so-fix">${D.fix ? `<div class="small muted">Nicht geänderte Werte sind vom ${esc(fmtDate(D.fixT))}. <button type="button" class="link small" data-act="simfresh">Auf heute aktualisieren</button></div>` : ""}</div>
    ${(S.sims || []).length ? `<div class="field"><label for="si-load">Gespeicherte Simulation laden</label><select class="input" id="si-load"><option value="">${D.id ? "Neue Simulation" : "Auswählen"}</option>${simList().map(x => `<option value="${esc(x.id)}"${x.id === D.id ? " selected" : ""}>${esc(x.title)}</option>`).join("")}</select></div>` : ""}
    <div id="so-btns">${simBtns(D)}</div></div>`;
}
function simInputs(D, E, N) {
  const today = toDateInput(Date.now()), R = (k, l, s) => simRow(D, E, N, k, l, s), plusM = mo => { const d = new Date(); d.setMonth(d.getMonth() + mo); return toDateInput(d.getTime()); };
  const sec = (title, right, body) => `<section><div class="sechead"><h3>${title}</h3>${right ? `<span class="small muted num">${right}</span>` : ""}</div><div class="sheetcard" style="gap:14px">${body}</div></section>`;
  let h = sec("Zeitpunkt", "", `<div class="field"><label for="si-date">Datum der Simulation</label><input class="input" type="date" id="si-date" value="${D.date || today}"></div>
    <div class="chiprow">${[["", "Heute"], [plusM(3), "+3 Monate"], [plusM(6), "+6 Monate"], [plusM(12), "+1 Jahr"], [plusM(24), "+2 Jahre"]].map(([d, l]) => `<button type="button" data-act="simdate" data-id="${d}" aria-pressed="${(D.date && D.date !== today ? D.date : "") === d}">${l}</button>`).join("")}</div>
    <div class="erk small muted">Die Rivalen kämpfen mit ihrem Level an diesem Tag. Die Erzrivalen messen sich bis dahin an deinem simulierten Duelllevel. Form über 70 % bleibt dabei dein Vorteil. Die Grenzen für Einkommen, Vermögen und Lebensstandard steigen bis dahin um 3 % pro Jahr, gleiche Beträge zählen also etwas weniger.${!E.today && WEIGHT_RAMPS.some(x => rampStep(x) < x.days) ? " Freiheit ändert sich zusätzlich, weil dort gerade die Gewichte umgestellt werden." : ""}</div>`);
  h += sec("Werte", "Level", SK_AB.filter(ab => E.attrs[ab]).map(ab => { const a = E.attrs[ab], ui = "simM_" + ab;
    return `<div class="simattr">${R("a:" + ab, ab, esc(a.name))}<details data-ui="${ui}"${UI[ui] ? " open" : ""}><summary class="small muted">Einzelne Werte (${a.ms.length})</summary><div class="simsub">${a.ms.slice().sort((x, y) => y.sh - x.sh).map(x => R("m:" + x.id, esc(x.n.name), x.id === "stLebSum" && S.ord ? "ohne Unordnung" : "")).join("")}</div></details></div>`; }).join("")
    + `<div class="erk small muted">Änderst du ein Attribut, verschieben sich seine einzelnen Werte gleichmäßig mit. Daraus ergeben sich auch deine Fähigkeitspunkte.</div>`);
  const live = simLive();
  h += sec("Form und Zustand", "", simSel(D, "tc", "Turnierklasse", simTcOpts()) + `<span class="small muted" id="so-tc">${simTcTxt(D)}</span>` + R("w", "Form", "Turnierform") + (live.z != null ? R("z", "Ordnung", "Schnitt 7 Tage") : "") + (live.fast != null ? R("fast", "Fasten", "Bonus auf VIT") : "") + (live.heat != null ? R("heat", "Sauna / Bad", "Bonus auf VIT") : ""));
  /* ★ Bonus-Attribut */
  h += sec(`★ ${esc((S.ba && S.ba.name) || "Bonus-Attribut")}`, "", simSel(D, "ba:on", "Status", [[0, "gesperrt"], [1, "freigeschaltet"]]) + (+simGet(D, "ba:on") ? simSel(D, "ba:to", "Zählt auf", (simGet(D, "ba:to") && live["ba:to"] ? [] : [["", "stärkstes"]]).concat(SK_AB.filter(ab => E.attrs[ab]).map(ab => [ab, `${ab} ${E.attrs[ab].name}`]))) + R("ba:L", "Level", "durch Übung") + simSel(D, "ba:r", "Reife", BA.R.map((x, i) => [i, `bis Level ${x}`])) + simSel(D, "ba:z", "Ruhegrenze", BA.Z.map((x, i) => [i, `${x} Tage`])) + R("ba:p", "Pause", "seit dem letzten Eintrag") + R("ba:sd", "Starke Tage", "Form ab 80 %, für den Nachlass") : "") + simUebHtml(D, E) + `<div id="so-ba">${simBaHtml(D, E)}</div>`);
  /* Fähigkeiten */
  h += `<section><div class="sechead"><h3>Fähigkeitspunkte</h3><span class="small muted num" id="so-ptot">${simPtTot(simPoints(D, E))}</span></div><div class="sheetcard" style="gap:12px"><div id="so-pts">${simPtsHtml(simPoints(D, E))}</div>
    <div class="btnrow"><button type="button" class="btn" style="flex:1" data-act="simsk0">Alle auf 0</button><button type="button" class="btn" style="flex:1" data-act="simsknow">Wie heute</button></div>
    ${SK_AB.map(ab => `<div class="simskab"><div class="small muted" style="display:flex;justify-content:space-between;gap:8px"><b style="color:var(--ink)">${ab}</b><span class="num" id="so-p-${ab}">${simPtAb(simPoints(D, E), ab)}</span></div>${SKILLS.filter(d => d.ab === ab).map(d => `<div class="simrow"><span><b>${d.ic} ${esc(d.name)}</b><span class="small muted simhint" id="so-r-${d.id}">${simRkTxt(D, E, d)}</span></span><span class="simstep"><button type="button" data-act="simrk" data-id="${d.id}|-1" aria-label="${esc(d.name)} Rang verringern">−</button><b class="num simrank" id="so-n-${d.id}">${+simGet(D, "rk:" + d.id)}</b><button type="button" data-act="simrk" data-id="${d.id}|1" aria-label="${esc(d.name)} Rang erhöhen">+</button></span></div>`).join("")}</div>`).join("")}</div></section>`;
  h += sec("Aktive Plätze", "", [0, 1, 2, 3, 4].map(i => { const st = +simGet(D, "sl:" + i), id = simGet(D, "ac:" + i), nx = st && i ? SK_SLOTS[i][st - 1] : null;
    return `<div class="simslot"><div class="simpair"><select class="input" id="si-ac:${i}" data-sim="ac:${i}" aria-label="Fähigkeit auf Platz ${i + 1}" ${st ? "" : "disabled"}><option value="">Platz ${i + 1}: leer</option>${SKILLS.map(d => `<option value="${d.id}"${d.id === id ? " selected" : ""}>${d.ic} ${esc(d.name)} · Rang ${+simGet(D, "rk:" + d.id)}</option>`).join("")}</select>
      <select class="input" id="si-sl:${i}" data-sim="sl:${i}" aria-label="Wirkung von Platz ${i + 1}" ${i ? "" : "disabled"}>${i ? `<option value="0"${st ? "" : " selected"}>zu</option>` : ""}${SK_SLOTS[i].map((s, j) => `<option value="${j + 1}"${st === j + 1 ? " selected" : ""}>${s[0]} %</option>`).join("")}</select></div>
      <span class="small muted" id="so-s-${i}">${nx ? simSlotTxt(D, E, i, nx) : ""}</span></div>`; }).join("") + `<details data-ui="simCh"${UI.simCh ? " open" : ""}><summary class="small muted">Ladung je Attribut</summary><div class="simsub">${SK_AB.filter(ab => E.attrs[ab]).map(ab => R("ch:" + ab, ab, esc(SK_CHARGE_TXT[ab]))).join("")}</div></details>`);
  /* Ausrüstung */
  simFxQ = []; const fx = k => `<div class="small muted num" id="so-e-${k}">${simFxTxt(D, E, k)}</div>`;   // 3.176: was jede Stufe bringt
  h += sec("Ausrüstung und Vorteile", "", `<div class="erk small muted"><b style="color:var(--ok)">+x</b> = so viele Prozentpunkte mehr Siegchance gegen gleich starke Gegner, verglichen mit leerem Platz. Gerechnet mit deinen simulierten Werten und der übrigen Ausrüstung, ohne Fähigkeiten.</div>`
    + GEAR_SLOTS.map(s => `<div class="simslot">${simSel(D, "gear:" + s.id, `${s.name} <span class="small muted">${s.ab}</span>`, [[-1, "keine"], ...GEAR_TIERS.map((g, i) => [i, g.name])])}${+simGet(D, "gear:" + s.id) === GEAR_MAX ? R("plus:" + s.id, `${s.name} veredelt`, "✦ Stufe") : ""}${fx("gear:" + s.id)}</div>`).join("")
    + ["erfahrung", "luecke"].map(id => { const p = perkDef(id); return `<div class="simslot">${simSel(D, "perk:" + id, esc(p.name), [[0, "nicht gelernt"], ...p.tiers.map((x, i) => [i + 1, `Stufe ${i + 1}: ${p.s(x[0])}`])])}${fx("perk:" + id)}</div>`; }).join("")
    + `<div class="erk small muted">Tränke, Turnierroutine und Nervenstärke wirken nur im Turnier und zählen hier wie im Liga-Duell nicht.</div>`);
  if (goldCfg().on) h += sec("Goldbedarf", "", `<div id="so-gold" style="display:grid;gap:10px">${simGoldHtml(D, E)}</div>`);
  return h;
}
/* ★ Überwindung: Stufe wählen oder heute Geübtes eintragen. Zählt auch beim nur vorbereiteten Bonus-Attribut */
function simUebHtml(D, E) {
  const tk = baTask(), sec = tk && uebSec() ? ` Für +3 brauchst du am Tag ${uebCapMin(3)} Sekunden, für +4 ${uebCapMin(4)}.` : "";
  const sel = simSel(D, "ba:u", "★ Überwindung", [[-1, "eingetragen"], [0, "ruht"], [2, "+2 (1 Tag)"], [3, "+3 (3 Tage)"], [4, "+4 (7 Tage)"]]);
  const x = tk ? uebTeaser() : null, d0 = dayStart(Date.now());
  return `<div id="so-ueb-sel" style="display:grid;gap:8px">${sel}</div><div id="so-ueb" style="display:grid;gap:8px"><div class="small">${E.ueb ? `<b style="color:var(--gold)">+${E.ueb} Duelllevel</b> im Turnier, Wochenduell und Raid` : "Kein Zuschlag an diesem Tag"}</div>${x ? `<div class="small muted">Eingetragen: ${esc(x.tx)} · heute ${fmtAmt(uebAmt(d0, Date.now()))} von ${fmtAmt(uebNeed(d0))} ${uebUnit()}</div><button type="button" class="btn" data-act="logsheet" data-id="${esc(tk.id)}">Übung eintragen</button>` : `<div class="small muted">Noch keine Übungsaufgabe festgelegt.</div><button type="button" class="btn" data-act="basetup">Aufgabe festlegen</button>`}<div class="erk small muted">Wie im Spiel: Ein Übungstag zählt bis zum Ende des nächsten Tages. Die Tage meinen Übungstage in Folge.${sec} Rangliste und Siegchancen gegen Rivalen bleiben ohne Zuschlag.</div></div>`;
}
/* Was das ★ Bonus-Attribut in dieser Simulation bringt und was es dafür braucht */
const simBaDisc = D => 1 - baDisc(+simGet(D, "ba:sd") || 0);
function simBaGold(D) {
  const b = simBa(D), l = simLive(); if (!b.on) return 0; const up = (P, k) => P.slice(+l["ba:" + k] + 1, b[k] + 1).reduce((a, x) => a + x, 0), on = +l["ba:on"];
  return Math.round(((on ? 0 : BA.unlock) + up(BA.RP, "r") + up(BA.WP, "w") + up(BA.ZP, "z")) * simBaDisc(D));
}
function simBaHtml(D, E) {
  const b = E.ba, l = simLive(), li = [], add = (t, c) => li.push(`<span class="small${c ? "" : " muted"}"${c ? ` style="color:var(--${c})"` : ""}>${t}</span>`), F = simEval(D, true), days = Math.floor((E.t - Date.now()) / DAY);
  const per = S.ba && S.ba.mastery ? baPerUnit() : 1e6 / BA.UNITS[0][2], tk = baTask(), unit = tk && tk.unit ? tk.unit : BA.UNITS[0][1];
  if (!b.on) { add(`Nicht freigeschaltet: kein Bonus und keine Fähigkeitspunkte${b.L >= 0.05 ? `, Level ${fmt1(b.L)} ist nur vorgemerkt` : ""}. Freischalten kostet ${fmt(BA.unlock * simBaDisc(D))} Gold.`); return `<div class="simres">${li.join("")}</div>`; }
  const to = SK_AB.filter(ab => E.attrs[ab] && E.attrs[ab].ba > 0.004).sort((x, y) => E.attrs[y].ba - E.attrs[x].ba).map(ab => `+${baF(E.attrs[ab].ba)} auf ${ab}`);
  if (b.rest) add(`<b>Ruht:</b> ${fmt(b.pause)} Tage Pause sind länger als die Ruhegrenze von ${BA.Z[b.z]} Tagen. Der Bonus zählt 0, Level und Fähigkeitspunkte bleiben.`, "warn");
  else if (to.length) add(`<b>Bonus ${to.join(" und ")}</b> → Level +${baF(E.L - F.L)}, Kampfwert mit Form ${E.Tp >= F.Tp ? "+" : "−"}${baF(Math.abs(E.Tp - F.Tp))}`, "ok");
  else add("Noch kein Bonus: Er wächst erst mit dem Level.");
  add(`${fmt(b.pts)} Fähigkeitspunkte im freien Topf (heute ${fmt(simBa(simNew()).pts)}, höchstens ${BA_SK_MAX}).`);
  if (b.r > 0 && b.r > +l["ba:r"] && b.L < BA.R[b.r - 1] - 1e-9) add(`Reife bis Level ${b.cap} lässt sich erst ab Level ${BA.R[b.r - 1]} kaufen. Mehr Bonus bringt sie hier noch nicht.`, "warn");
  if (b.L > b.cap + 1e-9) add(`${fmt1(b.L - b.cap)} Level liegen über der Reife-Grenze ${b.cap} und zählen nicht für den Bonus.`, "gold");
  const need = (baXpOfLv(b.L) - (baCfg() ? baStats().xp : 0)) / per;
  if (need > 0.5 && b.L > +l["ba:L"] + 1e-6) add(`Übung dafür: noch ≈ ${fmt(need)} ${esc(unit)}${days >= 1 ? `, bis zum ${esc(simDateTxt(E.t))} also ≈ ${need / days >= 10 ? fmt(need / days) : fmt1(need / days)} ${esc(unit)} pro Tag` : ""}.`);
  const more = b.sd - +l["ba:sd"]; if (more > Math.max(0, days)) add(`${fmt(more)} zusätzliche starke Tage schaffst du bis dahin nicht (${days >= 1 ? `noch ${fmt(days)} Tage` : "das Datum ist heute"}).`, "warn");
  const g = simBaGold(D); add(g ? `Ausbau: ${fmt(g)} Gold (Nachlass ${fmt1((1 - simBaDisc(D)) * 100)} %).` : "Dafür brauchst du kein weiteres Gold.");
  return `<div class="simres">${li.join("")}</div>`;
}
/* Goldbedarf der ganzen Simulation: alles, was über den heutigen Stand hinausgeht */
function simGold(D, E) {
  const l = simLive(), P = [["★ Bonus-Attribut", simBaGold(D)]]; let sl = 0, ge = 0, pk = 0;
  for (let i = 1; i < 5; i++) sl += SK_SLOTS[i].slice(+l["sl:" + i], +simGet(D, "sl:" + i)).reduce((a, x) => a + x[1], 0);
  for (const s of GEAR_SLOTS) { const c = +l["gear:" + s.id], n = +simGet(D, "gear:" + s.id); if (n > c) ge += GEAR_TIERS[n].price - gearRefund(c); if (n === GEAR_MAX) for (let k = +l["plus:" + s.id] + 1; k <= +simGet(D, "plus:" + s.id); k++) ge += plusCost(k); }
  for (const id of ["erfahrung", "luecke"]) pk += perkDef(id).tiers.slice(+l["perk:" + id], +simGet(D, "perk:" + id)).reduce((a, x) => a + x[1], 0);
  P.push(["Plätze", sl], ["Ausrüstung", ge], ["Vorteile", pk]); const days = Math.max(0, Math.floor((E.t - Date.now()) / DAY)), day = dayGold();
  return { list: P.filter(x => x[1] > 0), sum: P.reduce((a, x) => a + x[1], 0), have: goldBalance(), days, day, then: goldBalance() + days * day };
}
function simGoldHtml(D, E) {
  if (!goldCfg().on) return ""; const G = simGold(D, E); if (!G.sum) return `<span class="small muted">Diese Simulation braucht kein zusätzliches Gold.</span>`;
  const row = (a, b, st) => `<div style="display:flex;justify-content:space-between;gap:10px${st || ""}"><span>${a}</span><span class="num" style="white-space:nowrap">${b}</span></div>`, ok = G.then >= G.sum;
  return `<div style="display:grid;gap:6px">${G.list.map(x => row(x[0], fmt(x[1]))).join("")}${row("<b>Zusammen</b>", `<b>${fmt(G.sum)}</b>`, ";border-top:1px solid var(--line);padding-top:6px")}${row("Heute vorhanden", fmt(G.have), ";color:var(--muted)")}${G.days ? row(`Bis dahin bei ≈ ${fmt(G.day)} pro Tag`, `≈ ${fmt(G.then)}`, ";color:var(--muted)") : ""}</div>
    <span class="small" style="color:var(--${ok ? "ok" : "warn"})">${ok ? "Das Gold reicht, wenn du sonst nichts ausgibst." : `Es ${G.days ? `fehlen am Ende ≈ ${fmt(G.sum - G.then)}` : `fehlen ${fmt(G.sum - G.then)}`} Gold. Gerechnet wird trotzdem.`}</span>`;
}
const simPtTot = P => `${fmt(P.used)} von ${fmt(P.total)} vergeben`;
const simPtAb = (P, ab) => `${fmt(P.spent[ab])} von ${fmt(P.own[ab])} Punkten${P.spent[ab] > P.own[ab] ? ` · ${fmt(P.spent[ab] - P.own[ab])} aus Topf/Umtausch` : ""}`;
function simPtsHtml(P) {
  const nw = skPoints().total, a = `<span class="small muted">Mit diesen Werten hättest du ${fmt(P.total)} Punkte (heute ${fmt(nw)}), davon ${fmt(P.pool)} im freien Topf${P.ba ? ` (${fmt(P.ba)} vom ★ Bonus-Attribut)` : ""}.</span>`;
  const b = P.miss ? `<b class="small" style="color:var(--warn)">Dafür fehlen dir ${fmt(P.miss)} Punkte. Gerechnet wird trotzdem.</b>` : P.conv ? `<span class="small" style="color:var(--gold)">Geht auf: ${fmt(P.fromPool)} aus dem Topf, ${fmt(P.conv)} über Umtausch 2 : 1.</span>` : P.need ? `<span class="small" style="color:var(--ok)">Geht auf: ${fmt(P.need)} aus dem freien Topf.</span>` : `<span class="small" style="color:var(--ok)">Geht auf.</span>`;
  return `<div style="display:grid;gap:4px">${a}${b}</div>`;
}
/* 3.176 (Pauls Wunsch): Was bringt jedes Ausrüstungsteil und jeder Kampfvorteil? Gleiche Rechnung wie in der Waffenkammer (gearOdds): 24 gleich starke
   Gegner × 300 Kämpfe mit gleichem Zufall, Attribut-Teile ⅔ Rundenkampf + ⅓ Rivalen-Formel, Rüstung und Waffe voll. Vergleich immer mit leerem Platz,
   damit alle Stufen nebeneinander lesbar sind. Im Hintergrund gerechnet und je Kampfprofil gespeichert. */
const simFxMem = new Map(); let simFxQ = [], simFxJob = 0;
const simFxKey = F => JSON.stringify([F.vec.map(x => Math.round(x * 10)), F.gs]);
function simFxPut(k, v) { simFxMem.set(k, v); while (simFxMem.size > 400) simFxMem.delete(simFxMem.keys().next().value); return v; }
/* Stufen eines Platzes: Name, Farbe, Änderung an den Eingaben, gewählt? */
function simFxOpts(D, k) {
  const [kind, id] = k.split(":"), cur = +simGet(D, k);
  if (kind === "perk") return perkDef(id).tiers.map((x, i) => ({ n: `Stufe ${i + 1}`, ov: { [k]: i + 1 }, on: cur === i + 1 }));
  const pk = "plus:" + id, pl = cur === GEAR_MAX ? +simGet(D, pk) || 0 : 0, o = GEAR_TIERS.map((g, i) => ({ n: g.name + (i === GEAR_MAX && pl ? ` ✦${pl}` : ""), c: g.color, ov: { [k]: i, [pk]: i === GEAR_MAX ? pl : 0 }, on: cur === i, b: g.b + (i === GEAR_MAX ? pl : 0) }));
  if (cur === GEAR_MAX) o.push({ n: `✦${pl + 1}`, c: GEAR_TIERS[GEAR_MAX].color, ov: { [k]: GEAR_MAX, [pk]: pl + 1 }, on: false });
  return o;
}
function simFxTxt(D, E, k) {
  const [kind, id] = k.split(":"), w = ov => simFight(Object.assign({}, D, { ov: Object.assign({}, D.ov, ov) }), E.attrs), F0 = w({ [k]: kind === "perk" ? 0 : -1 }), K0 = duelF(F0.vec), k0 = simFxKey(F0), o = simFxOpts(D, k), s = kind === "gear" ? gearSlot(id) : null; let wait = false;
  for (const x of o) { x.F = w(x.ov); x.dK = duelF(x.F.vec) - K0; const key = k0 + simFxKey(x.F); x.v = simFxMem.get(key);
    if (x.v == null) { wait = true; if (!simFxQ.some(q => q.key === key)) simFxQ.push({ key, k, k0, F0, K0, F: x.F, dK: x.dK }); } }
  if (wait) { clearTimeout(simFxJob); simFxJob = setTimeout(simFxStep, 60); }
  const on = o.find(x => x.on), kw = x => `≈ ${mbSg(x.dK, fmt1)} Kampfwert`, low = (o[0].F.low || "");
  const what = kind === "perk" ? (id === "luecke" ? `Hebt dein schwächstes Attribut${low ? ` (${low})` : ""}` : "Hebt alle fünf Attribute") + (on ? ` · ${kw(on)}` : "")
    : gearFx(id) ? (on ? `${on.n}: ${gearFxTxt(id, on.b)}` : id === "waffe" ? "Mehr Schaden bei jedem Treffer" : "Mehr Lebenspunkte") : on ? `${on.n}: ${s.ab} +${on.b} ${kw(on)}` : `Hebt ${s.ab} (${esc(duelRole(s.ab))})`;
  return `${what}<br>${wait ? "Siegchance wird berechnet …" : `Siegchance: ${o.map(x => `<span style="white-space:nowrap">${x.on ? `<b style="color:${x.c || "var(--ink)"}">${x.n}</b>` : x.n} <b style="color:var(--ok)">${mbSg(Math.round(x.v * 10) / 10, fmt1)}</b></span>`).join(" · ")}`}`;
}
function simFxStep() {
  if (UI.tab !== "sim") { simFxQ = []; return; }
  const t0 = performance.now(), done = new Set();
  while (simFxQ.length && performance.now() - t0 < 25) {
    const q = simFxQ.shift(), op = gearOpps(q.K0); let p0 = simFxMem.get(q.k0); if (p0 == null) p0 = simFxPut(q.k0, gearCh(q.F0.vec, q.F0.gs, op));
    const d = gearCh(q.F.vec, q.F.gs, op) - p0; simFxPut(q.key, Math.abs(q.dK) < 1e-9 ? d : (1 - TOUR.mix) * d + TOUR.mix * (tourPhi(q.dK / TOUR.npcSd) - 0.5) * 100);
    if (!simFxQ.some(x => x.k === q.k)) done.add(q.k);
  }
  if (done.size) { const D = simD(), E = simEval(D); for (const el of document.querySelectorAll('[id^="so-e-"]')) if (el.textContent.includes("wird berechnet")) el.innerHTML = simFxTxt(D, E, el.id.slice(5)); }   // alle offenen: zwei Plätze können sich eine Rechnung teilen
  if (simFxQ.length) { clearTimeout(simFxJob); simFxJob = setTimeout(simFxStep, 15); }
}
/* 3.157 (Pauls Wunsch): Was bringt jeder Rang? Siegchance im engen Kampf (gleich starker Gegner, echte Rivalen-Profile) mit deinem
   simulierten Profil, die Fähigkeit allein auf vollem Platz mit voller Ladung, gezählt wie im Kampf (SK_W). Im Hintergrund gerechnet. */
let simSkMem = { k: "", v: {} }, simSkQ = [], simSkJob = 0;
function simSkGet(E, d, r) {
  if (!r) return 0; const k = E.vec.map(x => Math.round(x * 10)).join(","); if (simSkMem.k !== k) { simSkMem = { k, v: {} }; simSkQ = []; }
  const key = d.id + "|" + r; if (simSkMem.v[key] != null) return simSkMem.v[key];
  if (!simSkQ.some(x => x[1] === key)) simSkQ.push([E.vec.slice(), key, d, r]);
  clearTimeout(simSkJob); simSkJob = setTimeout(simSkStep, 30); return null;
}
function simSkStep() {
  const t0 = performance.now();
  while (simSkQ.length && performance.now() - t0 < 25) {
    const [A, key, d, r] = simSkQ.shift(), k = A.map(x => Math.round(x * 10)).join(","); if (simSkMem.k !== k) continue;
    if (simSkMem.v.base == null) simSkMem.v.base = skRefChance(A, 0, null);
    simSkMem.v[key] = skRefChance(A, 0, skMix([[d, r, 1]], A)) - simSkMem.v.base;
    const el = document.getElementById("so-g-" + d.id); if (el && UI.tab === "sim") el.innerHTML = simSkGainTxt(d, +simGet(simD(), "rk:" + d.id) || 0);
  }
  if (simSkQ.length) simSkJob = setTimeout(simSkStep, 15);
}
const simSkPp = x => `${x >= 0 ? "+" : "−"}${fmt(Math.abs(Math.round(x * 100)))}`;
function simSkGainTxt(d, r) {
  const v = simSkMem.v, cur = r ? v[d.id + "|" + r] : 0, nx = r < SK_MAXR ? v[d.id + "|" + (r + 1)] : undefined;
  if ((r && cur == null) || (r < SK_MAXR && nx == null)) return "Siegchance wird berechnet …";
  return `Siegchance enger Kampf: ${r ? `Rang ${r} ${simSkPp(cur)}` : ""}${r < SK_MAXR ? `${r ? " · " : ""}Rang ${r + 1} ${simSkPp(nx)}${r ? ` (${simSkPp((Math.round(nx * 100) - Math.round(cur * 100)) / 100)})` : ""}` : ""}`;
}
function simRkTxt(D, E, d) { const r = +simGet(D, "rk:" + d.id), n = simLive()["rk:" + d.id], slot = [0, 1, 2, 3, 4].findIndex(i => simGet(D, "ac:" + i) === d.id && +simGet(D, "sl:" + i));
  simSkGet(E, d, r); if (r < SK_MAXR) simSkGet(E, d, r + 1);
  return `${r ? esc(skTxt(d, skP(d, r, E.vec))) : "nicht gelernt"}${r < SK_MAXR ? ` · nächster Rang ${SK_COST[r + 1] - SK_COST[r]}\u00a0P` : ""}${n !== r ? ` · heute Rang ${n}` : ""}${slot >= 0 ? ` · Platz ${slot + 1}` : r ? ` · <span style="color:var(--gold)">nicht aktiv</span>` : ""}<br><span id="so-g-${d.id}" style="color:var(--ok)">${simSkGainTxt(d, r)}</span>`; }
function simSlotTxt(D, E, i, nx) { const T = simPoints(D, E).total, up = +simGet(D, "sl:" + i) > simLive()["sl:" + i]; return up ? `Braucht ${fmt(nx[2])} verdiente Punkte${T >= nx[2] ? " ✓" : ` (hier ${fmt(T)})`} und ${fmt(SK_SLOTS[i].slice(simLive()["sl:" + i], +simGet(D, "sl:" + i)).reduce((a, s) => a + s[1], 0))} Gold.` : ""; }

const SIM_F = [["nah", "In deiner Nähe"], ["haupt", "Hauptfiguren"], ["alle", "Alle"]];
function simRivalList(D, E, N) { const o = RANG_SIM; RANG_SIM = simTcT(E.tc); try { return simRivalList0(D, E, N); } finally { RANG_SIM = o; } }   // 3.200: Grenzen + Zuschlag der Klasse
function simRivalList0(D, E, N) {
  const pe = simPs(E.key), pn = simPs(N.key), me = { id: "me", me: true, L: E.L, sim: 1, name: S.character.name || "Du", nick: "in der Simulation", dl: E.dl() };
  const all = RIVALS.map(r => { const L = E.rivalL(r); return { id: r[0], r, L, sim: 1, name: rivalName(r), nick: simNick(r, L), L0: N.rivalL(r), dl: simRvDl(E, r) }; }).concat([me]);
  /* 3.170: Reihenfolge und Rang nach Duelllevel; was noch rechnet, steht vorläufig nach Level (mit Klassen-Zuschlag) */
  for (const x of all) x.tcL = x.dl ?? x.L + (x.me ? 0 : E.tcT || 0);
  all.sort((a, b) => b.tcL - a.tcL); all.forEach((x, i) => x.pos = i + 1);
  const nr = simNearSet(E), busy = me.dl == null || all.some(x => !x.me && x.dl == null && nr.has(x.id));
  const q = (UI.simQ || "").trim().toLowerCase(), f = UI.simF || "nah"; let l = all;
  if (q) l = all.filter(x => !x.me && (x.name + " " + x.nick).toLowerCase().includes(q));
  else if (f === "nah") l = all.slice(Math.max(0, me.pos - 13), me.pos + 12);
  else if (f === "haupt") l = all.filter(x => x.me || isArch(x.r) || RIVAL_PATH[x.id]);
  if (!l.length) return `<div class="empty">Kein Rivale mit diesem Namen.</div>`;
  return `<div class="small muted" style="margin-bottom:8px">${busy ? "Reihenfolge nach Duelllevel wird berechnet …" : `<b style="color:var(--ink)">Platz ${me.pos} von ${all.length} nach Duelllevel</b> (heute ${rankBoard().find(x => x.me).pos})`}.${Math.abs(E.tcT) >= 0.05 ? ` Duelllevel der Gegner mit ${dlSign(E.tcT)} für die Klasse ${esc(simTcName(E.tc))}.` : ""} Antippen zeigt das simulierte Duell.</div><div class="rlist">${l.map(x => rrowHtml(x, `<span class="rlv"${x.me ? "" : ` id="sop-${x.id}"`}>${x.me ? `<b class="num">${x.dl == null ? "…" : fmt1(x.dl)}</b><span class="small muted">Duelllevel</span>` : simCellHtml(x.id, pe, pn)}</span>`).replace('data-act="duel"', 'data-act="simduel"').replace('<span class="small muted">', `<span class="small muted">${x.me ? "" : `<span class="num" style="color:var(--ink);font-weight:700">Duelllevel ${x.dl == null ? "…" : fmt1(x.dl)}</span> · `}Level ${fmt1(x.L)}${!x.me && Math.abs(x.L - x.L0) >= 0.05 ? ` (heute ${fmt1(x.L0)})` : ""} · `)).join("")}</div>`;
}
function simRivals(D, E, N) {
  return `<div class="field" style="margin-bottom:10px"><label for="si-q">Rivale suchen</label><input class="input" id="si-q" type="search" autocomplete="off" placeholder="z. B. Deku" value="${esc(UI.simQ || "")}"></div>
    <div class="chiprow" role="group" aria-label="Auswahl" style="margin-bottom:12px">${SIM_F.map(([k, l]) => `<button type="button" data-act="simf" data-id="${k}" aria-pressed="${k === (UI.simF || "nah")}">${l}</button>`).join("")}</div><div id="so-rl">${simRivalList(D, E, N)}</div>`;
}
function simSaved(D) {
  const l = simList();
  if (!l.length) return `<div class="empty">Noch nichts gespeichert. Stell unter „Eingaben“ etwas ein und tippe auf „Speichern“.</div>`;
  return `<div class="list">${l.map(x => `<div class="sheetcard" style="gap:8px;padding:12px 14px"><div><b style="overflow-wrap:anywhere">${esc(x.title)}</b>${x.id === D.id ? ` <span class="chip gold">geöffnet</span>` : ""}<div class="small muted num">Simuliert für ${esc(fmtDate(simTime(x.date)))} · gespeichert ${esc(fmtDate(x.t))}</div>${x.res ? `<div class="small num">Level <b>${fmt1(x.res.L)}</b> · ${x.res.dl != null ? `Duelllevel <b>${fmt1(x.res.dl)}</b>` : `Kampfwert <b>${fmt1(x.res.Tp)}</b>`}${x.res.n != null ? ` · Favorit gegen <b>${x.res.n}</b> von ${x.res.of}` : ""}</div>` : ""}</div>
    <div class="btnrow"><button type="button" class="btn" style="flex:1" data-act="simload" data-id="${esc(x.id)}">Laden und bearbeiten</button><button type="button" class="btn danger" data-act="simdel" data-id="${esc(x.id)}">Löschen</button></div></div>`).join("")}</div>`;
}
function viewSim() {
  const D = simD(), E = simEval(D), N = simNowE(), v = ["ein", "riv", "sav"].includes(UI.simV) ? UI.simV : "ein"; simRun();
  return `<div class="erk small muted" style="margin-bottom:12px">Hier kannst du alles ausprobieren. Dein Spielstand ändert sich dadurch nicht.</div>` + simHead(D, E, N)
    + `<div class="seg" role="group" aria-label="Simulation" style="margin-bottom:14px">${[["ein", "Eingaben"], ["riv", "Rivalen"], ["sav", `Gespeichert${(S.sims || []).length ? ` (${S.sims.length})` : ""}`]].map(([k, l]) => `<button type="button" data-act="simv" data-id="${k}" aria-pressed="${k === v}">${l}</button>`).join("")}</div>`
    + (v === "riv" ? simRivals(D, E, N) : v === "sav" ? simSaved(D) : simInputs(D, E, N));
}
/* Nur Texte und Zahlen nachziehen, damit das nächste Eingabefeld beim Tippen den Fokus behält */
function simRefresh() {
  if (UI.tab !== "sim") return; const n = document.createElement("div"); n.innerHTML = viewSim();
  for (const e of n.querySelectorAll('[id^="so-"]')) { const o = document.getElementById(e.id); if (o && o.innerHTML !== e.innerHTML) o.innerHTML = e.innerHTML; }
  for (const e of n.querySelectorAll('input[id^="si-"]')) { const o = document.getElementById(e.id); if (o && o !== document.activeElement && o.value !== e.value) o.value = e.value; }
  for (const e of n.querySelectorAll('select[id^="si-ac"]')) { const o = document.getElementById(e.id); if (o && o.innerHTML !== e.innerHTML) o.innerHTML = e.innerHTML; }
}
function simDuelTxt(r, sc, sim, d) {
  const now = Date.now(), p0 = duelSim(r, duelStats(r, now), now).p, df = Math.round((sim.p - p0) * 100), L0 = rivalLv(r, now);
  return `Heute hättest du gegen ${esc(rivalName(r))} <b class="num">${simPct(p0)} %</b>${df ? `, in der Simulation sind es ${Math.abs(df)} Prozentpunkte ${df > 0 ? "mehr" : "weniger"}` : ""}.${Math.abs(d.L - (sc.tcT || 0) - L0) >= 0.05 ? ` Sein Level: heute ${fmt1(L0)}, am ${esc(simDateTxt(sc.t))} ${fmt1(d.L - (sc.tcT || 0))}.` : ""}${Math.abs(sc.tcT || 0) >= 0.05 ? ` Gerechnet mit Klasse ${esc(simTcName(sc.tc))}: Gegner ${sc.tcT > 0 ? "+" : ""}${fmt1(sc.tcT)} Kampfwert gegenüber ihrem Level, also ${fmt1(d.L)}.` : ""}`;   // 3.159/3.169
}
/* ---------- Speichern und Laden ---------- */
function openSimSave(copy) {
  const D = simD(), old = !copy && D.id && (S.sims || []).find(x => x.id === D.id);
  openSheet(`${sheetHead(old ? "Simulation umbenennen" : copy ? "Als neue Simulation speichern" : "Simulation speichern", simDateTxt(simTime(D.date)))}<form data-form="simsave" style="display:grid;gap:14px"><div class="field"><label for="sim-title">Titel</label><input class="input" id="sim-title" maxlength="60" required placeholder="z. B. Ende 2027 mit Rang-8-Berserker" value="${esc(copy && D.title ? D.title + " (Kopie)" : D.title || "")}"></div>
    <div class="erk small muted">Gespeichert werden alle Werte, auch die unveränderten von heute. So zeigt die Simulation später noch denselben Stand.</div>
    <div class="btnrow"><button class="btn primary" type="submit" style="flex:1" data-new="${old ? "" : "1"}">Speichern</button></div></form>`, { kind: "simsave" });
}
function simSave(title, asNew) {
  const D = simD(), E = simEval(D), P = simPs(E.key), now = Date.now(), done = Object.keys(P).length >= RIVALS.length; S.sims = S.sims || [];
  const i = asNew ? -1 : S.sims.findIndex(x => x.id === D.id);
  if (i < 0 && S.sims.length >= SIM_MAX) return `Höchstens ${SIM_MAX} Simulationen. Lösch zuerst eine alte.`;
  const x = { id: i < 0 ? uid() : D.id, title, t: now, date: D.date || toDateInput(now), ov: Object.assign({}, D.ov), fix: Object.assign({}, simLive(), D.fix || {}), fixT: D.fixT || now, res: { L: E.L, Tp: E.Tp, dl: E.rate().L, n: done ? simCount(P) : null, of: RIVALS.length } };
  if (i < 0) S.sims.push(x); else S.sims[i] = x;
  Object.assign(D, { id: x.id, title, date: x.date, fix: Object.assign({}, x.fix), fixT: x.fixT, dirty: false }); simKeep(); saveState(); return null;
}
/* Laden mit Rückfrage, wenn ein Entwurf oder ungespeicherte Änderungen verloren gingen. Leere id = neue Simulation vom heutigen Stand */
function simOpen(id, force) {
  const D = simD(); if (!force && simHasDraft(D)) {
    const x = (S.sims || []).find(y => y.id === id);
    openSheet(`${sheetHead("Änderungen verwerfen?", D.title || "Neuer Entwurf")}<div class="small muted">Deine Änderungen sind noch nicht gespeichert und gehen verloren, wenn du ${x ? `„${esc(x.title)}“ lädst` : "neu anfängst"}.</div>
      <div class="btnrow" style="margin-top:12px"><button class="btn danger" style="flex:1" data-act="simforce" data-id="${esc(id)}">Verwerfen</button><button class="btn" style="flex:1" data-act="close">Weiter bearbeiten</button></div>`, { kind: "simopen" });
    render(); return;   // Auswahlfeld wieder auf den alten Stand
  }
  if (id) { if (!simLoad(id)) return; } else { SIM = Object.assign(simNew(), { own: S.createdAt }); simKeep(); }
  UI.simV = "ein"; render(); scrollTop0(); toast(id ? `„${esc(SIM.title)}“ geladen – ändern und oben speichern` : "Neue Simulation vom heutigen Stand");
}
function simLoad(id) { const x = (S.sims || []).find(y => y.id === id); if (!x) return false; SIM = Object.assign(simNew(), { own: S.createdAt, id: x.id, title: x.title, date: x.date, ov: Object.assign({}, x.ov), fix: Object.assign({}, x.fix), fixT: x.fixT }); delete SIM.ov.ba; simOldFix(SIM); simKeep(); return true; }

/* ---------- Ereignisse ---------- */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return; const a = b.dataset.act, id = b.dataset.id || ""; if (!/^sim/.test(a)) return;
  if (a === "simrival") { const r = RIVALS.find(x => x[0] === id); closeSheet(); UI.tab = "sim"; UI.simV = "riv"; UI.simQ = r ? rivalName(r) : ""; render(); scrollTop0(); return; }
  if (UI.tab !== "sim") return; if (a === "simforce") { closeSheet(); simOpen(id, true); return; } const D = simD(), done = full => { simKeep(); if (full) render(); else simRefresh(); };
  if (a === "simv") { UI.simV = id; render(); }
  else if (a === "simf") { UI.simF = id; UI.simQ = ""; render(); }
  else if (a === "simduel") openDuel(id, simEval(D));
  else if (a === "simdate") { D.date = id || null; D.dirty = true; done(true); }
  else if (a === "simstep") { const [k, s] = id.split("|"), d = simKind(k), v = simVal(D, simEval(D), k), q = d.st, n = +s > 0 ? (Math.floor(v / q + 1e-6) + 1) * q : (Math.ceil(v / q - 1e-6) - 1) * q; simSet(k, clamp(Math.round(n * 1000) / 1000, d.lo, d.hi)); done(); }
  else if (a === "simback") { if (id.startsWith("a:")) simResetAttr(id.slice(2)); else { if (D.fix) D.ov[id] = simLive()[id]; else delete D.ov[id]; if (D.ov[id] === simBase(D, id)) delete D.ov[id]; D.dirty = true; } done(/^(gear|perk|ac|sl|ba:[onrwztu])/.test(id)); }
  else if (a === "simrk") { const [k, s] = id.split("|"); simPut("rk:" + k, clamp(+simGet(D, "rk:" + k) + +s, 0, SK_MAXR)); done(); }
  else if (a === "simsk0") { for (const d of SKILLS) simPut("rk:" + d.id, 0); done(); }
  else if (a === "simsknow") { for (const d of SKILLS) simPut("rk:" + d.id, simLive()["rk:" + d.id]); done(); }
  else if (a === "simfresh") { D.fix = null; D.fixT = null; D.dirty = true; done(true); toast("Nicht geänderte Werte folgen wieder deinem aktuellen Stand."); }
  else if (a === "simclear") { if (!D.id && (Object.keys(D.ov).length || D.date) && !armed(b, "Alles auf heute?")) return; SIM = Object.assign(simNew(), { own: S.createdAt }); done(true); }
  else if (a === "simsave") openSimSave();
  else if (a === "simcopy") openSimSave(true);
  else if (a === "simupd") { const err = simSave(D.title, false); if (err) { toast(err); return; } render(); toast(`„${esc(D.title)}“ aktualisiert`); }
  else if (a === "simrevert") { if (!armed(b, "Wirklich verwerfen?")) return; if (simLoad(D.id)) { render(); toast("Zurück auf den gespeicherten Stand"); } }
  else if (a === "simload") simOpen(id);
  else if (a === "simdel") { if (!armed(b, "Wirklich löschen?")) return; S.sims = (S.sims || []).filter(x => x.id !== id); if (D.id === id) { D.id = null; D.dirty = true; simKeep(); } saveState(); render(); toast("Simulation gelöscht"); }
});
document.addEventListener("change", ev => {
  const e = ev.target; if (!e || !S || UI.tab !== "sim") return; const D = simD();
  if (e.id === "si-load") { if (e.value !== (D.id || "")) simOpen(e.value); return; }
  if (e.id === "si-date") { D.date = e.value && e.value !== toDateInput(Date.now()) ? e.value : null; D.dirty = true; simKeep(); render(); return; }
  const k = e.dataset && e.dataset.sim; if (!k) return;
  if (e.tagName === "SELECT") {
    const v = k.startsWith("ac:") || k === "ba:to" ? e.value : +e.value; if (k.startsWith("ac:") && v) for (let i = 0; i < 5; i++) if ("ac:" + i !== k && simGet(D, "ac:" + i) === v) simPut("ac:" + i, "");
    simPut(k, v); simKeep(); render(); return;
  }
  const v = simParse(k, e.value), E = simEval(D); if (!isFinite(v)) { e.value = simShow(k, simVal(D, E, k)); toast("Bitte gib eine Zahl ein."); return; }
  if (e.value !== simShow(k, simVal(D, E, k))) simSet(k, v);
  e.value = simShow(k, simVal(D, simEval(D), k)); simKeep(); simRefresh();
});
document.addEventListener("input", ev => { if (ev.target && ev.target.id === "si-q") { UI.simQ = ev.target.value; simRefresh(); } });
document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target && ev.target.dataset && ev.target.dataset.sim) ev.target.blur(); });
document.addEventListener("submit", ev => {
  const f = ev.target.closest('form[data-form="simsave"]'); if (!f) return; ev.preventDefault(); const t = $("#sim-title").value.trim(); if (!t) { toast("Bitte gib einen Titel ein."); return; }
  const err = simSave(t, !!(ev.submitter && ev.submitter.dataset.new)); if (err) { toast(err); return; } closeSheet(); render(); toast(`„${esc(t)}“ gespeichert`);
});
