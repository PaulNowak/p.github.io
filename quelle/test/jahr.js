/* ========== Jahressimulation (Test-Werkzeug, nicht Teil der App) ==========
   Spielt einen Spielstand Tag für Tag mit den echten App-Funktionen weiter: Einträge, Ticks, Turnier, Wochenduell, Raid, Truhen und Käufe.
   Der Alltag wird aus dem vorhandenen Verlauf wiederholt (gleicher Wochentag, Mengen × q). Aufruf über jahr.py.
   o = { days, q (Menge der guten Einträge), skip (Anteil ausgelassener Einträge), grow (Level pro Jahr bei Kraft/Ausdauer), save (€ pro Monat),
         raise (Gehalt pro Jahr), tier (Wochenduell 0/1/2 oder "auto"), buy (kaufen ja/nein), seed } */
const JSIM = { rows: [], fights: [], wd: [], raids: [], tours: [], buys: [], ms: [] };
function jsRnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const jsMk = () => Object.values(LOGS).reduce((a, x) => a + x.length, 0);
function jsPrep(o) {
  const now = Date.now(), T0 = dayStart(now), src = {};   // Quelltage: bis zu 9 volle Wochen vor dem Start
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && !e.his && S.tasks[e.task] && e.t < T0 && e.t >= dayAdd(T0, -63)) { const d = dayStart(e.t); (src[d] = src[d] || []).push(e); }
  const by = [[], [], [], [], [], [], []]; for (const d of Object.keys(src).map(Number)) if (src[d].length >= 5) by[wdOf(d)].push(src[d].sort((a, b) => a.t - b.t));
  return { by, rnd: jsRnd(o.seed || 1), T0 };
}
function jsTick() { UI.tab = "bonus"; UI.stack = []; render(); }
function jsOpen() { let n = 0; for (const x of rewardStats().closed.slice()) { if (openChest(x.c.id)) n++; if (n > 60) break; } return n; }
/* Käufe: erst Gold-Vorteile mit kurzer Amortisation, dann die Kampfkraft mit dem besten Preis je Wirkung; Tränke nicht */
function jsBuy(day) {
  const log = (e, n) => { if (e && typeof e === "object") JSIM.buys.push([day, n || e.name, -e.g]); return !!(e && typeof e === "object"); };
  for (let k = 0; k < 40; k++) {
    const bal = goldBalance(), L = [], x = perkStats();
    for (const p of PERKS) { if (perkL(p.id) >= p.max || !perkOpen(p)) continue; const c = perkCost(p); let mo = null; if (p.gain && !p.fight) { const v0 = perkL(p.id) ? p.tiers[perkL(p.id) - 1][0] : (Array.isArray(p.tiers[0][0]) ? [0, 0] : 0); try { mo = Math.max(0, p.gain(p.tiers[perkL(p.id)][0], x).g - (perkL(p.id) ? p.gain(v0, x).g : 0)); } catch (e) {} }
      L.push({ c, pr: mo != null ? (mo > 0 ? c / mo : 99) : p.fight ? 14 + c / 4000 : 30 + c / 1000, f: () => learnPerk(p.id) }); }
    for (const g of GEAR_SLOTS) { const t = gearTier(g.id) + 1; if (t < GEAR_TIERS.length && tierOpen(GEAR_TIERS[t].need)) { const c = GEAR_TIERS[t].price - gearRefund(gearTier(g.id)); L.push({ c, pr: 7 + c / 2500, f: () => buyGear(g.id, t) }); } else if (gearTier(g.id) === GEAR_MAX) { const c = plusCost(gearPlus(g.id) + 1); L.push({ c, pr: 25 + c / 4000, f: () => buyPlus(g.id) }); } }
    for (let i = 1; i < 5; i++) { const nx = skSlotNext(i); if (nx && (i === 1 || S.sk.slot[i - 1]) && skPoints().total >= nx[2]) L.push({ c: nx[1], pr: 5 + nx[1] / 3500, f: () => skBuySlot(i) }); }
    if (typeof baOn === "function" && baOn()) { const n = baNext(); for (const q of ["r", "w"]) if (n[q] && n[q].ok && n[q].gain > 0.05) L.push({ c: n[q].price, pr: 9 + n[q].price / 1500 / n[q].gain, f: () => baBuy(q) }); }
    L.sort((a, b) => a.pr - b.pr);
    if (!L.length) { JSIM.empty = JSIM.empty ?? day; return; }
    if (L[0].c > bal) { JSIM.next = [L[0].c, day]; return; }   // auf das Wichtigste sparen
    if (!log(L[0].f())) return;
  }
}
function jsSkills() {   // Punkte ausgeben: vorhandene Fähigkeiten reihum, dann neue passend zum stärksten Topf
  for (let k = 0; k < 30; k++) { const P = skPoints(); if (P.poolFree >= 1) { const top = SK_AB.slice().sort((a, b) => P.free[b] - P.free[a])[0]; skFlexGive(top, Math.floor(P.poolFree)); }
    const Q = skPoints(), own = Object.keys(S.sk.rk).filter(id => S.sk.rk[id] > 0), can = id => { const r = skRank(id), d = skDef(id); return r < SK_MAXR && SK_COST[r + 1] - SK_COST[r] <= Q.free[d.ab]; };
    const act = S.sk.act.filter(Boolean), c = act.filter(can)[0] || own.filter(can)[0] || (own.length < 6 ? SKILLS.map(s => s.id).filter(id => !own.includes(id) && can(id))[0] : null); if (!c || skBuyRank(c)) break; }
  S.sk.slot.forEach((s, i) => { if (s && !S.sk.act[i]) { const f = Object.keys(S.sk.rk).filter(id => skRank(id) && !S.sk.act.includes(id)).sort((a, b) => skRank(b) - skRank(a))[0]; if (f) skAssign(i, f); } });
}
function jsDay(k, o, P) {
  const d0 = dayAdd(P.T0, k), wd = wdOf(d0), pool = P.by[wd].length ? P.by[wd] : P.by.flat(), src = pool[Math.floor(P.rnd() * pool.length)] || [], q = typeof o.q === "function" ? o.q(k) : o.q, r = P.rnd;
  __clk(d0 + 5.5 * 3600e3); jsTick();
  const bad = new Set((S.nodes.ghClean1.srcParts || []).flat().concat(S.nodes.ghKoffe1.src || [])), once = new Set([...(S.nodes.ghBettZt.src || []), ...(S.nodes.ghMahlz1.src || [])]);
  const merged = []; for (const e of src) { const m = merged.find(x => x.task === e.task && x.mg === e.mg && !bad.has(e.task) && !once.has(e.task) && !S.tasks[e.task].ord); if (m) { m.a += e.a; m.t = Math.max(m.t, e.t); } else merged.push({ task: e.task, a: e.a, t: e.t, mg: e.mg, run: e.run }); }
  let ms = 0, n = 0;
  for (const e of merged.filter(x => !S.tasks[x.task].ord).sort((a, b) => a.t - b.t)) {
    if (!once.has(e.task) && !bad.has(e.task) && r() < (o.skip || 0)) continue;
    const t = d0 + (e.t - dayStart(e.t)), st = S.tasks[e.task].step || 1, a = once.has(e.task) || bad.has(e.task) || S.tasks[e.task].unit === "Mal" ? e.a : Math.max(st >= 1 ? 1 : st, Math.round(e.a * q * (0.9 + 0.2 * r()) * 4) / 4);
    __clk(t); if (e.mg) S.setMode = { d: d0, g: e.mg }; if (e.run) S.zoneMode = { d: d0, run: true, hi: false };
    const t0 = performance.now(); logTask(e.task, a); ms += performance.now() - t0; n++; }
  /* Haus: fällige Aufgaben nach Dringlichkeit, so viele wie Zeit da ist (o.haus Minuten am Tag) */
  __clk(d0 + 18.7 * 3600e3); let min = o.haus * (0.6 + 0.8 * r()); const due = ordTasks().filter(t => ordActive(t.ord, Date.now())).map(t => [t, jsDue(t)]).filter(x => x[1] >= 0.9).sort((a, b) => b[1] * b[0].ord.w - a[1] * a[0].ord.w);
  for (const [t] of due) { if (min < t.ord.min * 0.5) continue; min -= t.ord.min; const t0 = performance.now(); logTask(t.id, 1); ms += performance.now() - t0; n++; }
  if (n) JSIM.ms.push([k, ms / n, jsMk()]);
  /* Tests alle 28 Tage, Finanzen monatlich */
  if (k % 28 === 14) for (const [id, best] of P.tests) { const nd = S.nodes[id]; if (!nd) continue; const per = (nd.goal - nd.ref) / 70, v = best + per * o.grow * k / 365 * (0.85 + 0.3 * r()), st = nd.unit === "kg" ? 2.5 : 1, low = nd.goal < nd.ref; __clk(d0 + 17 * 3600e3); setValue(id, low ? Math.round(v) : Math.floor(v / st) * st); }
  if (new Date(d0).getDate() === 1 && S.fin) { S.fin.ruecklagen = (+S.fin.ruecklagen || 0) + o.save; if (new Date(d0).getMonth() === 3) S.fin.brutto = Math.round((+S.fin.brutto || 0) * (1 + o.raise)); touch(); saveState(); }
  /* Wochenduell und Raid-Wahl am Montag */
  __clk(d0 + 20 * 3600e3); wdTick(); raidTick();
  const c = wdState().cur; if (c && !c.offers && Date.now() <= wdDeadline(c.ws)) { const O = wdMakeOffers(c.ws); Object.assign(c, { offers: O.offers, W0: Math.round(O.W * 1000) / 1000, WG: Math.round(O.WG * 1000) / 1000, v: 4 }); }
  if (c && c.offers && !c.pick && c.offers.length) c.pick = Object.assign({}, c.offers.find(x => x.tier === o.tier) || c.offers[0]);
  const R = raidState().cur; if (R && !R.res && Date.now() < raidPickEnd(R)) { const M = raidMon(R.id); R.team = raidCaught().filter(m => m.id !== R.id).sort((a, z) => raidBuddyEff(z.id, M) - raidBuddyEff(a.id, M) || z.st - a.st).slice(0, RAID.team).map(m => m.id); R.prize = "gold"; if (window.JHARD) R.hard = true; }
  /* Einsatz: Angreifer zuerst, Beschützer und Störer, wenn der Tag es braucht */
  if (R && !R.res) { const c = raidCalc(R), t = c.today, U = R.use = R.use || {}; if (t && !U[t.i]) { const fr = raidTeam(R).filter(id => Object.values(U).filter(x => x === id).length < raidUses(id)), w = t.ll ? "b" : t.he ? "s" : "a", id = fr.find(x => raidRole(x) === w); if (id) { U[t.i] = id; (R.uf = R.uf || {})[t.i] = raidUseF(id); touch(); } } }
  __clk(d0 + 21.6 * 3600e3); jsTick(); jsOpen(); if (o.buy && k % 3 === 0) { jsBuy(k); jsSkills(); const r = raidCaught().filter(m => pkTr(m.id) < 3)[0]; if (r && goldBalance() > 2 * PK_TRAIN[pkTr(r.id)] + 5000) pkTrain(r.id); }
  if (S.relic && S.relic.pend && S.relic.pend.length && typeof relTake === "function") try { relTake(S.relic.pend[0].ids ? S.relic.pend[0].ids[0] : S.relic.pend[0]); } catch (e) {}
  if (k % 7 === 6 || k === 0) { const m = model(), sc = tourScore(d0, Date.now()); JSIM.rows.push({ k, d: toDateInput(d0), L: r1(m.level), at: sysStats().map(x => [x.ab, r1(x.L)]), ref: r1(archRef(Date.now())), W: r3(tourWAt(Date.now()).W), s: r3(sc.s), g: r3(sc.g), tr: r3(sc.tr), ha: r3(sc.ha), bal: goldBalance(), day: r1(rewardStats().avgDay), sk: skPoints().total, n: jsMk() }); }
}
function jsDue(t) { const o = t.ord; let last = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.task === t.id && e.t > last) last = e.t; return (Date.now() - (last || o.s || 0)) / (o.d / ordGoal(o) * DAY); }
function jsRun(o, from, to) {   // in Abschnitten aufrufbar
  if (from === 0) { JSIM.P = jsPrep(o); JSIM.o = o; JSIM.P.tests = Object.values(S.nodes).filter(n => n.kind === "wert" && n.hist && n.hist.length && /^(kg|s|Schläge)/.test(n.unit || "")).map(n => [n.id, n.cur]); JSIM.b0 = goldBalance(); JSIM.t0 = Date.now(); JSIM.ids = new Set(Object.values(LOGS).flat().map(e => e.id)); }
  for (let k = from; k < to; k++) jsDay(k, o, JSIM.P);
}
/* Auswertung: Gold nach Quelle, Kämpfe, Raids */
function jsReport() {
  const G = {}, add = (q, g) => { if (g) G[q] = (G[q] || 0) + g; }, t0 = JSIM.t0; const spend = {};
  const why = w => /Raid/.test(w) ? "Truhe Raid" : /Wochenduell/.test(w) ? "Truhe Wochenduell" : /Turnier|Überrasch/.test(w) ? "Truhe Turnier" : /Fund/.test(w) ? "Zufallsfund" : /Rekord/.test(w) ? "Truhe Rekord" : /Abzeichen/.test(w) ? "Truhe Abzeichen" : /Quest|Tor|Prüfung|Geheim/.test(w) ? "Truhe Quest/Tor" : /Perfekt|Zyklus|Haus|Blitz/.test(w) ? "Truhe Alltag" : "Truhe sonst";
  const ch = c => { if (c.open && c.ot >= t0) add(why(c.why || ""), c.g || 0); };
  for (const mk in LOGS) for (const e of LOGS[mk]) { for (const c of e.ch || []) ch(c); if (JSIM.ids.has(e.id) || !e.g) continue;
    if (e.g < 0) { const n = e.k === "gear" ? "Ausrüstung" : e.k === "perk" ? "Vorteile" : e.k === "skslot" ? "Fähigkeits-Plätze" : e.k === "ba" ? "Bonus-Attribut" : e.k === "pktrain" ? "Pokémon-Training" : e.k; spend[n] = (spend[n] || 0) - e.g; continue; }
    if (e.k === "task") add(S.tasks[e.task] && S.tasks[e.task].ord ? "Haus-Aufgaben" : e.task === WORK_TASK || e.task === DEV.task ? "Arbeit" : "Gesundheit & Training", e.g);
    else if (e.k === "bonus") add("Tagesziele", e.g); else if (e.raid) add("Raid", e.g); else if (e.wd) add("Wochenduell", e.g); else if (e.k === "tour") add(e.fin ? "Turnier Endplatz" : "Turnier Siege", e.g); else if (e.k === "wert") add("Messwerte", e.g); else add(e.k, e.g); }
  for (const c of S.ch || []) ch(c);
  return { G, spend, rows: JSIM.rows, buys: JSIM.buys, empty: JSIM.empty ?? null, next: JSIM.next || null, ms: JSIM.ms.filter((x, i, A) => i % 30 === 0 || i === A.length - 1), kb: { logs: Math.round(JSON.stringify(LOGS).length / 1024), S: Math.round(JSON.stringify(S).length / 1024) }, b0: JSIM.b0, bal: goldBalance(),
    tours: (S.tourLog || []).filter(x => x.start >= t0 - 31 * DAY).map(x => [toDateInput(x.start), x.place, x.w, x.W]).concat(S.tour ? [[toDateInput(S.tour.start), S.tour.place || null, null, null]] : []), cls: tourClsNext().name,
    wd: wdState().hist.concat(wdState().cur || []).filter(x => x.ws >= t0 - 7 * DAY && x.res).map(x => ({ d: toDateInput(x.ws), tier: x.pick.tier, p0: r3(x.pick.p0), p: x.res.p, W: x.res.W, W0: x.W0, win: x.res.win, g: x.res.g || 0, off: x.offers.map(z => [z.tier, r3(z.p0), r3(z.pG)]) })),
    raids: raidState().hist.concat(raidState().cur || []).filter(x => x.ws >= t0 - 7 * DAY && x.res).map(x => ({ d: toDateInput(x.ws), id: x.id, st: x.star, B: x.B, ref: x.ref, win: x.res.win, hp: x.res.hp, lives: x.res.lives, day: x.res.day, dl: Object.values(x.dl || {}), g: x.res.g, ca: x.res.caught, lock: x.lock })), caught: raidCaught().length };
}
