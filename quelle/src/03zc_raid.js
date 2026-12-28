/* ========== 3.204 Raid-Boss (Pauls Wunsch, 28.12.2026) ==========
   Seltenes Ereignis neben Turnier und Wochenduell: Jede 4. Woche (ab Montag 04.01.2027) greift eine Legende an. Der Raid belohnt Beständigkeit
   statt einzelner Kämpfe, und – Pauls Vorgabe – „es soll nicht viel geschenkt geben und harter Einsatz belohnt werden“:
   - Boss: 100 % Lebenspunkte, 7 Tage (Montag bis Sonntag). Jeder abgerechnete Tag trifft mit der Tageswertung (wie im Turnier):
     Schaden = 100/7 × (Tageswertung − 30 %) ÷ (Ziel − 30 %), höchstens das 1,5-Fache eines Tagesanteils.
   - Ziel = deine Ø-Tageswertung der 28 Tage vor dem Raid + 6 Punkte (50–92 %). Eine Woche genau auf dem Ziel besiegt ihn am Sonntagabend –
     eine normale Woche reicht also nicht, es braucht eine bessere als sonst.
   - Unter 40 % heilt der Boss 5 % und du verlierst eines von drei Leben. Ohne Leben ist der Raid verloren.
   - Jeder Boss hat eine Eigenheit (RAID_BOSS). Sieg: 3 Ø-Tage Gold + ½ je übrigem Leben, legendäre Truhe, Eintrag in der Ruhmeshalle. Niederlage: nichts. */
const RAID = { every: 4, lives: 3, bad: 0.4, heal: 5, base: 0.3, over: 0.06, needMin: 0.5, needMax: 0.92, maxDay: 1.5, gold: 3, lifeGold: 0.5, ref: 28 };
const RAID_FIRST = () => RAID.first || weekStart(new Date(2027, 0, 4, 12).getTime());
/* Eigenheiten: m(i, s, need) = Faktor auf den Schaden des Tages i (0 = Montag), h = Faktor aufs Heilen, hp = Lebenspunkte, nd(i) = Ziel-Zuschlag */
const RAID_BOSS = [
  { id: "rv57", tr: "Lernt dazu", tx: "Meruem passt sich an: Das Ziel steigt jeden Tag um 1 Punkt.", nd: i => 0.01 * i },
  { id: "rv52", tr: "Unendlichkeit", tx: "Gojō lässt nur volle Treffer durch: Tage unter dem Ziel machen halben Schaden.", m: (i, s, need) => s < need ? 0.5 : 1 },
  { id: "rv95", tr: "Wachsender Zorn", tx: "Broly heilt an schwachen Tagen doppelt (10 %), aber starke Tage (Ziel + 10) treffen ×1,3.", h: 2, m: (i, s, need) => s >= need + 0.1 ? 1.3 : 1 },
  { id: "rv01", tr: "Kyōka Suigetsu", tx: "Aizens Illusion: Dein schwächster Tag der Woche zählt nicht.", ill: true },
  { id: "rv04", tr: "Sonnenstand", tx: "Escanor ist zur Wochenmitte am stärksten: Mittwoch und Donnerstag machen halben Schaden, das Wochenende ×1,25.", m: i => i === 2 || i === 3 ? 0.5 : i >= 5 ? 1.25 : 1 },
  { id: "rv53", tr: "Der Oger", tx: "Yujiro bestraft Schwäche: Unter 50 % heilt er schon 5 %, unter 40 % doppelt.", bad2: 0.5, h: 2 },
  { id: "rv59", tr: "Plus Ultra", tx: "All Might hält länger durch: 115 % Lebenspunkte, dafür heilt er nie.", hp: 115, h: 0 },
  { id: "rv02", tr: "Vorbereitung", tx: "Urahara hat alles vorbereitet: Montag und Dienstag machen halben Schaden, ab Freitag ×1,25.", m: i => i <= 1 ? 0.5 : i >= 4 ? 1.25 : 1 }
];
const raidIdx = ws => { const f = RAID_FIRST(), k = Math.round((ws - f) / (7 * DAY)); return k >= 0 && k % RAID.every === 0 ? k / RAID.every : null; };
const raidBoss = i => RAID_BOSS[((i % RAID_BOSS.length) + RAID_BOSS.length) % RAID_BOSS.length];
function raidState() { if (!S.raid) S.raid = { cur: null, hist: [], won: {} }; return S.raid; }
/* Ziel aus den 28 Tagen vor dem Raid (beim ersten Blick in der Raid-Woche festgehalten) */
function raidRef(ws) { const ds = []; for (let k = RAID.ref; k >= 1; k--) ds.push(dayAdd(ws, -k)); const ss = wdDaysS(ds); return ss.reduce((a, b) => a + b, 0) / ss.length; }
/* Stand des Raids bis now: Tage werden um Mitternacht abgerechnet; „today“ zeigt, was der laufende Tag brächte */
function raidCalc(R, now = Date.now()) {
  const B = raidBoss(R.idx), hp0 = B.hp || 100, ds = [];
  for (let i = 0; i < 7; i++) { const d = dayAdd(R.ws, i); if (dayAdd(d, 1) <= now) ds.push(d); }
  const ss = wdDaysS(ds), need = i => clamp(R.need + (B.nd ? B.nd(i) : 0), RAID.needMin, 0.97);
  const dmgOf = (i, s) => { const nd = need(i), sh = clamp((s - RAID.base) / (nd - RAID.base), 0, RAID.maxDay); return 100 / 7 * sh * (B.m ? B.m(i, s, nd) : 1); };
  const healOf = s => { const hf = B.h != null ? B.h : 1; if (s < RAID.bad) return RAID.heal * hf; if (B.bad2 && s < B.bad2) return RAID.heal; return 0; };
  let hp = hp0, lives = RAID.lives, won = null, lost = null; const days = [];
  const ill = B.ill && ss.length ? ss.indexOf(Math.min(...ss)) : -1;
  ss.forEach((s0, i) => { if (won != null || lost != null) return;
    const pt = raidPot(ds[i]), s = pt.gap ? s0 + pt.gap * (1 - s0) : s0, save = pt.life && s < RAID.bad;
    const dm = i === ill ? 0 : dmgOf(i, s) * (pt.x || 1), he = save ? 0 : healOf(s); if (s < RAID.bad && !save) lives--;
    hp = clamp(hp - dm + he, 0, hp0); days.push({ i, s, dm, he, ill: i === ill, pot: pt.id, save });
    if (hp <= 0.0001) won = i; else if (lives <= 0) lost = i; });
  if (won == null && lost == null && ss.length >= 7) lost = 6;
  let today = null;
  if (won == null && lost == null && now < dayAdd(R.ws, 7)) { const i = ss.length, d0 = dayAdd(R.ws, i), pt = raidPot(d0), s0 = tourScore(d0, now).s, s = pt.gap ? s0 + pt.gap * (1 - s0) : s0, save = pt.life && s < RAID.bad;
    today = { i, s, dm: dmgOf(i, s) * (pt.x || 1), he: save ? 0 : healOf(s), need: need(i), pot: pt.id, save }; }
  return { B, hp0, hp, lives, won, lost, days, today, need: need(Math.min(6, ss.length)) };
}
/* 3.205: Tränke im Raid – Kampfelixier +15 % Schaden, Konzentrationstrank hebt die Tageswertung um 12 % des Abstands zu 100, Trank der Meisterschaft schützt ein Leben */
function raidPot(d) { const p = ((S && S.potions) || []).find(x => x.day === d), D = p && POTIONS.find(x => x.id === p.id); if (!D || D.ko) return {};
  return { id: D.id, x: D.raidX || 1, gap: D.gap || 0, life: !!D.raidLife }; }
function raidTick(now = Date.now()) {
  if (!S || !S.createdAt) return; const st = raidState(), ws = weekStart(now), idx = raidIdx(ws);
  if (st.cur && !st.cur.res) { const c = raidCalc(st.cur, now); if (c.won != null || c.lost != null) raidFinish(st.cur, c); }
  if (st.cur && st.cur.ws < ws) { st.hist.push(st.cur); st.hist = st.hist.slice(-26); st.cur = null; touch(); }
  if (!st.cur && idx != null) { const ref = raidRef(ws); st.cur = { ws, idx, id: raidBoss(idx).id, ref: Math.round(ref * 1000) / 1000, need: Math.round(clamp(ref + RAID.over, RAID.needMin, RAID.needMax) * 1000) / 1000 }; touch(); }
}
function raidFinish(R, c) {
  const st = raidState(), r = RIVALS.find(x => x[0] === R.id), nm = r ? rivalName(r) : R.id, win = c.won != null, di = win ? c.won : c.lost, t = dayAdd(R.ws, di + 1) - 1000;
  R.res = { win, day: di, hp: Math.round(c.hp * 10) / 10, lives: c.lives, t };
  const e = { id: uid(), t, k: "tour", raid: true, his: true, name: "", g: 0 };
  if (win) {
    const D = Math.max(10, rewardStats().avgDay || 0); e.g = goldCfg().on ? Math.round(D * (RAID.gold + RAID.lifeGold * c.lives)) : 0; R.res.g = e.g;
    e.name = `Raid: ${nm} bezwungen am ${WD[di]} · ${c.lives} Leben übrig`;
    addChest(S, 4, `Raid: ${nm} bezwungen`); st.won[R.id] = (st.won[R.id] || 0) + 1;
  } else e.name = `Raid: ${nm} ist entkommen (noch ${fmt(c.hp)} % Lebenspunkte${c.lives <= 0 ? ", keine Leben mehr" : ""})`;
  const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk); touch();
  setTimeout(() => toast(win ? `🐉 <b>${esc(nm)} bezwungen!</b>${e.g ? ` +${fmt(e.g)} Gold ·` : ""} Legendäre Truhe · Ruhmeshalle` : `🐉 ${esc(nm)} ist entkommen – noch ${fmt(c.hp)} % Lebenspunkte.`), 1200);
}
function raidCardHtml() {
  if (!S || !S.createdAt) return ""; let st;
  try { raidTick(); st = raidState(); } catch (e) { console.error(e); return ""; }
  const now = Date.now(), ws = weekStart(now), R = st.cur;
  if (!R) {   // Vorschau in der Woche davor
    const nx = dayAdd(ws, 7), i = raidIdx(nx); if (i == null) return ""; const B = raidBoss(i), r = RIVALS.find(x => x[0] === B.id); if (!r) return "";
    return `<section class="sheetcard" style="gap:6px"><div class="eyebrow">🐉 Raid ab Montag ${fmtDate(nx)}</div><div style="display:flex;align-items:center;gap:10px">${wdAvatar(B.id, 44)}<div style="flex:1;min-width:0"><b>${esc(rivalName(r))}</b> greift an<div class="small muted">${esc(B.tr)}: ${esc(B.tx)}</div></div></div><div class="small muted">Eine Woche lang trifft jeder Tag mit deiner Tageswertung. Eine normale Woche reicht nicht – es braucht eine bessere als sonst.</div></section>`;
  }
  const c = raidCalc(R, now), r = RIVALS.find(x => x[0] === R.id), nm = r ? rivalName(r) : "?", pct = Math.max(0, c.hp) / c.hp0;
  const hearts = "❤️".repeat(Math.max(0, c.lives)) + "🖤".repeat(RAID.lives - Math.max(0, c.lives));
  const chips = WD.map((w, i) => { const d = c.days[i]; const tx = d ? (d.ill ? "Illusion" : `−${fmt(d.dm)}${d.he ? ` +${fmt(d.he)}` : ""}`) : c.today && c.today.i === i ? "heute" : "";
    return `<span class="small" style="display:grid;justify-items:center;gap:1px;min-width:0"><b>${w}</b><span class="num ${d ? "" : "muted"}" style="font-size:11px;color:${d ? (d.he ? "var(--bad)" : d.dm >= 100 / 7 ? "var(--ok)" : "var(--ink)") : ""}">${tx || "·"}</span></span>`; }).join("");
  let body = `<div style="display:flex;align-items:center;gap:10px" data-act="raidinfo" role="button">${wdAvatar(R.id, 56)}<div style="flex:1;min-width:0"><b style="font-size:17px">${esc(nm)}</b> <span class="small">${hearts}</span>
    <div class="small muted">${esc(c.B.tr)}: ${esc(c.B.tx)}</div></div></div>
    <div><div style="display:flex;justify-content:space-between" class="small"><span>Lebenspunkte</span><b class="num">${fmt(Math.max(0, c.hp))} %</b></div><div style="height:10px;border-radius:6px;background:var(--line);overflow:hidden"><div style="height:100%;width:${Math.round(pct * 100)}%;background:linear-gradient(90deg,#B3261E,#FF5A4E)"></div></div></div>
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">${chips}</div>`;
  if (R.res) body += R.res.win ? `<div class="small">🏆 <b>Bezwungen am ${WD[R.res.day]}</b>${R.res.g ? ` · +${fmt(R.res.g)} Gold` : ""} · legendäre Truhe · Eintrag in der Ruhmeshalle</div>` : `<div class="small">💨 <b>${esc(nm)} ist entkommen</b> – noch ${fmt(R.res.hp)} % Lebenspunkte. Beim nächsten Raid gibt es eine neue Chance.</div>`;
  else {
    body += `<div class="small muted">Ziel je Tag: Tageswertung <b class="num" style="color:var(--ink)">${fmt(c.need * 100)} %</b> (deine Form der 28 Tage davor ${fmt(R.ref * 100)} % + 6). Genau auf dem Ziel fällt er am Sonntag, unter 40 % heilt er und du verlierst ein Leben.</div>`;
    if (c.today) body += `<div class="small">Heute bisher ${fmt(c.today.s * 100)} %${c.today.pot ? " (mit Trank)" : ""} → <b class="num">${c.today.dm > 0 ? `−${fmt(c.today.dm)} %` : "kein Schaden"}</b>${c.today.he ? ` · er heilt +${fmt(c.today.he)} % und du verlierst ein Leben` : c.today.save ? " · der Trank der Meisterschaft schützt dein Leben" : ""}, wenn der Tag so endet.</div>`;
    body += `<button type="button" class="link small" style="text-align:left" data-act="raidinfo">Was bringt heute am meisten? ›</button>`;
  }
  body += `<details class="small muted"><summary>So funktioniert's</summary>Jede 4. Woche greift eine Legende an. Jeder Tag wird um Mitternacht abgerechnet: Schaden = 100/7 × (Tageswertung − 30 %) ÷ (Ziel − 30 %), höchstens das 1,5-Fache. Ziel = deine Ø-Tageswertung der 28 Tage davor + 6 Punkte. Unter 40 % heilt der Boss 5 % und du verlierst eines von drei Leben. Sieg: 3 Ø-Tage Gold + ½ je übrigem Leben, legendäre Truhe und ein Eintrag in der Ruhmeshalle. Entkommt er, gibt es nichts.</details>`;
  return `<section class="sheetcard" style="gap:8px;border-color:#B3261E"><div class="eyebrow">🐉 Raid · ${fmtDate(R.ws)} – ${fmtDate(dayAdd(R.ws, 6))}</div>${body}</section>`;
}
function raidHallLine() { const st = S && S.raid; if (!st || !Object.keys(st.won || {}).length) return "";
  return `<div class="small" style="margin:6px 0 0">🐉 Raids bezwungen: ${Object.entries(st.won).map(([id, n]) => { const r = RIVALS.find(x => x[0] === id); return `<b>${esc(r ? rivalName(r) : id)}</b>${n > 1 ? ` ×${n}` : ""}`; }).join(" · ")}</div>`; }
/* 3.205 (Pauls Wunsch „sehen, was ich verbessern muss“): Boss antippen – Tageswertung heute nach Teilen, größte Hebel, was die restlichen Tage brauchen */
function raidInfo() {
  const st = raidState(), R = st.cur; if (!R) return; const now = Date.now(), c = raidCalc(R, now), r = RIVALS.find(x => x[0] === R.id), nm = r ? rivalName(r) : "?";
  const d0 = dayStart(now), sc = tourScoreBase(d0, now), s = tourSOf(sc), pt = raidPot(d0), adj = x => pt.gap ? x + pt.gap * (1 - x) : x;
  const nd = c.today ? c.today.need : c.need, dmgOf = x => 100 / 7 * clamp((adj(x) - RAID.base) / (nd - RAID.base), 0, RAID.maxDay) * (pt.x || 1);
  const parts = [["g", "Tagesziele", TOUR.w.g], ["tr", "Training (letzte 7 Tage)", TOUR.w.tr], ["ha", "Haus", TOUR.w.ha]];
  if (sc.wm === "work" || sc.wm === "opt") parts.push(["wk", "Softwareanalyse", typeof DEV !== "undefined" ? DEV.w : 0]);
  const rows = parts.map(([k, n, w]) => { const s2 = tourSOf(Object.assign({}, sc, { [k]: 1 })); return { k, n, w, v: sc[k] || 0, gain: s2 - s, dm: dmgOf(s2) - dmgOf(s) }; });
  const best = rows.filter(x => x.gain > 0.005).sort((a, b) => b.gain - a.gain);
  const leftD = c.today ? 7 - c.today.i : 0, needShare = leftD ? Math.max(0, c.hp) / leftD / (100 / 7) : 0, needS = RAID.base + needShare * (nd - RAID.base);
  const trTip = (() => { const it = typeof healthItem === "function" ? healthItem("ghTraini") : null, N = S.nodes.ghTraini; if (!it || !N || sc.tr >= 0.999) return ""; const miss = 1 - trainCov(N, now).cov; return ` – noch ${Math.max(1, Math.ceil(miss * it.parts[0].dose))} harte Sätze oder ${Math.max(1, Math.ceil(miss * it.parts[1].dose))} min Zone 2`; })();
  openSheet(`${sheetHead("Raid", `${esc(nm)} · ${fmtDate(R.ws)} – ${fmtDate(dayAdd(R.ws, 6))}`)}
    <div style="display:flex;align-items:center;gap:10px">${wdAvatar(R.id, 56)}<div style="flex:1;min-width:0"><b>${esc(nm)}</b> · ${fmt(Math.max(0, c.hp))} % Lebenspunkte · ${"❤️".repeat(Math.max(0, c.lives))}<div class="small muted">${esc(c.B.tr)}: ${esc(c.B.tx)}</div></div></div>
    <div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">Heute bisher: Tageswertung ${fmt(s * 100)} %${pt.id ? " (mit Trank)" : ""} → ${dmgOf(s) > 0 ? `−${fmt(dmgOf(s))} %` : "kein Schaden"}</b>
      ${rows.map(x => `<span class="small" style="display:flex;justify-content:space-between;gap:8px"><span>${esc(x.n)} <span class="muted">(${fmt((x.k === "wk" ? x.w : x.w * (sc.wm === "work" && typeof DEV !== "undefined" ? 1 - DEV.w : 1)) * 100)} % der Wertung)</span></span><b class="num">${fmt(x.v * 100)} %</b></span>`).join("")}
      ${sc.b ? `<span class="small" style="display:flex;justify-content:space-between"><span>Rekorde und Bestätigungen</span><b class="num">+${fmt(sc.b * 100)} %</b></span>` : ""}</div>
    <div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">Größte Hebel heute</b>
      ${best.length ? best.slice(0, 3).map(x => `<span class="small">${esc(x.n)} auf 100 %${x.k === "tr" ? trTip : ""}: Tageswertung +${fmt(x.gain * 100)} → Schaden +${fmt1(x.dm)} %</span>`).join("") : `<span class="small">Alles auf 100 % – mehr geht heute nur noch über einen Rekord oder eine Bestätigung (+5 bis +25 %).</span>`}
      <span class="small muted">Ziel je Tag ${fmt(nd * 100)} % = ein Siebtel seiner Lebenspunkte. ${leftD ? `Für die restlichen ${leftD} Tage (mit heute) brauchst du im Schnitt <b class="num" style="color:var(--ink)">${fmt(Math.min(1.5, needS) * 100)} %</b>${needS > RAID.base + RAID.maxDay * (nd - RAID.base) ? " – das reicht selbst mit Höchstschaden nicht mehr" : ""}.` : ""}</span></div>
    <div class="sheetcard small muted" style="gap:4px">Tränke im Raid: Kampfelixier +15 % Schaden, Konzentrationstrank hebt die Tageswertung um 12 % des Abstands zu 100, Trank der Meisterschaft schützt an einem Tag unter 40 % ein Leben. Höchstens ein Trank pro Tag, er gilt auch fürs Turnier und das Wochenduell.</div>
    <div class="btnrow"><button class="btn" data-act="close" style="flex:1">Schließen</button></div>`, { kind: "raid" });
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='raidinfo']"); if (!b || !S) return; raidInfo(); });
