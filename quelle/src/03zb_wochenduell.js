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
/* 3.208 (Pauls Wunsch): Stufen heißen nach deiner Rolle – Favorit, Offen, Außenseiter (vorher Sicher, Ausgeglichen, Riskant; 64 % sind nicht „sicher“).
   amp: Im Wochenduell zählt die Abweichung der Wochenform von deiner normalen Form (der letzten 14 Tage) 1,5-fach – die Woche soll den Kampf entscheiden. */
const WDU = { tiers: [[0.65, "Favorit", 1, 0], [0.45, "Offen", 2, 2], [0.55, "Außenseiter", 3, 4]], amp: 1.5, /* Außenseiter: Ziel 55 % bei sehr guter Woche (3.206) */ form: 0.08, hour: 18, bountyMax: 3, bountyX: 0.5, good: 0.8, refDays: 14 };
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
/* 3.205: Tränke wirken auch im Wochenduell – Kampfelixier, Konzentrationstrank und Trank der Meisterschaft am Kampftag (Sonntag),
   der Heldentrank im nächsten K.-o.-Kampf oder Wochenduell (was zuerst kommt) */
function wdBoosts(t, key) {
  const b = typeof tourBoosts === "function" ? tourBoosts(t, false, key) : { gap: 0, dT: 0 }, P = (S && S.potions) || [];
  const held = P.find(p => p.id === "held" && p.t <= t && (!p.used || p.used === key)); if (held) b.dT += POTIONS.find(x => x.id === "held").T;
  b.held = held || null; return b;
}
const wdKey = c => `wd:${c.ws}`;
/* Siegchance wie im Turnier; bo: Tränke {gap, dT}, skO: Fähigkeiten (Standard: am Kampftag, mit Trank der Meisterschaft, falls getrunken) */
const wdMem = {};
function wdOdds(id, To, W, t, n = 600, bo = null, skO0 = undefined, W0 = null) {   // W0: normale Form (3.208, Wochenform zählt 1,5-fach um sie herum)
  const v = tourMyVec(), KW = duelF(v), gap = (bo && bo.gap) || 0, dT = (bo && bo.dT) || 0, skO = skO0 !== undefined ? skO0 : typeof skParams === "function" ? skParams(t, true) : null;
  const key = `${ver}|${id}|${r1(To)}|${Math.round(W * 400)}|${r1(KW)}|${n}|${r3(gap)}|${dT}|${JSON.stringify(skO)}|${W0 == null ? "" : Math.round(W0 * 400)}`; if (wdMem[key]) return wdMem[key];
  const Tw = tourTp(KW, tourWb(W, gap), 0), T0 = W0 == null ? Tw : tourTp(KW, W0, 0), Tp = T0 + (W0 == null ? 1 : WDU.amp) * (Tw - T0) + dT, A = tourShift(v, Tp), B = rivalFitVec(id, rvProf(id) || [6, 6, 6, 6, 6], To), skB = typeof rivalSk === "function" ? rivalSk(B, To, id) : null;
  const gs = typeof gearSk === "function" ? gearSk() : null;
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
/* 3.206 (Pauls Wunsch): „Riskant“ wird an einer sehr guten Woche gemessen – holt deine Wochenform knapp die Hälfte des Abstands zwischen deiner
   Form der letzten 14 Tage und 100 % auf (höchstens 97 %), soll es ≈ 55 % Siegchance haben; bei normaler Form bleibt es schwer (höchstens ≈ 36 %). So lohnt sich harter Einsatz: In einer sehr guten Woche bringt
   „Riskant“ im Schnitt am meisten (≈ 0,55 × (4 + 1,9) ≈ 3,2 Ø-Tage gegen ≈ 1,9 bei „Ausgeglichen“). Sicher und Ausgeglichen bleiben an der normalen Form. */
const wdGoodW = W => Math.max(W, Math.min(0.97, W + 0.45 * (1 - W)));   // „sehr gute Woche“: knapp die Hälfte des Abstands zu 100 % aufgeholt (50 → 73, 77 → 87, 85 → 92)
function wdMakeOffers(ws) {
  const st = wdState(), t = wdFight(ws), W = wdRefW(ws), WG = wdGoodW(W), Tp = tourTp(duelF(tourMyVec()), W, 0);
  let cands = wdPool().map(r => ({ id: r[0], To: wdTo(r, ws) })).filter(c => c.To > Tp - 12 && c.To < Tp + 20).sort((a, b) => Math.abs(a.To - Tp - 3) - Math.abs(b.To - Tp - 3)).slice(0, 36);
  if (cands.length < 3) cands = wdPool().map(r => ({ id: r[0], To: wdTo(r, ws) })).sort((a, b) => Math.abs(a.To - Tp - 3) - Math.abs(b.To - Tp - 3)).slice(0, 12);
  for (const c of cands) { c.p = wdOdds(c.id, c.To, W, t, 300, null, undefined, W).p; c.pG = wdOdds(c.id, c.To, WG, t, 300, null, undefined, W).p; }
  const used = new Set(), offers = [], cost = (c, i) => i === 2 ? Math.abs(c.pG - WDU.tiers[2][0]) + 2 * Math.max(0, c.p - 0.36) : Math.abs(c.p - WDU.tiers[i][0]);
  for (const i of [2, 1, 0]) {   // Riskant zuerst – dort sind die passenden Gegner am knappsten
    const tg = WDU.tiers[i][0], m = i === 2 ? "pG" : "p", Wm = i === 2 ? WG : W;
    let best = null; for (const c of cands) if (!used.has(c.id) && (!best || cost(c, i) < cost(best, i))) best = c;
    if (!best) continue; const o = { id: best.id, tier: i, To: best.To, p0: best.p, pG: best.pG };
    if (Math.abs(best[m] - tg) > 0.12) {   // ganz oben/unten: Gegner in Bestform bzw. geschwächt, bis die Stufe passt
      let lo = best.To - 14, hi = best.To + 14; for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2, p = wdOdds(best.id, mid, Wm, t, 300, null, undefined, W).p; if (p > tg) lo = mid; else hi = mid; }
      o.To = (lo + hi) / 2; o.p0 = wdOdds(best.id, o.To, W, t, 300, null, undefined, W).p; o.pG = wdOdds(best.id, o.To, WG, t, 300, null, undefined, W).p; o.adj = Math.sign(o.To - best.To);
    }
    used.add(best.id); offers[i] = o;
  }
  /* Kopfgeld: offene Rechnungen kommen bevorzugt wieder */
  for (const [id, n] of Object.entries(st.bounty || {}).sort((a, b) => b[1] - a[1])) {
    if (offers.some(o => o && o.id === id)) { offers.find(o => o && o.id === id).bounty = n; continue; }
    const r = RIVALS.find(x => x[0] === id); if (!r) continue; const To = wdTo(r, ws), p = wdOdds(id, To, W, t, 300, null, undefined, W).p, pG = wdOdds(id, To, WG, t, 300, null, undefined, W).p; if (p < 0.1 || p > 0.8) continue;
    const k = p >= 0.55 ? 0 : p >= 0.37 ? 1 : 2;
    if (offers[k] && offers[k].bounty) continue; offers[k] = { id, tier: k, To, p0: p, pG, bounty: n }; break;
  }
  return { W, WG, offers: offers.filter(Boolean) };
}
/* 3.206: einmalig – ein schon angenommenes „Riskant“ der laufenden Woche auf die neue Regel bringen (≈ 55 % bei sehr guter Woche) */
function wdRecal(c) {
  if (!c.W0) return; const WG = wdGoodW(c.W0), t = wdFight(c.ws); c.WG = Math.round(WG * 1000) / 1000;
  for (const o of [...(c.offers || []), c.pick].filter(Boolean)) {
    o.pG = wdOdds(o.id, o.To, WG, t, 300, null, undefined, c.W0).p;
    if (o.tier !== 2 || Math.abs(o.pG - 0.55) <= 0.05) continue;
    let lo = o.To - 14, hi = o.To + 14; for (let k = 0; k < 9; k++) { const m = (lo + hi) / 2, p = wdOdds(o.id, m, WG, t, 300, null, undefined, c.W0).p; if (p > 0.55) lo = m; else hi = m; }
    o.To = (lo + hi) / 2; o.p0 = wdOdds(o.id, o.To, c.W0, t, 300, null, undefined, c.W0).p; o.pG = wdOdds(o.id, o.To, WG, t, 300, null, undefined, c.W0).p;
  }
}
function wdTick(now = Date.now()) {
  if (!S || !S.createdAt) return; const st = wdState(), ws = weekStart(now);
  const c = st.cur;
  /* 3.207 (Pauls Wunsch): nach der Regeländerung die laufende Woche neu auslosen und die Wahl freigeben, solange noch gewählt werden kann */
  if (c && c.offers && c.offers.length && (c.v || 0) < 3 && !c.res) {
    if (now <= wdDeadline(c.ws)) { c.offers = null; delete c.pick; delete c.W0; delete c.WG; c.redo = 1; } else { try { wdRecal(c); } catch (e) {} }
    c.v = 3; touch();
  }
  /* 3.208: Wochenform zählt 1,5-fach – „sehr gute Woche“ der laufenden Auswahl neu rechnen (Gegner bleiben) */
  if (c && c.offers && c.offers.length && c.v === 3 && !c.res && c.W0) { const WG = wdGoodW(c.W0), t = wdFight(c.ws); for (const o of [...c.offers, c.pick].filter(Boolean)) o.pG = wdOdds(o.id, o.To, WG, t, 300, null, undefined, c.W0).p; c.v = 4; touch(); }
  if (c && c.offers && !c.pick && now > wdDeadline(c.ws)) c.pick = Object.assign({ auto: true }, c.offers[1] || c.offers[0]);
  if (c && c.pick && !c.res && now >= wdFight(c.ws)) wdResolve(c);
  if (!st.cur || st.cur.ws < ws) { if (st.cur && st.cur.res) { st.hist.push(st.cur); st.hist = st.hist.slice(-52); } st.cur = { ws, offers: null }; touch(); }
}
/* 3.211 (Pauls Wunsch): Jeder 5. Sieg als Außenseiter bringt zusätzlich 1 Fähigkeitspunkt in den freien Topf (≈ 3 im Jahr) */
const WD_SK_EVERY = 5, wdSkPts = () => (S && S.wd && S.wd.skp) || 0, wdAuLeft = () => WD_SK_EVERY - (((S && S.wd && S.wd.au) || 0) % WD_SK_EVERY);
function wdResolve(c) {
  const st = wdState(), t = wdFight(c.ws), wf = wdWeekForm(c.ws, t), bo = wdBoosts(t, wdKey(c)), o = wdOdds(c.pick.id, c.pick.To, wf.W, t, 1000, bo, undefined, c.W0 ?? null), r = RIVALS.find(x => x[0] === c.pick.id);
  if (bo.held && !bo.held.used) bo.held.used = wdKey(c);   // Heldentrank verbraucht
  const win = tourHash("wdu", c.ws, c.pick.id) < o.p, nm = r ? rivalName(r) : c.pick.id, tier = WDU.tiers[c.pick.tier];
  c.res = { win, p: Math.round(o.p * 1000) / 1000, W: Math.round(wf.W * 1000) / 1000, Tp: r1(o.Tp), To: r1(o.To), t, pot: bo.dT - (bo.ueb || 0) || bo.gap ? 1 : 0 }; if (bo.ueb) c.res.uv = bo.ueb;   // 3.236
  const e = { id: uid(), t, k: "tour", wd: true, his: true, name: "", g: 0 };
  if (win) {
    const bx = 1 + WDU.bountyX * (c.pick.bounty || 0), D = Math.max(10, rewardStats().avgDay || 0);
    e.g = goldCfg().on && tier[3] ? Math.max(1, Math.round(D * tier[3] * bx)) : 0;
    e.name = `Wochenduell: Sieg gegen ${nm} (${tier[1]}${c.pick.bounty ? ` · Kopfgeld ×${fmt1(bx)}` : ""})`;
    addChest(S, tier[2], `Wochenduell: Sieg gegen ${nm}`);
    st.beaten[c.pick.id] = (st.beaten[c.pick.id] || 0) + 1; st.streak = (st.streak || 0) + 1; st.best = Math.max(st.best || 0, st.streak); delete st.bounty[c.pick.id];
    c.res.g = e.g;
    if (c.pick.tier === 2) { st.au = (st.au || 0) + 1; if (st.au % WD_SK_EVERY === 0) { st.skp = (st.skp || 0) + 1; c.res.sk = 1; e.name += " · ✨ +1 Fähigkeitspunkt (5. Außenseiter-Sieg)"; } }
  } else {
    st.bounty[c.pick.id] = Math.min(WDU.bountyMax, (st.bounty[c.pick.id] || 0) + 1); st.streak = 0;
    e.name = `Wochenduell: Niederlage gegen ${nm} (${tier[1]}) · Kopfgeld steigt auf ×${fmt1(1 + WDU.bountyX * st.bounty[c.pick.id])}`;
  }
  const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk); touch();
  setTimeout(() => toast(win ? `🗡 <b>Wochenduell gewonnen</b> gegen ${esc(nm)}${e.g ? ` · +${fmt(e.g)} Gold` : ""} · ${WD_TIER_N[tier[2] - 1]} Truhe${c.res.sk ? " · ✨ +1 Fähigkeitspunkt" : ""}${st.streak >= 2 ? ` · Serie ×${st.streak}` : ""}` : `🗡 Wochenduell verloren gegen ${esc(nm)} (Chance ${Math.round(o.p * 100)} %) · Kopfgeld ×${fmt1(1 + WDU.bountyX * st.bounty[c.pick.id])} für die Revanche`), 900);
}
function wdReward(o) { const D = Math.max(10, rewardStats().avgDay || 0), tier = WDU.tiers[o.tier], bx = 1 + WDU.bountyX * (o.bounty || 0);
  return `${goldCfg().on && tier[3] ? `+${fmt(Math.round(D * tier[3] * bx))} Gold · ` : tier[3] ? "" : "nur "}${WD_TIER_N[tier[2] - 1]} Truhe${o.bounty && tier[3] ? ` · 🎯 Kopfgeld ×${fmt1(bx)}` : ""}${o.tier === 2 ? ` · ✨ ${wdAuLeft() === 1 ? "+1 Fähigkeitspunkt" : `noch ${wdAuLeft()} Siege bis +1 Fähigkeitspunkt`}` : ""}`; }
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
    body += `<div class="small">${last.res.win ? "✅" : "❌"} Letzten Sonntag: <b>${last.res.win ? "Sieg" : "Niederlage"}</b> gegen ${esc(r ? rivalName(r) : "?")} · Chance war ${Math.round(last.res.p * 100)} %${last.res.g ? ` · +${fmt(last.res.g)} Gold` : ""}${last.res.sk ? " · ✨ +1 Fähigkeitspunkt" : ""}</div>`; }
  if (!c.offers) {
    body += `<div class="small muted">Die Herausforderer der Woche werden ausgelost …</div>`;
    if (!wdBusy) { wdBusy = true; setTimeout(() => { try { const x = wdMakeOffers(c.ws); c.offers = x.offers; c.W0 = Math.round(x.W * 1000) / 1000; c.WG = Math.round(x.WG * 1000) / 1000; c.v = 4; touch(); } catch (e) { console.error(e); c.offers = []; } wdBusy = false; render(); }, 60); }
  } else if (!c.offers.length) body += `<div class="small muted">Diese Woche gibt es keinen passenden Herausforderer.</div>`;
  else if (!c.pick) {
    if (c.redo && !c.pick) body += `<div class="small">🔄 Nach der neuen Regel für den Außenseiter neu ausgelost – deine bisherige Wahl ist zurückgenommen.</div>`;
    body += `<div class="small muted">Wähle bis Dienstag 23:59 deinen Herausforderer, sonst gilt „Offen“.<span class="erk"> Siegchance bei deiner Form der letzten 14 Tage (${fmt((c.W0 || 0) * 100)} %) – am Sonntag zählt deine Wochenform.</span></div><div style="display:grid;gap:8px">`;
    c.offers.forEach((o, i) => { const r = RIVALS.find(x => x[0] === o.id); if (!r) return; const tier = WDU.tiers[o.tier];
      body += `<div style="display:flex;align-items:center;gap:8px;border:1px solid var(--line);border-radius:12px;padding:8px 10px"><button type="button" class="link" data-act="wdinfo" data-id="${i}" style="display:flex;align-items:center;gap:10px;text-align:left;flex:1;min-width:0;color:inherit" aria-label="${esc(rivalName(r))}: Duell ansehen">${wdAvatar(o.id)}
        <span style="flex:1;min-width:0"><b style="overflow-wrap:anywhere">${esc(rivalName(r))} ›</b><span class="small muted" style="display:block">${tier[1]} · Siegchance ≈ <b class="num">${Math.round(o.p0 * 100)} %</b>${o.pG != null && c.WG ? ` · sehr gute Woche (${fmt(c.WG * 100)} %) ≈ <b class="num">${Math.round(o.pG * 100)} %</b>` : ""}${o.adj > 0 ? " · in Bestform" : o.adj < 0 ? " · geschwächt" : ""}</span><span class="small muted" style="display:block">${wdReward(o)}</span></span></button><button type="button" class="btn" data-act="wdpick" data-id="${i}" style="width:auto;padding:8px 12px;font-size:14px;flex:none">Wählen</button></div>`; });
    body += `<div class="erk small muted">Tippe auf einen Gegner: Fähigkeiten, Kampfstil, bester Hebel und was Wochenform und Tränke bringen.</div>`;
    body += `</div>`;
  } else {
    const r = RIVALS.find(x => x[0] === c.pick.id), nm = r ? rivalName(r) : "?";
    if (c.res) body += `<div style="display:flex;align-items:center;gap:10px" data-act="wdinfo" data-id="p" role="button">${wdAvatar(c.pick.id)}<div style="flex:1;min-width:0"><b>${c.res.win ? "✅ Sieg" : "❌ Niederlage"} gegen ${esc(nm)}</b><div class="small muted">Chance war ${Math.round(c.res.p * 100)} % · Wochenform ${fmt(c.res.W * 100)} %${c.res.uv ? ` · ★ Überwindung +${c.res.uv}` : ""}${c.res.g ? ` · +${fmt(c.res.g)} Gold` : ""}${c.res.sk ? " · ✨ +1 Fähigkeitspunkt" : ""}${!c.res.win && st.bounty[c.pick.id] ? ` · 🎯 Kopfgeld ×${fmt1(1 + WDU.bountyX * st.bounty[c.pick.id])}` : ""}</div><div class="small muted">Neue Herausforderer ab Montag.</div></div></div>`;
    else {
      const wf = wdWeekForm(c.ws, now), bo = wdBoosts(t, wdKey(c)), o = wdOdds(c.pick.id, c.pick.To, wf.W, t, 600, bo, undefined, c.W0 ?? null), rest = 7 - wf.n;   // heute bis Sonntag
      let pr = ""; if (rest > 0) { const Wg = Math.max(wf.W, (wf.sum + WDU.good * rest) / 7), og = wdOdds(c.pick.id, c.pick.To, Wg, t, 600, bo, undefined, c.W0 ?? null); if (og.p > o.p + 0.01) pr = ` · mit guten Tagen (80 %) bis Sonntag <b class="num">${Math.round(og.p * 100)} %</b>`; }
      body += `<div style="display:flex;align-items:center;gap:10px" data-act="wdinfo" data-id="p" role="button">${wdAvatar(c.pick.id)}<div style="flex:1;min-width:0"><b style="overflow-wrap:anywhere">Sonntag ${WDU.hour} Uhr gegen ${esc(nm)} ›</b>
        <div class="small muted">${WDU.tiers[c.pick.tier][1]}${c.pick.auto ? " (automatisch)" : ""} · Siegchance jetzt <b class="num" style="color:var(--ink)">${Math.round(o.p * 100)} %</b>${pr}</div>
        <div class="small muted">Wochenform ${fmt(wf.W * 100)} %${bo.dT - (bo.ueb || 0) || bo.gap > boostV("routine") / 100 + 1e-9 ? " · mit Trank" : ""} · ${wdReward(c.pick)}</div>${wdUebHtml(t, bo)}</div></div>`;
    }
  }
  body += `<div class="small muted">Bezwungen ${nB} von ${nP}${st.streak >= 2 ? ` · Serie ×${st.streak}` : ""}${st.best >= 2 ? ` · beste Serie ×${st.best}` : ""}${Object.keys(st.bounty || {}).length ? ` · offene Rechnungen ${Object.keys(st.bounty).length}` : ""}</div>`;
  return `<section class="sheetcard" style="gap:8px"><div class="eyebrow">🗡 Wochenduell · ${fmtDate(c.ws)} – ${fmtDate(dayAdd(c.ws, 6))}</div>${body}
    <details class="erk small muted"><summary>So funktioniert's</summary>Montags werden drei Herausforderer ausgelost, gemessen an deiner Form der letzten 14 Tage: als Favorit gewinnst du bei dieser Form ≈ 65 %, im offenen Kampf ≈ 45 %, als Außenseiter höchstens ≈ 36 % – mit einer sehr guten Woche (knapp die Hälfte des Abstands zu 100 % aufgeholt) ≈ 55 %. Ist deine Form niedriger, sind auch die Gegner schwächer. Am Sonntag um 18 Uhr entscheidet deine Wochenform – der Schnitt deiner Tageswertungen von Montag bis zum Kampf, wie im Turnier; was sie über oder unter deiner normalen Form liegt, zählt im Wochenduell 1,5-fach. Der Gegner hat seine eigene Wochenform. Sieg als Favorit: eine gewöhnliche Truhe, im offenen Kampf 2 Ø-Tage Gold und eine seltene Truhe, als Außenseiter 4 Ø-Tage Gold und eine epische Truhe. Wer dich besiegt, bekommt ein Kopfgeld (+50 % Gold je Niederlage, höchstens ×2,5) und taucht bevorzugt wieder auf. Jeder 5. Sieg als Außenseiter bringt zusätzlich 1 Fähigkeitspunkt in den freien Topf.</details></section>`;
}
/* 3.236: gilt die ★ Überwindung am Sonntag um 18 Uhr? */
function wdUebHtml(t, bo) { if (typeof uebAt !== "function" || !baTask()) return "";
  if (bo.ueb) return `<div style="margin-top:3px">${uebChip(bo.ueb)} <span class="small muted">gilt für den Kampf</span></div>`;
  const v = uebAt(t, uebTil(t), 1e9).v, cm = uebCapMin(v); return v ? `<div class="small muted">★ Überwindung: ${esc(baTask().name)} am Samstag oder Sonntag vor ${WDU.hour} Uhr bringt +2 Duelllevel${v > 2 ? `, täglich ab heute +${v}${cm ? ` (je ${cm} ${uebUnit()})` : ""}` : ""}.</div>` : ""; }
/* Zeile in der Ruhmeshalle */
function wdHallLine() { const st = S && S.wd; if (!st) return ""; const n = Object.keys(st.beaten || {}).length; if (!n && !(st.best >= 2)) return "";
  return `<div class="small" style="margin:6px 0 0">🗡 Wochenduell: <b>${n}</b> Rivalen bezwungen${st.best >= 2 ? ` · beste Serie ×${st.best}` : ""}</div>`; }
/* 3.205 (Pauls Wunsch): Gegner antippen – Duell-Blatt mit Fähigkeiten, Kampfstil, bestem Hebel, dazu Wochenform- und Trank-Szenarien */
function wdInfo(k) {
  const st = wdState(), c = st.cur; if (!c) return; const o = k === "p" ? c.pick : (c.offers || [])[+k]; if (!o) return;
  const r = RIVALS.find(x => x[0] === o.id); if (!r) return;
  const now = Date.now(), t = wdFight(c.ws), key = wdKey(c), wf = wdWeekForm(c.ws, Math.min(now, t)), done = c.res && k === "p";
  const W = done ? c.res.W : c.pick && k === "p" ? wf.W : Math.max(c.W0 || 0, wf.W), bo = wdBoosts(t, key), P = (id, f) => { const d = POTIONS.find(x => x.id === id); return d ? f(d) : null; };
  const q = (W2, b2, sk) => Math.round(wdOdds(o.id, o.To, W2, t, 600, b2 || bo, sk, c.W0 ?? null).p * 100), base = q(W);
  const fw = (tourHash("wdf", c.ws, o.id) * 2 - 1) * WDU.form;
  const ws = [0.6, 0.7, 0.8, 0.9, 1].map(x => `${fmt(x * 100)} % → <b class="num">${q(x)} %</b>`).join(" · ");
  const pt = [];
  P("elixier", d => pt.push(`${esc(d.name)} <b class="num">${q(W, { gap: bo.gap, dT: bo.dT + d.T })} %</b>`));
  P("fokus", d => pt.push(`${esc(d.name)} <b class="num">${q(W, { gap: bo.gap + d.gap, dT: bo.dT })} %</b>`));
  P("meister", d => { const sk = typeof skParams === "function" ? skParams(t, false, d) : null; if (sk) pt.push(`${esc(d.name)} <b class="num">${q(W, bo, sk)} %</b>`); });
  if (!bo.held) P("held", d => pt.push(`${esc(d.name)} <b class="num">${q(W, { gap: bo.gap, dT: bo.dT + d.T })} %</b>`));
  const uebTx = done || typeof uebAt !== "function" || !baTask() ? "" : (() => { const all = uebAt(t, uebTil(t), 1e9).v, one = uebAt(t, [dayStart(t)]).v, P2 = v => `<b class="num">${q(W, { gap: bo.gap, dT: bo.dT - (bo.ueb || 0) + v })} %</b>`;   // 3.236
    return `<span class="small">★ Überwindung: ${bo.ueb ? `+${bo.ueb} zählt schon mit` : `nur am Sonntag üben (+${one}) ${P2(one)}`}${all > Math.max(bo.ueb || 0, bo.ueb ? 0 : one) ? ` · täglich bis Sonntag (+${all}${uebCapMin(all) ? `, je ${uebCapMin(all)} ${uebUnit()}` : ""}) ${P2(all)}` : ""}</span>`; })();
  const extra = `<div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">Was du bis Sonntag ${WDU.hour} Uhr tun kannst</b>
    <span class="small">Wochenform: ${ws}</span>
    ${done ? "" : `<span class="small">Mit Trank am Sonntag (heute ${base} %): ${pt.join(" · ")}</span>`}
    ${uebTx}
    <span class="erk small muted">Die Wochenform ist der Schnitt deiner Tageswertungen von Montag bis zum Kampf (Tagesziele, Training der letzten 7 Tage, Haus, Rekorde) – der laufende Tag zählt nur, wenn er den Schnitt hebt. Kampfelixier, Konzentrationstrank und Trank der Meisterschaft musst du am Sonntag trinken, der Heldentrank wirkt im nächsten K.-o.-Kampf oder Wochenduell.</span></div>`;
  const fc = `Gerechnet mit ${done ? "deiner Wochenform beim Kampf" : c.pick && k === "p" ? "deiner Wochenform bis jetzt" : "deiner Form der letzten 14 Tage"} (${fmt(W * 100)} %)${bo.dT - (bo.ueb || 0) || bo.gap > boostV("routine") / 100 + 1e-9 ? " und deinen Tränken" : ""}${bo.ueb ? ` und ★ Überwindung +${bo.ueb}` : ""}. ${esc(rivalName(r))} hat diese Woche ${fw >= 0.02 ? "starke" : fw <= -0.02 ? "schwache" : "normale"} Form (${fw >= 0 ? "+" : "−"}${fmt1(Math.abs(fw * 100))} % des Abstands zu 100)${o.adj > 0 ? " und tritt in Bestform an" : o.adj < 0 ? " und ist geschwächt" : ""}.`;
  openDuel(o.id, null, { p: base / 100, To: o.To, W, t, gap: bo.gap, dT: bo.dT, ueb: bo.ueb || 0, when: `So ${fmtDate(dayAdd(c.ws, 6))} ${WDU.hour} Uhr · ${WDU.tiers[o.tier][1]}`, fc, extra });
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act='wdinfo']"); if (!b || !S) return; wdInfo(b.dataset.id); });
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act='wdpick']"); if (!b || !S) return;
  const c = wdState().cur; if (!c || !c.offers || c.pick || Date.now() > wdDeadline(c.ws)) { render(); return; }
  const o = c.offers[+b.dataset.id], r = o && RIVALS.find(x => x[0] === o.id); if (!o || !r) return;
  if (!armed(b, `${rivalName(r)} herausfordern?`)) return;
  c.pick = Object.assign({}, o); touch(); render(); toast(`🗡 Herausforderung angenommen: Sonntag ${WDU.hour} Uhr gegen <b>${esc(rivalName(r))}</b>. Jetzt zählt deine Woche.`);
});

/* 3.221: Kurzübersicht für Erledigen (Tab „Arena“) – führt den Tick aus, damit Ergebnisse auch ohne Besuch der Arena gebucht werden */
function wdTeaser(now = Date.now()) {
  if (!S || !S.createdAt) return null; wdTick(); const st = wdState(), c = st.cur; if (!c) return null;
  const nm = id => { const r = RIVALS.find(x => x[0] === id); return r ? rivalName(r) : "?"; };
  const last = !c.pick && st.hist.length ? st.hist[st.hist.length - 1] : null;
  if (c.res) return { tx: `${c.res.win ? "Sieg" : "Niederlage"} gegen ${nm(c.pick.id)}` };
  if (c.pick) return { tx: `Sonntag 18 Uhr gegen ${nm(c.pick.id)}` };
  if (now <= wdDeadline(c.ws) && (!c.offers || c.offers.length)) return { tx: `${last && last.res && now - last.res.t < 2 * DAY ? `${last.res.win ? "Sieg" : "Niederlage"} gegen ${nm(last.pick.id)} · ` : ""}Herausforderer wählen – bis Dienstag 23:59`, todo: true };
  return null;
}
