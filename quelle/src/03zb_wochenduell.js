/* ========== 3.203 Wochenduell (Pauls Wunsch, 28.12.2026) ==========
   Neben dem Turnier ein Duell mit kürzerem Takt und klarem Gegner. Pauls Einwand: Bei „immer der Nächststärkere“ würden die Lücken der Rangliste
   die Spannung bald zerstören – deshalb wählt Paul jede Woche selbst aus drei Herausforderern, gemessen an seiner Form:
   - Montag: drei Herausforderer – sicher (≈ 65 %), ausgeglichen (≈ 45 %), riskant (≈ 25 %), bei Pauls Ø-Tageswertung der letzten 14 Tage.
     Belohnung je Stufe (3.204, Pauls Wunsch „es soll nicht viel geschenkt geben und harter Einsatz belohnt werden“): sicher nur eine gewöhnliche Truhe,
     ausgeglichen 2 Ø-Tage Gold + seltene Truhe, riskant 4 Ø-Tage Gold + epische Truhe (3.203: ¼ / ½ / 1 Ø-Tag).
   - Wahl bis Dienstag 23:59, sonst gilt „ausgeglichen“. Gekämpft wird am Sonntag um 18 Uhr (zwischen den Turnierzeiten 12 und 21 Uhr).
   - Pauls Stärke = Wochenform: Ø Tageswertung (wie im Turnier) von Montag bis zum Kampf; der laufende Tag zählt nur, wenn er den Schnitt hebt.
   - Gegner: Level der Rangliste + eigene Wochenform (±8 % des Abstands zu 100, je Woche und Rivale fest). Escanor kämpft um 18 Uhr in der Abenddämmerung.
     Gibt es keinen passenden Gegner (ganz oben), tritt der nächste in Bestform an (bzw. geschwächt), damit die drei Stufen immer passen.
   - Kopfgeld: Wer Paul besiegt, bekommt ein Kopfgeld (×1,5 / ×2 / ×2,5 auf das Gold, höchstens 3 Stufen) und taucht bevorzugt wieder als Herausforderer auf.
   - Sammlung „Bezwungen x von y“, Siegesserie und beste Serie (Ruhmeshalle). Siegchance wie im Turnier (⅔ Rundenkampf + ⅓ Φ, Fähigkeiten, Ausrüstung),
     ohne Klassen-Zuschlag und ohne Tränke. */
const WDU = { tiers: [[0.65, "Sicher", 1, 0], [0.45, "Ausgeglichen", 2, 2], [0.25, "Riskant", 3, 4]], form: 0.08, hour: 18, bountyMax: 3, bountyX: 0.5, good: 0.8, refDays: 14 };
const wdFight = ws => dayAdd(ws, 6) + WDU.hour * 3600e3;
const wdDeadline = ws => dayAdd(ws, 2) - 1;
const WD_TIER_N = ["gewöhnliche", "seltene", "epische"];
function wdState() { if (!S.wd) S.wd = { cur: null, hist: [], bounty: {}, beaten: {}, streak: 0, best: 0 }; return S.wd; }
const wdPool = () => RIVALS.filter(r => !isArch(r));
/* Gegnerstärke am Kampftag: Level + Wochenform des Rivalen (Escanor abends schwächer) */
function wdTo(r, ws) {
  const t = wdFight(ws); let L = rivalLevel(r, Math.min(t, Date.now()));
  if (r[0] === "rv04" && typeof escNight === "function") L = escNight(L, WDU.hour);
  const f = (tourHash("wdf", ws, r[0]) * 2 - 1) * WDU.form; return L < 100 ? L + (100 - L) * f : L;
}
/* Siegchance wie im Turnier */
const wdMem = {};
function wdOdds(id, To, W, t, n = 600) {
  const v = tourMyVec(), KW = duelF(v), key = `${ver}|${id}|${r1(To)}|${Math.round(W * 400)}|${r1(KW)}|${n}`; if (wdMem[key]) return wdMem[key];
  const Tp = tourTp(KW, W, 0), A = tourShift(v, Tp), B = rivalFitVec(id, rvProf(id) || [6, 6, 6, 6, 6], To), skB = typeof rivalSk === "function" ? rivalSk(B, To, id) : null;
  const skO = typeof skParams === "function" ? skParams(t, true) : null, gs = typeof gearSk === "function" ? gearSk() : null;
  const seed = Math.floor(tourHash("wd", id, Math.round(To * 10)) * 4294967296), q = duelParts(A, B, seed, n, skO, gs, skB), pF = tourPhi((Tp - To) / TOUR.npcSd);
  return wdMem[key] = { p: clamp((1 - TOUR.mix) * q.pR0 + TOUR.mix * pF + q.gD + q.bD + q.skD, 0, 1), Tp, To, KW, W };
}
/* Tageswertung eines vollen Tages (zwischengespeichert, solange sich bis dahin nichts ändert) */
const wdDayMem = {};
function wdDaysS(days) { if (!days.length) return []; const sg = tourSigs(days);
  return days.map(d => { const m = wdDayMem[d]; if (m && m.sig === sg[d] && m.S === S) return m.s; const s = tourScore(d, d + DAY - 1).s; wdDayMem[d] = { sig: sg[d], S, s }; return s; }); }
/* Wochenform bis t: Ø der Tage ab Montag, der laufende Tag zählt nur nach oben */
function wdWeekForm(ws, t) {
  const end = Math.min(t, wdFight(ws)), d1 = dayStart(end), ds = [];
  for (let d = ws; d < d1; d = dayAdd(d, 1)) ds.push(d);
  const ss = wdDaysS(ds), sum = ss.reduce((a, b) => a + b, 0), full = ss.length ? sum / ss.length : null, sT = tourScore(d1, end).s;
  const W = full == null ? sT : Math.max(full, (sum + sT) / (ss.length + 1));
  return { W: clamp(W, 0, 1), n: ss.length, sum, full, sT };
}
/* Vergleichswert für die Auslosung: Ø Tageswertung der letzten 14 Tage */
function wdRefW(ws) { const ds = []; for (let k = WDU.refDays; k >= 1; k--) ds.push(dayAdd(ws, -k)); const ss = wdDaysS(ds); return clamp(ss.reduce((a, b) => a + b, 0) / ss.length, 0.2, 1); }
/* Drei Herausforderer auslosen */
function wdMakeOffers(ws) {
  const st = wdState(), t = wdFight(ws), W = wdRefW(ws), Tp = tourTp(duelF(tourMyVec()), W, 0);
  let cands = wdPool().map(r => ({ id: r[0], To: wdTo(r, ws) })).filter(c => c.To > Tp - 12 && c.To < Tp + 16).sort((a, b) => Math.abs(a.To - Tp - 2) - Math.abs(b.To - Tp - 2)).slice(0, 30);
  if (cands.length < 3) cands = wdPool().map(r => ({ id: r[0], To: wdTo(r, ws) })).sort((a, b) => Math.abs(a.To - Tp - 2) - Math.abs(b.To - Tp - 2)).slice(0, 12);
  for (const c of cands) c.p = wdOdds(c.id, c.To, W, t, 300).p;
  const used = new Set(), offers = [];
  WDU.tiers.forEach(([tg], i) => {
    let best = null; for (const c of cands) if (!used.has(c.id) && (!best || Math.abs(c.p - tg) < Math.abs(best.p - tg))) best = c;
    if (!best) return; const o = { id: best.id, tier: i, To: best.To, p0: best.p };
    if (Math.abs(best.p - tg) > 0.12) {   // ganz oben/unten: Gegner in Bestform bzw. geschwächt, bis die Stufe passt
      let lo = best.To - 12, hi = best.To + 12; for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2, p = wdOdds(best.id, m, W, t, 300).p; if (p > tg) lo = m; else hi = m; }
      o.To = (lo + hi) / 2; o.p0 = wdOdds(best.id, o.To, W, t, 300).p; o.adj = Math.sign(o.To - best.To);
    }
    used.add(best.id); offers.push(o);
  });
  /* Kopfgeld: offene Rechnungen kommen bevorzugt wieder */
  for (const [id, n] of Object.entries(st.bounty || {}).sort((a, b) => b[1] - a[1])) {
    if (offers.some(o => o.id === id)) { offers.find(o => o.id === id).bounty = n; continue; }
    const r = RIVALS.find(x => x[0] === id); if (!r) continue; const To = wdTo(r, ws), p = wdOdds(id, To, W, t, 300).p; if (p < 0.1 || p > 0.8) continue;
    let k = 0; WDU.tiers.forEach(([tg], i) => { if (Math.abs(tg - p) < Math.abs(WDU.tiers[k][0] - p)) k = i; });
    if (offers[k] && offers[k].bounty) continue; offers[k] = { id, tier: k, To, p0: p, bounty: n }; break;
  }
  return { W, offers };
}
function wdTick(now = Date.now()) {
  if (!S || !S.createdAt) return; const st = wdState(), ws = weekStart(now);
  const c = st.cur;
  if (c && c.offers && !c.pick && now > wdDeadline(c.ws)) c.pick = Object.assign({ auto: true }, c.offers[1] || c.offers[0]);
  if (c && c.pick && !c.res && now >= wdFight(c.ws)) wdResolve(c);
  if (!st.cur || st.cur.ws < ws) { if (st.cur && st.cur.res) { st.hist.push(st.cur); st.hist = st.hist.slice(-52); } st.cur = { ws, offers: null }; touch(); }
}
function wdResolve(c) {
  const st = wdState(), t = wdFight(c.ws), wf = wdWeekForm(c.ws, t), o = wdOdds(c.pick.id, c.pick.To, wf.W, t, 1000), r = RIVALS.find(x => x[0] === c.pick.id);
  const win = tourHash("wdu", c.ws, c.pick.id) < o.p, nm = r ? rivalName(r) : c.pick.id, tier = WDU.tiers[c.pick.tier];
  c.res = { win, p: Math.round(o.p * 1000) / 1000, W: Math.round(wf.W * 1000) / 1000, Tp: r1(o.Tp), To: r1(o.To), t };
  const e = { id: uid(), t, k: "tour", wd: true, his: true, name: "", g: 0 };
  if (win) {
    const bx = 1 + WDU.bountyX * (c.pick.bounty || 0), D = Math.max(10, rewardStats().avgDay || 0);
    e.g = goldCfg().on && tier[3] ? Math.max(1, Math.round(D * tier[3] * bx)) : 0;
    e.name = `Wochenduell: Sieg gegen ${nm} (${tier[1]}${c.pick.bounty ? ` · Kopfgeld ×${fmt1(bx)}` : ""})`;
    addChest(S, tier[2], `Wochenduell: Sieg gegen ${nm}`);
    st.beaten[c.pick.id] = (st.beaten[c.pick.id] || 0) + 1; st.streak = (st.streak || 0) + 1; st.best = Math.max(st.best || 0, st.streak); delete st.bounty[c.pick.id];
    c.res.g = e.g;
  } else {
    st.bounty[c.pick.id] = Math.min(WDU.bountyMax, (st.bounty[c.pick.id] || 0) + 1); st.streak = 0;
    e.name = `Wochenduell: Niederlage gegen ${nm} (${tier[1]}) · Kopfgeld steigt auf ×${fmt1(1 + WDU.bountyX * st.bounty[c.pick.id])}`;
  }
  const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk); touch();
  setTimeout(() => toast(win ? `🗡 <b>Wochenduell gewonnen</b> gegen ${esc(nm)}${e.g ? ` · +${fmt(e.g)} Gold` : ""} · ${WD_TIER_N[tier[2] - 1]} Truhe${st.streak >= 2 ? ` · Serie ×${st.streak}` : ""}` : `🗡 Wochenduell verloren gegen ${esc(nm)} (Chance ${Math.round(o.p * 100)} %) · Kopfgeld ×${fmt1(1 + WDU.bountyX * st.bounty[c.pick.id])} für die Revanche`), 900);
}
function wdReward(o) { const D = Math.max(10, rewardStats().avgDay || 0), tier = WDU.tiers[o.tier], bx = 1 + WDU.bountyX * (o.bounty || 0);
  return `${goldCfg().on && tier[3] ? `+${fmt(Math.round(D * tier[3] * bx))} Gold · ` : tier[3] ? "" : "nur "}${WD_TIER_N[tier[2] - 1]} Truhe${o.bounty && tier[3] ? ` · 🎯 Kopfgeld ×${fmt1(bx)}` : ""}`; }
function wdAvatar(id, size = 40) { const r = RIVALS.find(x => x[0] === id); if (!r) return ""; const img = rivalImg(r), tc = tierOf(rivalLevel(r))[1];
  return `<span class="ravatar" style="width:${size}px;height:${size}px;flex:none;--tc:${tc}">${img ? `<img src="${img}" alt="">` : rivalSvg(id, tc)}</span>`; }
let wdBusy = false;
function wdCardHtml() {
  if (!S || !S.createdAt) return ""; let st;
  try { wdTick(); st = wdState(); } catch (e) { console.error(e); return ""; }
  const c = st.cur, now = Date.now(), t = wdFight(c.ws), nB = Object.keys(st.beaten || {}).length, nP = wdPool().length;
  let body = "";
  const last = !c.offers && st.hist.length ? st.hist[st.hist.length - 1] : null;
  if (last && last.res && now - last.res.t < 2 * DAY) { const r = RIVALS.find(x => x[0] === last.pick.id);
    body += `<div class="small">${last.res.win ? "✅" : "❌"} Letzten Sonntag: <b>${last.res.win ? "Sieg" : "Niederlage"}</b> gegen ${esc(r ? rivalName(r) : "?")} · Chance war ${Math.round(last.res.p * 100)} %${last.res.g ? ` · +${fmt(last.res.g)} Gold` : ""}</div>`; }
  if (!c.offers) {
    body += `<div class="small muted">Die Herausforderer der Woche werden ausgelost …</div>`;
    if (!wdBusy) { wdBusy = true; setTimeout(() => { try { const x = wdMakeOffers(c.ws); c.offers = x.offers; c.W0 = Math.round(x.W * 1000) / 1000; touch(); } catch (e) { console.error(e); c.offers = []; } wdBusy = false; render(); }, 60); }
  } else if (!c.offers.length) body += `<div class="small muted">Diese Woche gibt es keinen passenden Herausforderer.</div>`;
  else if (!c.pick) {
    body += `<div class="small muted">Wähle bis Dienstag 23:59 deinen Herausforderer, sonst gilt „Ausgeglichen“. Siegchance bei deiner Form der letzten 14 Tage (${fmt((c.W0 || 0) * 100)} %) – am Sonntag zählt deine Wochenform.</div><div style="display:grid;gap:8px">`;
    c.offers.forEach((o, i) => { const r = RIVALS.find(x => x[0] === o.id); if (!r) return; const tier = WDU.tiers[o.tier];
      body += `<button type="button" class="btn" data-act="wdpick" data-id="${i}" style="display:flex;align-items:center;gap:10px;text-align:left;padding:8px 10px;width:100%">${wdAvatar(o.id)}
        <span style="flex:1;min-width:0"><b style="overflow-wrap:anywhere">${esc(rivalName(r))}</b><span class="small muted" style="display:block">${tier[1]} · Siegchance ≈ <b class="num">${Math.round(o.p0 * 100)} %</b>${o.adj > 0 ? " · in Bestform" : o.adj < 0 ? " · geschwächt" : ""}</span><span class="small muted" style="display:block">${wdReward(o)}</span></span></button>`; });
    body += `</div>`;
  } else {
    const r = RIVALS.find(x => x[0] === c.pick.id), nm = r ? rivalName(r) : "?";
    if (c.res) body += `<div style="display:flex;align-items:center;gap:10px">${wdAvatar(c.pick.id)}<div style="flex:1;min-width:0"><b>${c.res.win ? "✅ Sieg" : "❌ Niederlage"} gegen ${esc(nm)}</b><div class="small muted">Chance war ${Math.round(c.res.p * 100)} % · Wochenform ${fmt(c.res.W * 100)} %${c.res.g ? ` · +${fmt(c.res.g)} Gold` : ""}${!c.res.win && st.bounty[c.pick.id] ? ` · 🎯 Kopfgeld ×${fmt1(1 + WDU.bountyX * st.bounty[c.pick.id])}` : ""}</div><div class="small muted">Neue Herausforderer ab Montag.</div></div></div>`;
    else {
      const wf = wdWeekForm(c.ws, now), o = wdOdds(c.pick.id, c.pick.To, wf.W, now), rest = 7 - wf.n;   // heute bis Sonntag
      let pr = ""; if (rest > 0) { const Wg = Math.max(wf.W, (wf.sum + WDU.good * rest) / 7), og = wdOdds(c.pick.id, c.pick.To, Wg, now); if (og.p > o.p + 0.01) pr = ` · mit guten Tagen (80 %) bis Sonntag <b class="num">${Math.round(og.p * 100)} %</b>`; }
      body += `<div style="display:flex;align-items:center;gap:10px">${wdAvatar(c.pick.id)}<div style="flex:1;min-width:0"><b style="overflow-wrap:anywhere">Sonntag ${WDU.hour} Uhr gegen ${esc(nm)}</b>
        <div class="small muted">${WDU.tiers[c.pick.tier][1]}${c.pick.auto ? " (automatisch)" : ""} · Siegchance jetzt <b class="num" style="color:var(--ink)">${Math.round(o.p * 100)} %</b>${pr}</div>
        <div class="small muted">Wochenform ${fmt(wf.W * 100)} % · ${wdReward(c.pick)}</div></div></div>`;
    }
  }
  body += `<div class="small muted">Bezwungen ${nB} von ${nP}${st.streak >= 2 ? ` · Serie ×${st.streak}` : ""}${st.best >= 2 ? ` · beste Serie ×${st.best}` : ""}${Object.keys(st.bounty || {}).length ? ` · offene Rechnungen ${Object.keys(st.bounty).length}` : ""}</div>`;
  return `<section class="sheetcard" style="gap:8px"><div class="eyebrow">🗡 Wochenduell · ${fmtDate(c.ws)} – ${fmtDate(dayAdd(c.ws, 6))}</div>${body}
    <details class="small muted"><summary>So funktioniert's</summary>Montags werden drei Herausforderer ausgelost: sicher (≈ 65 %), ausgeglichen (≈ 45 %) und riskant (≈ 25 %), gemessen an deiner Form der letzten 14 Tage. Am Sonntag um 18 Uhr entscheidet deine Wochenform – der Schnitt deiner Tageswertungen von Montag bis zum Kampf, wie im Turnier. Der Gegner hat seine eigene Wochenform. Sieg: sicher nur eine gewöhnliche Truhe, ausgeglichen 2 Ø-Tage Gold und eine seltene Truhe, riskant 4 Ø-Tage Gold und eine epische Truhe. Wer dich besiegt, bekommt ein Kopfgeld (+50 % Gold je Niederlage, höchstens ×2,5) und taucht bevorzugt wieder auf.</details></section>`;
}
/* Zeile in der Ruhmeshalle */
function wdHallLine() { const st = S && S.wd; if (!st) return ""; const n = Object.keys(st.beaten || {}).length; if (!n && !(st.best >= 2)) return "";
  return `<div class="small" style="margin:6px 0 0">🗡 Wochenduell: <b>${n}</b> Rivalen bezwungen${st.best >= 2 ? ` · beste Serie ×${st.best}` : ""}</div>`; }
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act='wdpick']"); if (!b || !S) return;
  const c = wdState().cur; if (!c || !c.offers || c.pick || Date.now() > wdDeadline(c.ws)) { render(); return; }
  const o = c.offers[+b.dataset.id], r = o && RIVALS.find(x => x[0] === o.id); if (!o || !r) return;
  if (!armed(b, `${rivalName(r)} herausfordern?`)) return;
  c.pick = Object.assign({}, o); touch(); render(); toast(`🗡 Herausforderung angenommen: Sonntag ${WDU.hour} Uhr gegen <b>${esc(rivalName(r))}</b>. Jetzt zählt deine Woche.`);
});
