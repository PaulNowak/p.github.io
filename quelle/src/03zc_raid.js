/* ========== 3.204 Raid-Boss (Pauls Wunsch, 28.12.2026) ==========
   Seltenes Ereignis neben Turnier und Wochenduell: Jede 4. Woche (ab Montag 04.01.2027) greift eine Legende an. Der Raid belohnt Beständigkeit
   statt einzelner Kämpfe, und – Pauls Vorgabe – „es soll nicht viel geschenkt geben und harter Einsatz belohnt werden“.
   3.209 (Pauls Wunsch „nicht nur von der Form abhängen, sondern generell auch von meinem Duelllevel – richtig mit Fähigkeiten angreifen,
   sodass ich motiviert bin, allgemein aufzuleveln“): Jeden Tag greifst du mit deinem Duelllevel des Tages an –
   Kampfwert (Attribute, Ausrüstung) mit der Tageswertung als Form, dazu Fähigkeiten, Waffe, Rüstung, Relikte und die Tränke des Tages.
   - Boss: 100 % Lebenspunkte, 7 Tage (Montag bis Sonntag), Stärke B (ein Duelllevel). Greifst du mit Duelllevel B an, verliert er ein Siebtel;
     je Duelllevel mehr oder weniger 1/15 davon (höchstens das 1,5-Fache, unter B − 15 kein Schaden). Ein Punkt Duelllevel = ≈ 0,95 % Schaden am Tag.
   - Stärke des ersten Raids = dein Duelllevel bei deiner Form der 28 Tage davor + 6 Punkte (eine bessere Woche als sonst). Danach ist sie fest:
     Sieg → nächster Raid +2, Niederlage → −1. Wer wächst (Level, Fähigkeiten, Ausrüstung, Relikte), macht mehr Schaden.
   - Unter 40 % Tageswertung heilt der Boss 5 % und du verlierst eines von drei Leben. Ohne Leben ist der Raid verloren.
   - Jeder Boss hat eine Eigenheit (RAID_BOSS). Sieg: 3 Ø-Tage Gold + ½ je übrigem Leben, legendäre Truhe, Eintrag in der Ruhmeshalle. Niederlage: nichts.
   - Abgeschlossene Tage werden mit ihrem Duelllevel festgehalten (R.dl), damit spätere Änderungen sie nicht verschieben. */
/* 3.211 (Pauls Wunsch „optional als Hauptbelohnung einen Fähigkeitspunkt erkämpfen“): Bis Dienstag 23:59 wählbar – Gold (wie bisher) oder
   1 Fähigkeitspunkt in den freien Topf, 2 ohne verlorenes Leben. Truhe und Ruhmeshalle gibt es bei beiden. Kleiner als ein Turniersieg (+10),
   weil ein Raid viel leichter zu gewinnen ist: 3–4,5 Ø-Tage Gold ≈ 1,5–2,5 Punkte zum Neuverteilen (300 Gold je Punkt). */
const RAID = { every: 4, lives: 3, bad: 0.4, heal: 5, band: 15, maxDay: 1.5, gold: 3, lifeGold: 0.5, ref: 28, over: 0.06, win: 2, lose: 1, sk: 1, skPerfect: 2 };
const raidPickEnd = R => dayAdd(R.ws, 2) + DAY - 1;   // Dienstag 23:59
const raidSkPts = () => (S && S.raid && S.raid.skp) || 0;
const RAID_FIRST = () => RAID.first || weekStart(new Date(2027, 0, 4, 12).getTime());
/* Eigenheiten: m(i, dl, req) = Faktor auf den Schaden des Tages i (0 = Montag), h = Faktor aufs Heilen, hp = Lebenspunkte, up(i) = Stärke-Zuschlag */
const RAID_BOSS = [
  { id: "rv57", tr: "Lernt dazu", tx: "Meruem passt sich an: Er wird jeden Tag um 1 Duelllevel stärker.", up: i => i },
  { id: "rv52", tr: "Unendlichkeit", tx: "Gojō lässt nur volle Treffer durch: Tage unter seiner Stärke machen halben Schaden.", m: (i, dl, req) => dl < req ? 0.5 : 1 },
  { id: "rv95", tr: "Wachsender Zorn", tx: "Broly heilt an schwachen Tagen doppelt (10 %), aber Tage mit 3 Duelllevel über seiner Stärke treffen ×1,3. Steht er am Sonntag noch, ist er zum Legendären Super-Saiyajin erwacht – du musst ihn bis Samstag besiegen.", days: 6, h: 2, m: (i, dl, req) => dl >= req + 3 ? 1.3 : 1 },
  { id: "rv01", tr: "Kyōka Suigetsu", tx: "Aizens Illusion: Dein schwächster Tag der Woche zählt nicht.", ill: true },
  { id: "rv04", tr: "Sonnenstand", tx: "Escanor ist zur Wochenmitte am stärksten: Mittwoch und Donnerstag machen halben Schaden, das Wochenende ×1,25.", m: i => i === 2 || i === 3 ? 0.5 : i >= 5 ? 1.25 : 1 },
  { id: "rv53", tr: "Der Oger", tx: "Yujiro bestraft Schwäche: Unter 50 % Tageswertung heilt er schon 5 %, unter 40 % doppelt.", bad2: 0.5, h: 2 },
  { id: "rv59", tr: "Plus Ultra", tx: "All Might hält länger durch: 115 % Lebenspunkte, dafür heilt er nie.", hp: 115, h: 0 },
  { id: "rv02", tr: "Vorbereitung", tx: "Urahara hat alles vorbereitet: Montag und Dienstag machen halben Schaden, ab Freitag ×1,25.", m: i => i <= 1 ? 0.5 : i >= 4 ? 1.25 : 1 }
];
const raidIdx = ws => { const f = RAID_FIRST(), k = Math.round((ws - f) / (7 * DAY)); return k >= 0 && k % RAID.every === 0 ? k / RAID.every : null; };
const raidBoss = i => RAID_BOSS[((i % RAID_BOSS.length) + RAID_BOSS.length) % RAID_BOSS.length];
function raidState() { if (!S.raid) S.raid = { cur: null, hist: [], won: {} }; return S.raid; }
/* Ø-Tageswertung der 28 Tage vor dem Raid */
function raidRef(ws) { const ds = []; for (let k = RAID.ref; k >= 1; k--) ds.push(dayAdd(ws, -k)); const ss = wdDaysS(ds); return ss.reduce((a, b) => a + b, 0) / ss.length; }
/* Duelllevel eines Raid-Tages: Tageswertung als Form, Tränke des Tages (Elixier, Konzentration), Fähigkeiten (mit Trank der Meisterschaft), Ausrüstung, Relikte */
const raidDlMem = {};
function raidDayDL(s, t) {
  const bo = typeof tourBoosts === "function" ? tourBoosts(t, false, "raid") : { gap: 0, dT: 0 }, KW = duelF(tourMyVec()), Tp = tourTp(KW, tourWb(clamp(s, 0, 1), bo.gap), bo.dT);
  const k = `${ver}|${r1(Tp)}|${dayStart(t)}`; if (raidDlMem[k] != null) return raidDlMem[k];
  return raidDlMem[k] = tourMyDl(Tp, t);
}
/* Stärke des ersten Raids: dein Duelllevel bei deiner Form der 28 Tage davor + 6 Punkte */
function raidStartB(ref, now = Date.now()) { const KW = duelF(tourMyVec()); return tourMyDl(tourTp(KW, clamp(ref + RAID.over, 0.5, 0.95), 0), now); }
const raidPot = d => { const p = ((S && S.potions) || []).find(x => x.day === d), D = p && POTIONS.find(x => x.id === p.id); return D && !D.ko ? D : null; };
/* Stand des Raids bis now: Tage werden um Mitternacht abgerechnet; „today“ zeigt, was der laufende Tag brächte */
function raidCalc(R, now = Date.now()) {
  const B = raidBoss(R.idx), hp0 = B.hp || 100, ds = [];
  for (let i = 0; i < 7; i++) { const d = dayAdd(R.ws, i); if (dayAdd(d, 1) <= now) ds.push(d); }
  const ss = wdDaysS(ds), req = i => (R.B || 0) + (B.up ? B.up(i) : 0); R.dl = R.dl || {};
  const dmgOf = (i, dl) => 100 / 7 * clamp((dl - (req(i) - RAID.band)) / RAID.band, 0, RAID.maxDay) * (B.m ? B.m(i, dl, req(i)) : 1);
  const healOf = s => { const hf = B.h != null ? B.h : 1; if (s < RAID.bad) return RAID.heal * hf; if (B.bad2 && s < B.bad2) return RAID.heal; return 0; };
  const dls = ss.map((s, i) => { if (R.dl[i] != null) return R.dl[i]; const v = raidDayDL(s, dayAdd(ds[i], 1) - 1); R.dl[i] = r1(v); return v; });
  let hp = hp0, lives = RAID.lives, won = null, lost = null; const days = [];
  const dms = dls.map((dl, i) => dmgOf(i, dl)), ill = B.ill && dms.length ? dms.indexOf(Math.min(...dms)) : -1;
  const maxD = B.days || 7;   // 3.213: Broly muss in den ersten 6 Tagen fallen
  ss.forEach((s, i) => { if (won != null || lost != null || i >= maxD) return;
    const dm = i === ill ? 0 : dms[i], he = healOf(s); if (s < RAID.bad) lives--;
    hp = clamp(hp - dm + he, 0, hp0); days.push({ i, s, dl: dls[i], dm, he, ill: i === ill, pot: raidPot(ds[i]) ? 1 : 0 });
    if (hp <= 0.0001) won = i; else if (lives <= 0) lost = i; });
  if (won == null && lost == null && ss.length >= maxD) lost = maxD - 1;
  let today = null;
  if (won == null && lost == null && now < dayAdd(R.ws, maxD)) { const i = ss.length, d0 = dayAdd(R.ws, i), s = tourScore(d0, now).s, dl = raidDayDL(s, now);
    today = { i, s, dl, dm: dmgOf(i, dl), he: healOf(s), req: req(i), pot: raidPot(d0) ? 1 : 0 }; }
  return { B, hp0, hp, lives, won, lost, days, today, maxD, req: req(Math.min(maxD - 1, ss.length)), dmgOf, healOf };
}
function raidTick(now = Date.now()) {
  if (!S || !S.createdAt) return; const st = raidState(), ws = weekStart(now), idx = raidIdx(ws);
  if (st.cur && !st.cur.B && !st.cur.res) { st.cur.B = r1(st.lvl != null ? st.lvl : raidStartB(st.cur.ref || 0.6, now)); st.cur.dl = {}; touch(); }   // Raids vor 3.209
  if (st.cur && !st.cur.res) { const c = raidCalc(st.cur, now); if (c.won != null || c.lost != null) raidFinish(st.cur, c); }
  if (st.cur && st.cur.ws < ws) { st.hist.push(st.cur); st.hist = st.hist.slice(-26); st.cur = null; touch(); }
  if (!st.cur && idx != null) { const ref = raidRef(ws), B = st.lvl != null ? st.lvl : raidStartB(ref, now);
    st.cur = { ws, idx, id: raidBoss(idx).id, ref: Math.round(ref * 1000) / 1000, B: r1(B), dl: {} }; touch(); }
}
function raidFinish(R, c) {
  const st = raidState(), r = RIVALS.find(x => x[0] === R.id), nm = r ? rivalName(r) : R.id, win = c.won != null, di = win ? c.won : c.lost, t = dayAdd(R.ws, di + 1) - 1000;
  R.res = { win, day: di, hp: Math.round(c.hp * 10) / 10, lives: c.lives, t };
  st.lvl = r1((R.B || 0) + (win ? RAID.win : -RAID.lose));   // Stärke des nächsten Raids
  const e = { id: uid(), t, k: "tour", raid: true, his: true, name: "", g: 0 };
  if (win) {
    const D = Math.max(10, rewardStats().avgDay || 0); e.g = R.prize !== "sk" && goldCfg().on ? Math.round(D * (RAID.gold + RAID.lifeGold * c.lives)) : 0; R.res.g = e.g;
    if (R.prize === "sk") { const n = c.lives >= RAID.lives ? RAID.skPerfect : RAID.sk; e.g = 0; R.res.g = 0; R.res.sk = n; st.skp = (st.skp || 0) + n; }
    e.name = `Raid: ${nm} bezwungen am ${WD[di]} · ${c.lives} Leben übrig${R.res.sk ? ` · +${R.res.sk} ${R.res.sk === 1 ? "Fähigkeitspunkt" : "Fähigkeitspunkte"}` : ""}`;
    addChest(S, 4, `Raid: ${nm} bezwungen`); st.won[R.id] = (st.won[R.id] || 0) + 1;
  } else e.name = `Raid: ${nm} ${c.lives > 0 && c.B.days ? "ist am Sonntag zum Legendären Super-Saiyajin erwacht" : "ist entkommen"} (noch ${fmt(c.hp)} % Lebenspunkte${c.lives <= 0 ? ", keine Leben mehr" : ""})`;
  const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk); touch();
  setTimeout(() => toast(win ? `🐉 <b>${esc(nm)} bezwungen!</b>${e.g ? ` +${fmt(e.g)} Gold ·` : ""}${R.res.sk ? ` ✨ +${R.res.sk} ${R.res.sk === 1 ? "Fähigkeitspunkt" : "Fähigkeitspunkte"} im freien Topf ·` : ""} Legendäre Truhe · Ruhmeshalle · der nächste Boss ist ${RAID.win} Duelllevel stärker` : `🐉 ${esc(nm)} ist entkommen – noch ${fmt(c.hp)} % Lebenspunkte. Der nächste Boss ist ${RAID.lose} Duelllevel schwächer.`), 1200);
}
function raidCardHtml() {
  if (!S || !S.createdAt) return ""; let st;
  try { raidTick(); st = raidState(); } catch (e) { console.error(e); return ""; }
  const now = Date.now(), ws = weekStart(now), R = st.cur;
  if (!R) {   // Vorschau in der Woche davor
    const nx = dayAdd(ws, 7), i = raidIdx(nx); if (i == null) return ""; const B = raidBoss(i), r = RIVALS.find(x => x[0] === B.id); if (!r) return "";
    return `<section class="sheetcard" style="gap:6px"><div class="eyebrow">🐉 Raid ab Montag ${fmtDate(nx)}</div><div style="display:flex;align-items:center;gap:10px">${wdAvatar(B.id, 44)}<div style="flex:1;min-width:0"><b>${esc(rivalName(r))}</b> greift an<div class="small muted">${esc(B.tr)}: ${esc(B.tx)}</div></div></div><div class="small muted">Eine Woche lang greifst du jeden Tag mit deinem Duelllevel an – Level, Fähigkeiten, Ausrüstung, Relikte und die Form des Tages. Eine normale Woche reicht nicht, es braucht eine bessere als sonst oder ein stärkeres Duelllevel.</div></section>`;
  }
  const c = raidCalc(R, now), r = RIVALS.find(x => x[0] === R.id), nm = r ? rivalName(r) : "?", pct = Math.max(0, c.hp) / c.hp0;
  const hearts = "❤️".repeat(Math.max(0, c.lives)) + "🖤".repeat(RAID.lives - Math.max(0, c.lives));
  const chips = WD.map((w, i) => { const d = c.days[i]; const tx = d ? (d.ill ? "Illusion" : `−${fmt(d.dm)}${d.he ? ` +${fmt(d.he)}` : ""}`) : c.today && c.today.i === i ? "heute" : i >= c.maxD ? "🔥" : "";
    return `<span class="small" style="display:grid;justify-items:center;gap:1px;min-width:0"><b>${w}</b><span class="num ${d ? "" : "muted"}" style="font-size:11px;color:${d ? (d.he ? "var(--bad)" : d.dm >= 100 / 7 ? "var(--ok)" : "var(--ink)") : ""}">${tx || "·"}</span></span>`; }).join("");
  let body = `<div style="display:flex;align-items:center;gap:10px" data-act="raidinfo" role="button">${wdAvatar(R.id, 56)}<div style="flex:1;min-width:0"><b style="font-size:17px">${esc(nm)} ›</b> <span class="small">${hearts}</span>
    <div class="small muted">Stärke Duelllevel <b class="num" style="color:var(--ink)">${fmt1(c.req)}</b> · ${esc(c.B.tr)}: ${esc(c.B.tx)}</div></div></div>
    <div><div style="display:flex;justify-content:space-between" class="small"><span>Lebenspunkte</span><b class="num">${fmt(Math.max(0, c.hp))} %</b></div><div style="height:10px;border-radius:6px;background:var(--line);overflow:hidden"><div style="height:100%;width:${Math.round(pct * 100)}%;background:linear-gradient(90deg,#B3261E,#FF5A4E)"></div></div></div>
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">${chips}</div>`;
  if (R.res) body += R.res.win ? `<div class="small">🏆 <b>Bezwungen am ${WD[R.res.day]}</b>${R.res.g ? ` · +${fmt(R.res.g)} Gold` : ""}${R.res.sk ? ` · ✨ +${R.res.sk} ${R.res.sk === 1 ? "Fähigkeitspunkt" : "Fähigkeitspunkte"}` : ""} · legendäre Truhe · Eintrag in der Ruhmeshalle</div>` : `<div class="small">💨 <b>${esc(nm)} ist entkommen</b> – noch ${fmt(R.res.hp)} % Lebenspunkte. Beim nächsten Raid gibt es eine neue Chance.</div>`;
  else {
    if (c.today) body += `<div class="small">Dein Angriff heute: Duelllevel <b class="num">${fmt1(c.today.dl)}</b> (Tageswertung ${fmt(c.today.s * 100)} %${c.today.pot ? ", mit Trank" : ""}) → <b class="num">${c.today.dm > 0 ? `−${fmt(c.today.dm)} %` : "kein Schaden"}</b>${c.today.he ? ` · er heilt +${fmt(c.today.he)} % und du verlierst ein Leben` : ""}, wenn der Tag so endet.</div>`;
    body += `<div class="small muted">Mit Duelllevel ${fmt1(c.req)} verliert er ein Siebtel, jeder Punkt mehr ≈ +1 %. Unter 40 % Tageswertung heilt er, und du verlierst ein Leben.</div>`;
    const D = Math.max(10, rewardStats().avgDay || 0), gTx = goldCfg().on ? `${fmt(Math.round(D * RAID.gold))}–${fmt(Math.round(D * (RAID.gold + RAID.lifeGold * RAID.lives)))} Gold` : "Gold", sk = R.prize === "sk";
    if (now <= raidPickEnd(R)) body += `<div style="display:grid;gap:4px"><span class="small muted">Hauptpreis bei Sieg (wählbar bis Dienstag 23:59, Truhe und Ruhmeshalle immer):</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
      <button type="button" class="btn${sk ? "" : " gold"}" data-act="raidprize" data-v="gold" style="font-size:13px;padding:8px 6px">${sk ? "" : "✓ "}💰 ${gTx}</button>
      <button type="button" class="btn${sk ? " gold" : ""}" data-act="raidprize" data-v="sk" style="font-size:13px;padding:8px 6px">${sk ? "✓ " : ""}✨ ${RAID.sk} Fähigkeitspunkt<span class="small" style="display:block;font-weight:400">${RAID.skPerfect} ohne verlorenes Leben</span></button></div></div>`;
    else body += `<div class="small muted">Hauptpreis: <b style="color:var(--ink)">${sk ? `✨ ${RAID.sk} Fähigkeitspunkt (${RAID.skPerfect} ohne verlorenes Leben)` : `💰 ${gTx}`}</b> · dazu legendäre Truhe und Ruhmeshalle</div>`;
    body += `<button type="button" class="link small" style="text-align:left" data-act="raidinfo">Was bringt heute am meisten? ›</button>`;
  }
  body += `<details class="small muted"><summary>So funktioniert's</summary>Jede 4. Woche greift eine Legende an. Jeden Tag greifst du mit deinem Duelllevel an: Kampfwert aus Attributen und Ausrüstung, die Tageswertung als Form, dazu Fähigkeiten, Waffe, Rüstung, Relikte und der Trank des Tages. Abgerechnet wird um Mitternacht: Erreichst du die Stärke des Bosses, verliert er ein Siebtel seiner Lebenspunkte, je Duelllevel mehr oder weniger ≈ 1 % (höchstens das 1,5-Fache). Die Stärke des ersten Raids ist dein Duelllevel bei deiner normalen Form + 6 Punkte; nach einem Sieg kommt der nächste Boss 2 Duelllevel stärker, nach einer Niederlage 1 schwächer – wer wächst, macht mehr Schaden. Unter 40 % Tageswertung heilt der Boss 5 % und du verlierst eines von drei Leben. Sieg: 3 Ø-Tage Gold + ½ je übrigem Leben – oder, bis Dienstag gewählt, 1 Fähigkeitspunkt (2 ohne verlorenes Leben) –, dazu legendäre Truhe und ein Eintrag in der Ruhmeshalle. Entkommt er, gibt es nichts.</details>`;
  return `<section class="sheetcard" style="gap:8px;border-color:#B3261E"><div class="eyebrow">🐉 Raid · ${fmtDate(R.ws)} – ${fmtDate(dayAdd(R.ws, 6))}</div>${body}</section>`;
}
function raidHallLine() { const st = S && S.raid; if (!st || !Object.keys(st.won || {}).length) return "";
  return `<div class="small" style="margin:6px 0 0">🐉 Raids bezwungen: ${Object.entries(st.won).map(([id, n]) => { const r = RIVALS.find(x => x[0] === id); return `<b>${esc(r ? rivalName(r) : id)}</b>${n > 1 ? ` ×${n}` : ""}`; }).join(" · ")}</div>`; }
/* 3.205/3.209 (Pauls Wunsch „sehen, was ich verbessern muss“): Boss antippen – dein Angriff heute, die größten Hebel (Tageswertung, Tränke), langfristig das Duelllevel */
function raidInfo() {
  const st = raidState(), R = st.cur; if (!R) return; const now = Date.now(), c = raidCalc(R, now), r = RIVALS.find(x => x[0] === R.id), nm = r ? rivalName(r) : "?";
  const d0 = dayStart(now), sc = tourScoreBase(d0, now), s = tourSOf(sc), i = c.today ? c.today.i : 6, dmg = s2 => c.dmgOf(i, raidDayDL(s2, now)), dm0 = dmg(s), dl0 = raidDayDL(s, now);
  const parts = [["g", "Tagesziele", TOUR.w.g], ["tr", "Training (letzte 7 Tage)", TOUR.w.tr], ["ha", "Haus", TOUR.w.ha]];
  if (sc.wm === "work" || sc.wm === "opt") parts.push(["wk", "Softwareanalyse", typeof DEV !== "undefined" ? DEV.w : 0]);
  const rows = parts.map(([k, n, w]) => { const s2 = tourSOf(Object.assign({}, sc, { [k]: 1 })); return { k, n, w, v: sc[k] || 0, gain: s2 - s, dm: dmg(s2) - dm0 }; });
  const best = rows.filter(x => x.gain > 0.005).sort((a, b) => b.dm - a.dm || b.gain - a.gain);
  const trTip = (() => { const it = typeof healthItem === "function" ? healthItem("ghTraini") : null, N = S.nodes.ghTraini; if (!it || !N || sc.tr >= 0.999) return ""; const miss = 1 - trainCov(N, now).cov; return ` – noch ${Math.max(1, Math.ceil(miss * it.parts[0].dose))} harte Sätze oder ${Math.max(1, Math.ceil(miss * it.parts[1].dose))} min Zone 2`; })();
  /* Tränke: was sie heute an Duelllevel und Schaden brächten */
  let pots = ""; if (!raidPot(d0)) { const KW = duelF(tourMyVec()), bo = typeof tourBoosts === "function" ? tourBoosts(now, false, "raid") : { gap: 0, dT: 0 };
    const at = (gap, dT, sk) => { const Tp = tourTp(KW, tourWb(s, gap), dT); return duelRate(tourShift(tourMyVec(), Tp), Tp, sk !== undefined ? sk : skParams(now, true), gearSk()).L; };
    const L = []; for (const d of POTIONS) { if (d.ko) continue; const v = d.id === "elixier" ? at(bo.gap, bo.dT + d.T) : d.id === "fokus" ? at(bo.gap + d.gap, bo.dT) : d.id === "meister" ? at(bo.gap, bo.dT, skParams(now, false, d)) : null; if (v != null && v - dl0 >= 0.05) L.push(`${esc(d.name)} ${v - dl0 >= 0 ? "+" : "−"}${fmt1(Math.abs(v - dl0))} Duelllevel → +${fmt1(Math.max(0, c.dmgOf(i, v) - dm0))} %`); }
    pots = L.length ? `<span class="small">Mit Trank heute: ${L.join(" · ")}</span>` : ""; }
  const leftD = c.today ? c.maxD - c.today.i : 0, needDl = leftD ? c.req - RAID.band + RAID.band * Math.max(0, c.hp) / leftD / (100 / 7) : 0;
  openSheet(`${sheetHead("Raid", `${esc(nm)} · ${fmtDate(R.ws)} – ${fmtDate(dayAdd(R.ws, 6))}`)}
    <div style="display:flex;align-items:center;gap:10px">${wdAvatar(R.id, 56)}<div style="flex:1;min-width:0"><b>${esc(nm)}</b> · ${fmt(Math.max(0, c.hp))} % Lebenspunkte · ${"❤️".repeat(Math.max(0, c.lives))}<div class="small muted">Stärke Duelllevel ${fmt1(c.req)} · ${esc(c.B.tr)}: ${esc(c.B.tx)}</div></div></div>
    <div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">Dein Angriff heute: Duelllevel ${fmt1(dl0)} → ${dm0 > 0 ? `−${fmt(dm0)} %` : "kein Schaden"}</b>
      <span class="small muted">Tageswertung bisher ${fmt(s * 100)} % als Form, dazu Fähigkeiten, Waffe, Rüstung und Relikte.</span>
      ${rows.map(x => `<span class="small" style="display:flex;justify-content:space-between;gap:8px"><span>${esc(x.n)} <span class="muted">(${fmt((x.k === "wk" ? x.w : x.w * (sc.wm === "work" && typeof DEV !== "undefined" ? 1 - DEV.w : 1)) * 100)} % der Wertung)</span></span><b class="num">${fmt(x.v * 100)} %</b></span>`).join("")}
      ${sc.b ? `<span class="small" style="display:flex;justify-content:space-between"><span>Rekorde und Bestätigungen</span><b class="num">+${fmt(sc.b * 100)} %</b></span>` : ""}</div>
    <div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">Größte Hebel heute</b>
      ${best.length ? best.slice(0, 3).map(x => `<span class="small">${esc(x.n)} auf 100 %${x.k === "tr" ? trTip : ""}: Tageswertung +${fmt(x.gain * 100)} → Schaden +${fmt1(x.dm)} %</span>`).join("") : `<span class="small">Tageswertung voll – mehr geht heute nur über einen Rekord, eine Bestätigung oder einen Trank.</span>`}
      ${pots}
      <span class="small muted">Für die restlichen ${leftD} Tage (mit heute) brauchst du im Schnitt Duelllevel <b class="num" style="color:var(--ink)">${fmt1(needDl)}</b>${needDl > c.req + RAID.band * (RAID.maxDay - 1) ? " – das reicht selbst mit Höchstschaden nicht mehr" : ""}.</span></div>
    <div class="sheetcard small" style="gap:4px"><b style="color:var(--ink)">Langfristig</b><span class="muted">Jeder Punkt Duelllevel bringt ≈ ${fmt1(100 / 7 / RAID.band)} % Schaden am Tag. Level, Fähigkeiten, Waffe, Rüstung und Relikte heben dein Duelllevel dauerhaft – der nächste Boss ist nach einem Sieg nur 2 Duelllevel stärker.</span></div>
    <div class="btnrow"><button class="btn" data-act="close" style="flex:1">Schließen</button></div>`, { kind: "raid" });
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='raidinfo']"); if (!b || !S) return; raidInfo(); });
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='raidprize']"); if (!b || !S) return; const R = raidState().cur; if (!R || R.res || Date.now() > raidPickEnd(R)) return;
  const v = b.dataset.v === "sk" ? "sk" : "gold"; if ((R.prize || "gold") === v) return; R.prize = v; touch(); saveState(); render(); toast(v === "sk" ? `✨ Hauptpreis: ${RAID.sk} Fähigkeitspunkt (${RAID.skPerfect} ohne verlorenes Leben)` : "💰 Hauptpreis: Gold"); });
