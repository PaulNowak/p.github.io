/* ========== Fokus (2.40, Pauls Wunsch „die größten Lücken einbauen“, siehe grind-verbesserungen-2026-12.md) ==========
   1. Nächster Schritt: genau eine Empfehlung oben in Erledigen, nach Tageszeit (Ins Bett, Aufgewacht, Messung) oder nach
      den meisten XP pro Minute (echte Rechnung: ein Probe-Eintrag wird kurz eingefügt und das Ziel-Level verglichen).
   2. Messung fällig: Kraft und Ausdauer alle 4 Wochen, Finanzen monatlich.
   3. Rekord-Moment: neuer Bestwert bei einem eingetippten Messwert → Gold, ab +1 Level eine Truhe, Abzeichen.
   4. Serie neu: ein Tag zählt ab 50 % der Tagesziele (einstellbar 50/65/80 %), alle 7 Tage ein Serienschutz (höchstens 2).
   5. Wochenrückblick: Montag bis Mittwoch als Karte in Erledigen, jederzeit im Verlauf.
   6. Erinnerungen: Kalender-Datei (.ics) mit Tageslicht, letztem Kaffee, Ins Bett, Wochenrückblick, Tests, Finanzen, Backup. */

/* ---------- Probe-Eintrag: Ziel-Level mit einem zusätzlichen Eintrag, Zustand danach unverändert ----------
   Während der Probe gilt eine eigene Versionsmarke, damit kein Zwischenspeicher Probe-Werte für eine echte Version hält. */
/* Tage und Wochen weiterzählen, auch über die Zeitumstellung (23 oder 25 Stunden) */
const dayAdd = (d, k) => dayStart(d + k * DAY + 12 * 3600e3), weekAdd = (ws, k) => weekStart(ws + k * 7 * DAY + 12 * 3600e3);
let SIMN = 0;
/* Beide Seiten (ohne und mit Probe-Eintrag) werden frisch gerechnet, damit nur der Eintrag den Unterschied macht. */
function simLevel(t, extra) {
  const v0 = ver, c0 = CACHE, mk = monthKey(t), had = !!LOGS[mk];
  ver = "sim" + (++SIMN); CACHE = null; if (extra) (LOGS[mk] = LOGS[mk] || []).push(extra);
  try { return targetLevels().char; }
  finally { if (extra) { const k = LOGS[mk].indexOf(extra); if (k >= 0) LOGS[mk].splice(k, 1); if (!had && !LOGS[mk].length) delete LOGS[mk]; } ver = v0; CACHE = c0; }
}
const simGain = (tid, a, t = Date.now(), base = simLevel(t)) => (simLevel(t, { id: "sim", t, k: "task", task: tid, a }) - base) * XP_PER_LEVEL;

/* Erster Eintrag eines Tages (2.40): Mit dem ersten Gesundheits-Eintrag zählt der heutige Tag in den Gesundheits-Schnitten mit
   (vorher nur die Tage bis gestern), mit dem ersten Eintrag überhaupt gelten für Koffein und Essen keine Annahmen mehr.
   Bisher lag dieser Sprung allein auf dem ersten Eintrag (bei Paul z. B. Gua Sha −11.231 XP am 08.12., Schritte −10.331 XP am 07.12.).
   Jetzt wird vorher ein leerer Eintrag (Menge 0) mitgerechnet: Der Eintrag bekommt nur, was er selbst bewirkt. */
function dayActive(t) { const d0 = dayStart(t); for (const mk in LOGS) for (const e of LOGS[mk]) if (!e.his && !e.tilg && !(e.eq && e.eq.auto) && !e.energy && e.t >= d0 && e.t < d0 + DAY) return true; return false; }
/* Aufgabe für den leeren Eintrag: zählt nur über Mengen (nicht „Ins Bett“ oder Koffein, dort zählt schon das Vorhandensein) */
function healthAnchorTid() { const no = new Set([...(S.nodes.ghBettZt?.src || []), ...(S.nodes.ghKoffe1?.src || [])]); const w = firstSrc("ghWasser"); return w && !no.has(w) ? w : healthSrc().find(t => S.tasks[t] && !no.has(t)) || null; }
function dayAnchor(t, taskId) {
  const now = Date.now(); if (dayStart(t) !== dayStart(now)) return null;
  if (taskId && healthSrc().includes(taskId) && !healthToday(now)) { const a = healthAnchorTid(); if (a) return { id: "anchor", t: now, k: "task", task: a, a: 0 }; }
  return dayActive(now) ? null : { id: "anchor", t: now, k: "anchor" };
}
function firstOfDayTarget(t, taskId) {
  const e = dayAnchor(t || Date.now(), taskId); if (!e) return targetLevels();
  const mk = monthKey(e.t), had = !!LOGS[mk]; (LOGS[mk] = LOGS[mk] || []).push(e); touch();
  try { return targetLevels(); } finally { const k = LOGS[mk].indexOf(e); if (k >= 0) LOGS[mk].splice(k, 1); if (!had && !LOGS[mk].length) delete LOGS[mk]; touch(); }
}

/* ---------- 2. Messungen ---------- */
const MEASURE = [
  { id: "kraft", name: "Kraft-Test", open: "181f50d7012026", ids: () => Object.keys(LOCKS["181f50d7012026"] || {}), every: 28, what: "Übungen", one: "Übung" },
  { id: "ausd", name: "Ausdauer-Test", open: "281f50d7012026", ids: () => Object.keys(LOCKS["281f50d7012026"] || {}), every: 28, what: "Tests", one: "Test" },
  { id: "fin", name: "Finanzen aktualisieren", open: "stNetto1", ids: () => ["stNetto1", "05ad260a"], every: 30, what: "Werte", one: "Wert", hint: "Vermögen und Rücklagen" }
];
const lastMeasured = id => { let t = 0; for (const p of S.nodes[id]?.hist || []) if (p[0] > t) t = p[0]; return t || null; };
function measureState(now = Date.now()) {
  const out = [];
  for (const g of MEASURE) {
    if (g.id === "kraft" && !(S.settings && S.settings.kraftRem)) continue;   // 3.17: Kraft-Test-Erinnerung nur, wenn eingeschaltet (Standard aus)
    const ids = g.ids().filter(id => S.nodes[id]); if (!ids.length) continue;
    const last = ids.map(lastMeasured), due = ids.filter((id, k) => !last[k] || now - last[k] >= g.every * DAY);
    const next = Math.min(...last.map(t => (t || now) + g.every * DAY)), seen = last.filter(Boolean), oldest = seen.length ? Math.min(...seen) : 0;
    out.push({ g, ids, due, next, days: oldest ? Math.floor((now - oldest) / DAY) : null });
  }
  return out;
}
const measureGroupOf = id => MEASURE.find(g => g.ids().includes(id)) || null;

/* ---------- 3. Rekord-Moment ---------- */
const prLower = n => goalOf(n) < refOf(n);
const prBetter = (n, a, b) => prLower(n) ? a < b - 1e-9 : a > b + 1e-9;
/* 2.82 (Pauls Wunsch): Rekord und Bestätigung zählen gegen den Bestwert der letzten 12 Monate, damit ein alter Spitzenwert nicht für immer sperrt.
   Der Allzeit-Bestwert wird weiter angezeigt (prBestAll). Das Level bleibt der echte Messwert. */
const PR_WIN = 365;
function prBestAll(n, skipT, from = -Infinity) { let b = null, bt = null; for (const [t, v] of n.hist || []) if (t !== skipT && t >= from && isFinite(v) && (b == null || prBetter(n, v, b))) { b = v; bt = t; } return b == null ? null : { v: b, t: bt }; }
const prBest = (n, skipT) => prBestAll(n, skipT, Date.now() - PR_WIN * DAY);
const prEligible = n => n && n.kind === "wert" && !(typeof healthItem === "function" && healthItem(n.id)) && !AUTO_WERT[n.id] && !INPUTS[n.id];
const prLevel = (n, v) => levelForValue(Object.assign({}, n, { cur: v }));
/* ---------- Annahmen (3.214, Paul: „Die hinterlegten Werte für 1 km und 5 km sind nur Annahmen, bisher habe ich keinen Lauf absolviert. Jeder Messwert sollte dann
   als neuer Bestwert zählen, auch wenn er runter ziehen sollte“) ----------
   n.est = {v, t}: Der Wert ist geschätzt und trägt vorerst das Level, steht aber nicht in n.hist (kein Bestwert, keine letzte Messung, keine Etappe).
   Der erste echte Wert ersetzt ihn und gilt immer als Rekord (e.first, e.pr.f). Liegt er unter der Annahme, sinkt das Level, aber es gibt keine Minus-XP:
   Es war keine Leistung, die verloren geht. Danach gelten die normalen Regeln. */
const EST_RUNS = ["2e9072ac", "1a52b79d"], EST_BIS = new Date(2026, 11, 29, 11, 0, 0).getTime();
function estRuns() {
  for (const id of EST_RUNS) { const n = S.nodes[id]; if (!n || n.est || n.cur == null) continue;
    const h = n.hist || [], alt = h.filter(p => p[0] < EST_BIS), neu = h.filter(p => p[0] >= EST_BIS);
    n.hist = neu; if (!neu.length) n.est = { v: n.cur, t: alt.length ? alt[alt.length - 1][0] : null }; }
  for (const mk in LOGS) { let ch = false; for (const e of LOGS[mk]) if (e.k === "wert" && EST_RUNS.includes(e.node) && e.t < EST_BIS && !e.est) { e.est = 1; ch = true; } if (ch) saveLog(mk); }
}
/* In setValue nach den XP: Rekord-Level des Attributs auf den echten Stand senken, damit spätere Fortschritte wieder zählen */
function estDone(n, e, est) {
  e.first = { v: est.v, t: est.t }; if (e.xl < 0) { e.xl = 0; delete e.xa; }
  touch(); const r = rootOfNode(n.id), L = r && model().info[r] ? Math.floor(model().info[r].level) : null;
  if (S.best && L != null && S.best[r] > L) { e.first.b = [r, S.best[r], L]; S.best[r] = L; }
}
function estUndo(n, e) {
  n.hist = (n.hist || []).filter(p => !(p[0] === e.t && p[1] === e.to)); const b = e.first.b; if (b && S.best && S.best[b[0]] === b[2]) S.best[b[0]] = b[1];
  if (n.hist.length) n.cur = n.hist[n.hist.length - 1][1]; else { n.cur = e.from; n.est = { v: e.first.v, t: e.first.t }; }
}
/* Laufzeiten: „32:30“ = 1.950 s */
const isSec = n => !!n && n.unit === "s", minSec = s => { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const parseWert = (n, s) => { const m = isSec(n) && /^\s*(\d+):([0-5]?\d)(?:[.,]\d+)?\s*$/.exec(String(s)); return m ? +m[1] * 60 + +m[2] : parseNum(s); };
/* Nach setValue aufrufen; best = Bestwert vor dem Eintrag. Gold ≈ ¼ bis 2½ Tage Gold je nach Level-Sprung, ab +1 Level Truhe. */
function prReward(res, n, best) {
  const e = res && res.entry, first = e && e.first; if (!e || !(first || (best && prBetter(n, e.to, best.v)))) return;
  const ref = first ? first.v : best.v, d = Math.max(0, prLevel(n, e.to) - prLevel(n, ref)), g = goldCfg();
  e.pr = { b: ref, d: Math.round(d * 10) / 10 }; if (first) e.pr.f = 1;
  else { const all = prBestAll(n, e.t); if (all && !prBetter(n, e.to, all.v)) e.pr.y = 1; }   // Jahresrekord: über dem 12-Monats-, nicht über dem Allzeit-Bestwert
  if (g.on) { const D = Math.max(10, rewardStats().avgDay || 0); e.g = (e.g || 0) + Math.round(D * (clamp(0.25 + 0.5 * d, 0.25, 2.5) + perkV("rekord")));   // + Rekordjäger (2.53)
    if (g.chests && d >= 1) addChest(e, d >= 3 ? 2 : 1, `Rekord: ${n.name}`); }
  touch(); saveState(); saveLog(monthKey(e.t));
  res.badges = (res.badges || []).concat(checkBadges());
}
const prCount = () => { let c = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.pr) c++; return c; };
/* ---------- Bestwert-Bestätigung (2.44, Pauls Idee „wiederholte Erfolge im Bereich der Bestwerte geben XP“) ----------
   Kraft- und Ausdauer-Test: Eine Messung ab 97,5 % des Bestwerts (Zeiten bis 102,5 %), die kein neuer Rekord ist, bringt
   Bonus-XP = 1 Level dieses Messwerts (Anteil am Charakter × 10.000), z. B. Kreuzheben 500, Klimmzüge 300, Farmers Walk 200.
   Höchstens einmal je Messwert in 28 Tagen (ein Rekord in dieser Zeit zählt mit). Dazu etwas Gold. Hintergrund
   (grind-xp-realistisch.md): Mit Training verfallen die Kraftwerte nicht, ein gleich guter Test gab bisher 0 XP. */
const CF_PCT = 0.025, CF_DAYS = 28;
const cfGroup = n => { const g = n && measureGroupOf(n.id); return !!g && (g.id === "kraft" || g.id === "ausd"); };
const cfEligible = n => prEligible(n) && cfGroup(n);
function charShare(id) { const m = model(); let s = 1, x = S.nodes[id], g = 0; while (x && g++ < 50) { s *= m.info[x.id]?.share || 0; x = S.nodes[x.parent]; } return s; }
function rootOfNode(id) { let x = S.nodes[id], g = 0; while (x && x.parent && S.nodes[x.parent] && g++ < 50) x = S.nodes[x.parent]; return x ? x.id : null; }
const cfXp = id => Math.round(charShare(id) * XP_PER_LEVEL);
const cfLimit = (n, best) => prLower(n) ? best.v * (1 + CF_PCT) : best.v * (1 - CF_PCT);
const cfReached = (n, v, best) => prLower(n) ? v <= cfLimit(n, best) + 1e-9 : v >= cfLimit(n, best) - 1e-9;
function cfLast(id, skip) { let t = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e !== skip && e.k === "wert" && e.node === id && (e.cf || e.pr) && e.t > t) t = e.t; return t || null; }
const cfNext = (id, skip) => { const t = cfLast(id, skip); return t ? t + CF_DAYS * DAY : null; };
/* Nach setValue (und prReward) aufrufen; best = Bestwert vor dem Eintrag. */
function cfReward(res, n, best) {
  const e = res && res.entry; if (!e || !best || e.pr || e.his || !cfEligible(n)) return;
  if (prBetter(n, e.to, best.v) || !cfReached(n, e.to, best)) return;
  const nx = cfNext(n.id, e); if (nx && nx > e.t) return;
  const x = cfXp(n.id), root = rootOfNode(n.id); if (!(x > 0) || !root) return;
  e.cf = { b: best.v, x };
  e.xl = (e.xl || 0) + x; const xa = e.xa || []; const k = xa.find(a => a[0] === root); if (k) k[1] += x; else xa.push([root, x]); e.xa = xa;
  const g = goldCfg(); if (g.on) { const D = Math.max(10, rewardStats().avgDay || 0); e.g = (e.g || 0) + Math.round(D * (0.15 + perkV("bestaetigt"))); }   // + Beständigkeit (2.53)
  touch(); saveState(); saveLog(monthKey(e.t));
  res.badges = (res.badges || []).concat(checkBadges());
}
/* ---------- Fortschritt (2.82, Pauls Wunsch „Werte über dem aktuellen Messwert belohnen“) ----------
   Kraft- und Ausdauer-Test besser als die letzte Messung (nicht der durch Verfall gesunkene Wert), aber kein Rekord und keine Bestätigung:
   Gold ≈ 0,1–0,5 Tagesgold nach Level-Sprung, in der Turnier-Tageswertung +5 % (3.17, Pauls Wunsch; bis 3.16 wie eine Bestätigung +10 %). Höchstens einmal je Messwert in 28 Tagen
   (ein Test alle 4 Wochen; Auf und Ab bringt so nichts). Das Level bleibt der echte Messwert (die XP kommen wie immer aus dem Level-Einfluss). */
const FX_DAYS = 28;
function fxRef(n, skipT, now = Date.now()) {
  const h = (n.hist || []).filter(p => p[0] !== skipT && p[0] <= now && isFinite(p[1])); if (!h.length) return null;
  const r = h.reduce((a, p) => p[0] > a[0] ? p : a, h[0]); return { v: r[1], t: r[0] };
}
function fxLast(id, skip) { let t = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e !== skip && e.k === "wert" && e.node === id && e.fx && e.t > t) t = e.t; return t || null; }
const fxNext = (id, skip) => { const t = fxLast(id, skip); return t ? t + FX_DAYS * DAY : null; };
function fxReward(res, n, ref) {
  const e = res && res.entry; if (!e || !ref || e.pr || e.cf || e.his || !cfEligible(n) || !prBetter(n, e.to, ref.v)) return;
  const nx = fxNext(n.id, e); if (nx && nx > e.t) return;
  const d = Math.max(0, prLevel(n, e.to) - prLevel(n, ref.v)); e.fx = { b: ref.v, d: Math.round(d * 10) / 10 };
  const g = goldCfg(); if (g.on) { const D = Math.max(10, rewardStats().avgDay || 0); e.g = (e.g || 0) + Math.round(D * clamp(0.1 + 0.25 * d, 0.1, 0.5)); }
  touch(); saveState(); saveLog(monthKey(e.t));
}
/* ---------- Leistungs-XP (3.190, Paul: „bei neuen Kraftwerten bekomme ich nur ca. 1000 XP, ich kann ja schlecht 120 davon pro Woche liefern“) ----------
   XP messen den Einfluss aufs Level: Kniebeugen +5 kg ≈ 1.800 XP, so viel wie ein paar Hausaufgaben, obwohl Wochen Training dahinterstecken. Neue Werte bei
   Kraft- und Ausdauer-Tests bringen deshalb zusätzlich Leistungs-XP, gemessen an deiner Durchschnittswoche (Basis des Wochenrennens):
   Rekord 5 % + 1,5 % je Level des Messwerts (höchstens 12 %), Fortschritt 2,5 % + 0,75 % (höchstens 6 %), Bestätigung 2,5 %.
   Je Übung zählt in 28 Tagen nur das beste Ergebnis (ein Rekord nach einem Fortschritt füllt auf), je Woche höchstens 40 % einer Durchschnittswoche.
   Eigenes Feld e.lp: zählt fürs Wochenrennen, „XP diese Woche“, Verlauf und Rückblick (weekXpOf). Level, Gold, Tore und die Level-Historie rechnen weiter mit xpOf. */
const LP = { pr: [0.05, 0.015, 0.12], fx: [0.025, 0.0075, 0.06], cf: [0.025, 0, 0.025], week: 0.4, days: 28 };
const lpOf = e => e.lp || 0, weekXpOf = e => xpOf(e) + lpOf(e) + (e.wp || 0), lpKind = e => e.pr ? "pr" : e.cf ? "cf" : e.fx ? "fx" : null;
const lpBase = t => { const ws = weekStart(t), wk = S.rivals && S.rivals.wk; return wk && wk.ws === ws && wk.base > 0 ? wk.base : weekBase(ws); };
function lpAmount(id, kind, d, t = Date.now(), skip = null) {
  const c = LP[kind], base = lpBase(t), ws = weekStart(t), from = dayAdd(dayStart(t), 1 - LP.days); let same = 0, week = 0;
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (!e.lp || e === skip || e.his) continue; if (e.node === id && e.t >= from && e.t <= t) same += e.lp; if (e.t >= ws && e.t < ws + 7 * DAY) week += e.lp; }
  return Math.max(0, Math.round(Math.min(base * clamp(c[0] + c[1] * (d || 0), c[0], c[2]) - same, base * LP.week - week)));
}
/* Nach prReward/cfReward/fxReward aufrufen */
function lpReward(e, n, kind = e && lpKind(e), d = e && kind && e[kind] ? e[kind].d : 0) {
  if (!e || e.his || e.lp || !kind || !n || !cfEligible(n)) return 0;
  const x = lpAmount(n.id, kind, d, e.t, e); if (!(x > 0)) return 0;
  e.lp = x; touch(); saveLog(monthKey(e.t)); return x;
}
/* Einmalig (rulesV 89): neue Werte der laufenden, noch nicht gewerteten Rennwoche nachtragen – auch solche, deren Fortschritt wegen der 28-Tage-Sperre nicht markiert ist */
function lpBackfill() {
  const wk = S.rivals && S.rivals.wk, ws = Math.min(weekStart(Date.now()), wk && wk.ws ? wk.ws : Infinity), es = []; let sum = 0, c = 0;
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "wert" && e.t >= ws && !e.his && !e.lp && S.nodes[e.node] && cfEligible(S.nodes[e.node])) es.push(e);
  for (const e of es.sort((a, b) => a.t - b.t)) { const n = S.nodes[e.node]; let k = lpKind(e), d = k && e[k] ? e[k].d : 0;
    if (!k) { const p = (n.hist || []).filter(h => h[0] < e.t && isFinite(h[1])).sort((a, b) => b[0] - a[0])[0]; if (!p || !prBetter(n, e.to, p[1])) continue; k = "fx"; d = Math.max(0, prLevel(n, e.to) - prLevel(n, p[1])); }
    const x = lpReward(e, n, k, d); if (x) { sum += x; c++; } }
  return { sum, n: c };
}
/* Hinweis in der Meldung, wenn ein neuer Wert nichts mehr bringt (Übung schon gezählt oder Wochen-Höchstwert erreicht) */
function lpNote(e) {
  const n = e && S.nodes[e.node]; if (!e || e.lp) return e && e.lp ? lpChip(e.lp) : ""; if (e.k !== "wert" || e.his || !lpKind(e) || !n || !cfEligible(n)) return "";
  const ws = weekStart(e.t); let week = 0; for (const mk in LOGS) for (const x of LOGS[mk]) if (x.lp && !x.his && x.t >= ws && x.t < ws + 7 * DAY) week += x.lp;
  return `<span class="small muted">${week >= lpBase(e.t) * LP.week - 1 ? "💪 Leistungs-XP: Höchstwert für diese Woche erreicht" : "💪 Leistungs-XP für diese Übung schon gezählt (einmal in 28 Tagen)"}</span>`;
}
const lpChip = x => `<span class="xpchip">💪 +${fmt(x)} Leistungs-XP</span>`;
/* ========== 3.201 Arbeits-XP (Pauls Wunsch, 28.12.2026) ==========
   „Softwareanalyse und Mehrarbeit sollten ebenfalls Erfahrung geben, auch wenn sie positiven und negativen Einfluss auf die Attribute haben.
   Es ist ein wesentlicher Hebel und es sollte motivierend sein, seine Leistung auf Arbeit zu bringen.“
   Je Stunde 1 % einer Durchschnittswoche (wie die Leistungs-XP über lpBase, bei 87.000 ≈ 870 XP). Softwareanalyse zählt bis 10 h am Tag (wie DEV.max),
   Mehrarbeit bis 10 h in der Woche. Eigenes Feld e.wp: Wochenrennen, „XP diese Woche“, Verlauf und Rückblick (weekXpOf) – nicht Level, Gold und Tore,
   die bleiben bei den echten Wirkungen (Softwareanalyse auf Status, Mehrarbeit nach Gesamtbilanz). */
const WP = { h: 0.01, devDay: 10, otWeek: 10 };
function wpAmount(e, a = +e.a) {
  if (!e || e.his || e.k !== "task" || !(a > 0)) return 0;
  const dev = typeof DEV !== "undefined" && e.task === DEV.task, ot = e.task === WORK_TASK; if (!dev && !ot) return 0;
  const from = dev ? dayStart(e.t) : weekStart(e.t), to = dev ? from + DAY : from + 7 * DAY, cap = dev ? WP.devDay : WP.otWeek; let before = 0;
  for (const mk in LOGS) for (const x of LOGS[mk]) if (x !== e && x.k === "task" && x.task === e.task && !x.his && x.t >= from && x.t < to && x.t <= e.t) before += +x.a || 0;
  const h = Math.max(0, Math.min(a, cap - before)); return h > 0 ? Math.round(h * WP.h * lpBase(e.t)) : 0;
}
function wpReward(e) { const x = wpAmount(e); if (x > 0) e.wp = x; else delete e.wp; return x; }
const wpChip = x => `<span class="xpchip">💼 +${fmt(x)} Arbeits-XP</span>`;
/* Einmalig (rulesV 90): Einträge der laufenden, noch nicht gewerteten Rennwoche nachtragen */
function wpBackfill() {
  const wk = S.rivals && S.rivals.wk, ws = Math.min(weekStart(Date.now()), wk && wk.ws ? wk.ws : Infinity), es = []; let sum = 0, c = 0;
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.t >= ws && !e.his && !e.wp && (e.task === WORK_TASK || e.task === DEV.task)) es.push(e);
  for (const e of es.sort((a, b) => a.t - b.t)) { const x = wpReward(e); if (x) { sum += x; c++; saveLog(monthKey(e.t)); } }
  return { sum, n: c };
}
/* Was ein neuer Wert brächte: Level und XP (ohne Glück), für die Ziele auf der Messwert-Seite */
function wertGain(id, v) {
  const n = S.nodes[id], c0 = n.cur; touch(); const before = targetLevels();
  n.cur = v; touch();
  try { const after = targetLevels(), m = model(); let x = 0; for (const a in after.attr) x += (after.attr[a] - (before.attr[a] ?? after.attr[a])) * (m.info[a]?.share || 0) * XP_PER_LEVEL; return { lv: m.info[id].level, xp: Math.max(0, Math.round(x)) }; }
  finally { n.cur = c0; touch(); }
}
const niceStep = x => { const p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p; return (f < 1.5 ? 1 : f < 3.5 ? 2.5 : f < 7.5 ? 5 : 10) * p; };
/* Messwert-Seite: Bestwert und nächste Messung */
function wertInfoHtml(id) {
  const n = S.nodes[id]; if (!n || n.kind !== "wert") return "";
  const parts = [];
  if (n.est) { const lp = cfEligible(n) ? lpAmount(id, "pr", 0) : 0;
    parts.push(`📝 <b class="num">${fmtAmt(n.est.v)} ${esc(n.unit || "")}</b>${isSec(n) ? ` (${minSec(n.est.v)} min)` : ""} ist nur eine Annahme.`, `🏆 Dein erster echter Wert ersetzt sie und zählt als Bestwert, auch wenn er schlechter ist. Dafür gibt es Gold${lp ? ` und mindestens ${lpChip(lp)}` : ""}. Minus-XP gibt es dabei nicht.`); }
  if (prEligible(n)) { const b = prBest(n), all = prBestAll(n), u = esc(n.unit || ""), lo = prLower(n), r1 = v => fmtAmt(Math.round(v * 10) / 10);
    if (b) parts.push(`🏆 Bestwert (12 Monate) <b class="num">${fmtAmt(b.v)} ${u}</b> (${fmtShort(b.t)})${all && all.t !== b.t && prBetter(n, all.v, b.v) ? ` · Allzeit ${fmtAmt(all.v)} ${u} (${new Date(all.t).getFullYear() !== new Date().getFullYear() ? `${fmtShort(all.t)} ${new Date(all.t).getFullYear()}` : fmtShort(all.t)})` : ""}`);
    if (b && cfEligible(n)) {   /* 2.82: Ziele – was ein neuer Wert bringt */
      const nx = cfNext(id), lim = cfLimit(n, b), ok = !nx || nx <= Date.now(), fr = fxRef(n), cur = +n.cur, stepV = niceStep(Math.abs(goalOf(n) - refOf(n)) / 50), sg = lo ? -1 : 1;
      const gl = (v, k, ref) => { const x = wertGain(id, v), lp = lpAmount(id, k, ref != null ? Math.max(0, prLevel(n, v) - prLevel(n, ref)) : 0); return `${r1(v)} ${u} ≈ Level ${fmt1(x.lv)}${x.xp > 0 ? `, +${fmt(x.xp)} XP` : ""}${lp > 0 ? ` · ${lpChip(lp)}` : ""}`; };   // 3.190 Leistungs-XP
      const rows = [];
      const fxn = fxNext(id), fxOk = !fxn || fxn <= Date.now();
      if (fr && prBetter(n, ok ? lim : b.v, fr.v)) rows.push(`📈 Fortschritt ${lo ? "unter" : "über"} <b class="num">${r1(fr.v)} ${u}</b> (letzte Messung) + Gold · ${fxOk ? gl(fr.v + sg * stepV, "fx", fr.v) : `wieder ab ${fmtShort(fxn)}`}`);
      rows.push(`✔ Bestätigung ${lo ? "bis" : "ab"} <b class="num">${r1(lim)} ${u}</b> +${fmt(cfXp(id))} XP Bonus · ${ok ? gl(lim, "cf") : `wieder ab ${fmtShort(nx)}`}`);
      rows.push(`🏆 Rekord ${lo ? "unter" : "über"} <b class="num">${fmtAmt(b.v)} ${u}</b> + Gold · ${gl(b.v + sg * stepV, "pr", b.v)}`);
      parts.push(`🎯 Was ein neuer Wert bringt:<span style="display:grid;gap:2px;margin-top:2px">${rows.map(x => `<span>· ${x}</span>`).join("")}</span>${prBetter(n, b.v, cur) ? `<span>Jeder Wert ${lo ? "unter" : "über"} ${r1(cur)} ${u} (jetzt) hebt das Level.</span>` : ""}`); } }
  const g = measureGroupOf(id); if (g) { const t = lastMeasured(id), nx = (t || Date.now()) + g.every * DAY;
    parts.push(t ? `Zuletzt gemessen ${fmtShort(t)} (vor ${Math.floor((Date.now() - t) / DAY)} Tagen) · ${nx <= Date.now() ? "<b>neue Messung fällig</b>" : `nächste Messung ab ${fmtShort(nx)}`}` : "Noch nie gemessen"); }
  return parts.length ? `<div class="small muted" style="display:grid;gap:4px">${parts.map(p => `<span>${p}</span>`).join("")}</div>` : "";
}

/* ---------- 4. Serie mit Serienschutz ---------- */
const SERIE_OPTS = [0.5, 0.65, 0.8], SERIE_SHIELD_EVERY = 7, SERIE_SHIELD_MAX = 2;
const serieThr = () => { const v = +((S && S.settings) || {}).serie; return SERIE_OPTS.includes(v) ? v : 0.5; };
/* Tageswerte der Tagesziele (Ø Erfüllung). Vergangene Tage im Zwischenspeicher, solange sich die Einträge rund um den Tag nicht ändern. */
let dayGoalCache = {}, dayBucket = { ver: -1 };
function dayBuckets() {
  if (dayBucket.ver === ver && dayBucket.S === S) return dayBucket.b;
  const b = {}; for (const mk in LOGS) for (const e of LOGS[mk]) { const d = dayStart(e.t), x = b[d] || (b[d] = [0, 0, 0]); x[0]++; x[1] = (x[1] + e.t % 100003) % 1e9; x[2] += +e.a || 0; }
  dayBucket = { ver, S, b }; return b;
}
function dayGoalInfo(d) {
  const today = dayStart(Date.now());
  if (d >= today) { const g = dayGoals(d); return { avg: g.length ? g.reduce((s, x) => s + x[1], 0) / g.length : 0, g }; }
  const b = dayBuckets(); let sig = ""; for (let k = -8; k <= 2; k++) { const x = b[dayAdd(d, k)]; sig += x ? x.join(",") + ";" : "-;"; }
  const c = dayGoalCache[d]; if (c && c.sig === sig && c.S === S) return c;
  const g = dayGoals(d), r = { sig, S, avg: g.length ? g.reduce((s, x) => s + x[1], 0) / g.length : 0, g };
  dayGoalCache[d] = r; return r;
}
let serieCache = { key: "" };
function goalStreak(now = Date.now()) {
  if (!S) return { n: 0, shields: 0, today: 0, todayOk: false, thr: 0.5, best: 0, saved: [] };
  const today = dayStart(now), thr = serieThr(), key = `${ver}|${today}|${thr}`;
  if (serieCache.key === key && serieCache.S === S) return serieCache.r;
  let first = Infinity; for (const mk in LOGS) for (const e of LOGS[mk]) if (!e.his && e.k !== "buy" && e.t < first) first = e.t;
  let n = 0, run = 0, sh = 0, best = 0; const saved = [];
  for (let d = first === Infinity ? today : Math.max(dayStart(first), dayAdd(today, -400)); d < today; d = dayAdd(d, 1)) {
    if (dayGoalInfo(d).avg >= thr - 1e-9) { n++; run++; if (run % SERIE_SHIELD_EVERY === 0 && sh < SERIE_SHIELD_MAX) sh++; }
    else if (n > 0 && sh > 0) { sh--; saved.push(d); }   // Serienschutz verbraucht: Serie hält, der Tag zählt nicht mit
    else { n = 0; run = 0; }
    best = Math.max(best, n);
  }
  const t = dayGoalInfo(today).avg, ok = t >= thr - 1e-9;
  if (ok) { n++; best = Math.max(best, n); }
  const r = { n, shields: sh, today: t, todayOk: ok, thr, best, saved, run: run + (ok ? 1 : 0) };
  serieCache = { key, S, r }; return r;
}
function serieLineHtml() {
  const s = goalStreak(), toShield = SERIE_SHIELD_EVERY - (s.run % SERIE_SHIELD_EVERY);
  return `<div style="display:grid;gap:3px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap"><b>🔥 Serie <span class="num">${s.n}</span> ${s.n === 1 ? "Tag" : "Tage"}</b><span class="small muted">${s.shields ? `🛡 ${s.shields} Serienschutz` : `🛡 Schutz in ${toShield} ${toShield === 1 ? "Tag" : "Tagen"}`}</span></div>
    <div class="small muted">${s.todayOk ? `Heute zählt schon (${fmt(s.today * 100)} %).` : `Heute zählt ab ${fmt(s.thr * 100)} % der Tagesziele · jetzt ${fmt(s.today * 100)} %.`}${s.saved.includes(dayAdd(dayStart(Date.now()), -1)) ? " Gestern hat ein Serienschutz die Serie gehalten." : ""}</div></div>`;
}
/* Meldung, sobald der Tag für die Serie zählt (einmal pro Tag) */
function serieHook() {
  if (!S) return ""; const s = goalStreak(), d = dayStart(Date.now());
  if (!s.todayOk || S.serT === d) return "";
  S.serT = d; saveState();
  return `<br>🔥 Tag zählt für die Serie: <b class="num">${s.n}</b> ${s.n === 1 ? "Tag" : "Tage"}`;
}

/* ---------- 1. Nächster Schritt ---------- */
/* [Knoten, Menge, Minuten, Text] – Menge null = passende Aufgabe wird unten bestimmt */
const NS_CANDS = [
  ["ghObstGe", 1, 2, "1 Portion Obst oder Gemüse"],
  ["ghEiweis", 25, 5, "25 g Eiweiß (z. B. Shake, Quark, Eier)"],
  ["ghBallas", 5, 3, "5 g Ballaststoffe (z. B. Flohsamen, Haferflocken)"],
  ["ghWasser", 0.5, 1, "0,5 l Wasser trinken"]
];
let nsCache = { key: "" };
function nextStep(now = Date.now()) {
  if (!S) return null;
  const key = `${ver}|${Math.floor(now / 6e5)}`; if (nsCache.key === key && nsCache.S === S) return nsCache.r;
  const r = nextStepCalc(now); nsCache = { key, S, r }; return r;
}
function nextStepCalc(now) {
  const h = hourOf(now), t0 = dayStart(now), gmap = Object.fromEntries(dayGoals(t0));
  /* Abends: Ins Bett */
  const bz = S.nodes.ghBettZt, btid = firstSrc("ghBettZt");
  if (bz && btid && (h >= 21.25 || h < 3)) {
    let last = null; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && (bz.src || []).includes(e.task) && nightKey(e.t) === nightKey(now)) last = Math.max(last || 0, e.t);
    if (!last) { const sc = Math.round(bedScore(bedHours(now))); return { ico: "☾", title: "Ab ins Bett", sub: `Jetzt hinlegen zählt ${sc} für die Einschlafzeit (ideal 21–23 Uhr).`, btn: qBtn(btid, 1, "Jetzt") }; }
  }
  /* Morgens: Aufgewacht */
  if (h >= 4 && h < 12 && typeof wakeCalc === "function") { const wk = wakeCalc(wakeNow());
    if (wk && wk.h >= 2 && wk.h <= 11 && wk.add >= 0.25) return { ico: "☀", title: "Aufgewacht eintragen", sub: `Ins Bett ${fmtClock(bedHours(wk.bed))} Uhr · jetzt ${fmtAmt(wk.h)} h Schlaf`, btn: `<button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="wake">Jetzt</button>` }; }
  /* Tagsüber: fällige Messung */
  if (h >= 8 && h < 20) { const m = measureState(now).find(x => x.due.length);
    if (m) return { ico: "◎", title: `${m.g.name} fällig`, sub: m.days != null ? `Zuletzt vor ${m.days} Tagen · ${m.due.length} ${m.due.length === 1 ? m.g.one : m.g.what}${m.g.hint ? ` (${m.g.hint})` : ""}` : `Noch nie gemessen · ${m.due.length} ${m.due.length === 1 ? m.g.one : m.g.what}`, btn: `<button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="open" data-id="${esc(m.g.open)}" data-tab="held">Öffnen</button>` }; }
  /* Sonst: meiste XP pro Minute */
  const cands = [];
  for (const [id, a, min, txt] of NS_CANDS) { const tid = firstSrc(id); if (tid && (gmap[id] ?? 1) < 1 - 1e-9) cands.push({ id, tid, a, min, txt }); }
  const L = S.nodes.ghLymph1, Li = healthItem("ghLymph1");
  if (L && Li && (gmap.ghLymph1 ?? 1) < 1 - 1e-9 && h >= 6 && h < 21) {
    const sp = ((L.srcParts || [])[0] || [])[0]; if (sp && S.tasks[sp]) cands.push({ id: "ghLymph1", tid: sp, a: 2000, min: 20, txt: "2.000 Schritte (≈ 20 Minuten gehen)" });
    const tr = (L.srcParts || []).flat().find(t => /trampolin/i.test(S.tasks[t]?.name || "")); if (tr) cands.push({ id: "ghLymph1", tid: tr, a: 5, min: 5, txt: "5 Minuten Trampolin" }); }
  if (S.nodes.ghLicht1 && h >= 6 && h < 16) { const li = healthItem("ghLicht1");
    for (const tid of S.nodes.ghLicht1.src || []) { if (!S.tasks[tid] || timedOf(li, tid) !== LIGHT_CURVE) continue; const got = timedDays(li, tid, t0, now)[t0] || 0; if (got < 0.99) cands.push({ id: "ghLicht1", tid, a: 15, min: 15, txt: `15 Minuten Tageslicht (zählt jetzt ${Math.round(curveAt(timedOf(li, tid), h))} %)` }); } }
  if (S.nodes.ghVitami && !(typeof fastRun === "function" && fastRun())) { const vi = healthItem("ghVitami"); const tid = (S.nodes.ghVitami.src || []).find(t => S.tasks[t] && !(todaySum([t], t0) > 0 || coverLeft(vi, t, t0) > 0)); if (tid) cands.push({ id: "ghVitami", tid, a: 1, min: 1, txt: `${S.tasks[tid].name} nehmen` }); }
  const T = S.nodes.ghTraini; if (T && h >= 6 && h < 21 && trainCov(T, now).cov < 1) { const st = ((T.srcParts || [])[0] || [])[0], zt = ((T.srcParts || [])[1] || [])[0];
    if (st && S.tasks[st]) cands.push({ id: "ghTraini", tid: st, a: 3, min: 15, txt: "3 harte Sätze" });
    if (zt && S.tasks[zt]) cands.push({ id: "ghTraini", tid: zt, a: 20, min: 20, txt: "20 Minuten Zone 2 (z. B. Joggen, Rad)" }); }
  /* Wie beim echten Eintrag (firstOfDayTarget): Der Sprung durch den ersten Eintrag des Tages zählt nicht zum Schritt. */
  let best = null; const anc = cands.length ? dayAnchor(now, cands[0].tid) : null, base = !cands.length ? 0 : simLevel(now, anc);
  for (const c of cands) { c.xp = simGain(c.tid, c.a, now, base); c.per = c.xp / c.min; if (c.xp >= 20 && (!best || c.per > best.per)) best = c; }
  const caf = typeof cafScore === "function" && S.nodes.ghKoffe1 ? cafScore(cafEff(S.nodes.ghKoffe1, t0)) : null;
  const tip = caf == null ? "" : h >= 12.5 && h < 13.5 ? "☕ Letzter Kaffee bis 13:30." : h >= 13.5 && h < 21 && caf >= 100 ? "☕ Ab jetzt kein Koffein mehr, dann bleibt der Tageswert 100." : "";
  if (best) return { ico: "➜", title: best.txt, sub: `≈ <span class="xpchip num">+${fmt(best.xp)} XP</span> in etwa ${best.min} ${best.min === 1 ? "Minute" : "Minuten"} · bringt gerade am meisten pro Minute`, btn: qBtn(best.tid, best.a, "Erledigt"), tip };
  const all = Object.values(gmap).every(v => v >= 1 - 1e-9);
  return { ico: "✓", title: all ? "Alle Tagesziele erledigt" : "Für heute ist das Wichtigste geschafft", sub: all ? "Perfekter Tag. Erholung zählt auch." : "Was noch offen ist, siehst du unten.", btn: "", tip };
}
function nextStepHtml() {
  let s = null; try { s = nextStep(); } catch (e) { return ""; }
  if (!s) return "";
  return `<section class="sheetcard nstep" style="gap:8px"><div class="eyebrow">Nächster Schritt</div><div style="display:flex;align-items:center;gap:10px"><span class="nstep-ico" aria-hidden="true">${s.ico}</span><div style="flex:1;min-width:0"><div style="font-weight:700;overflow-wrap:anywhere">${esc(s.title)}</div><div class="small muted">${s.sub}</div></div>${s.btn}</div>${s.tip ? `<div class="small muted">${s.tip}</div>` : ""}</section>`;
}
/* Messungen in Erledigen: fällige als Karte, sonst eine Zeile mit der nächsten */
function measureHtml() {
  const ms = measureState(), mkr = typeof markDueRows === "function" ? markDueRows() : ""; if (!ms.length && !mkr) return { card: "", line: "" };   // Körperwerte (2.65)
  const due = ms.filter(x => x.due.length), offen = x => { const o = x.ids.filter(id => S.nodes[id].est).map(id => esc(S.nodes[id].name)); return o.length ? ` · ${o.join(" und ")}: erster echter Wert offen` : ""; };
  const card = due.length || mkr ? `<section class="sheetcard" style="gap:10px"><div class="sechead" style="margin:0"><h3 style="margin:0">Messung fällig</h3><span class="small muted">Kraft · Ausdauer alle 4 Wochen, Finanzen und Körperwerte monatlich</span></div>${due.map(x => `<div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b>${esc(x.g.name)}</b><div class="small muted">${x.days != null ? `zuletzt vor ${x.days} Tagen` : "noch nie gemessen"} · ${x.due.length} von ${x.ids.length} ${x.g.what}${x.g.hint ? ` (${esc(x.g.hint)})` : ""}${offen(x)}</div></div><button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="open" data-id="${esc(x.g.open)}" data-tab="held">Öffnen</button></div>`).join("")}${mkr}<div class="erk small muted">${due.length ? "Ein neuer Bestwert bringt Gold, ab +1 Level eine Truhe." : "Körperwerte: Blutdruck und Taille monatlich, Blutwerte jährlich."}</div></section>` : "";
  const nx = ms.filter(x => !x.due.length).sort((a, b) => a.next - b.next)[0];
  const line = nx ? `<div class="small muted">Nächste Messung: ${esc(nx.g.name)} ab ${fmtShort(nx.next)}</div>` : "";
  return { card, line };
}

/* ---------- 5. Wochenrückblick ---------- */
const isoWeek = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const w1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - w1) / DAY - 3 + (w1.getDay() + 6) % 7) / 7); };
function histAt(t) { const H = S.hist || {}; let best = null; for (const k of Object.keys(H)) { const x = H[k]; if (x && x.t <= t && (!best || x.t > best.t)) best = x; } return best; }
function weekReview(ws) {
  const we = weekAdd(ws, 1), wp = weekAdd(ws, -1), now = Date.now(), m = model(), es = [], prev = [];
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.his) continue; if (e.t >= ws && e.t < we) es.push(e); else if (e.t >= wp && e.t < ws) prev.push(e); }
  const xp = es.reduce((s, e) => s + weekXpOf(e), 0), xpPrev = prev.reduce((s, e) => s + weekXpOf(e), 0), attr = {};
  for (const e of es) for (const [id, v] of e.xa || []) attr[id] = (attr[id] || 0) + v;
  const top = Object.entries(attr).sort((a, b) => b[1] - a[1])[0];
  const days = [], per = {}, thr = serieThr(), last = Math.min(we, dayAdd(dayStart(now), 1));
  for (let d = ws; d < last; d = dayAdd(d, 1)) { const g = dayGoalInfo(d); days.push(g.avg); for (const [id, v] of g.g) (per[id] = per[id] || []).push(v); }
  const avg = days.length ? days.reduce((a, b) => a + b, 0) / days.length : 0;
  const low = Object.entries(per).map(([id, v]) => [id, v.reduce((a, b) => a + b, 0) / v.length]).filter(x => x[0] !== "fast" && (x[0] !== "ghKoffe1" || x[1] < 0.9)).sort((a, b) => a[1] - b[1])[0];
  const h0 = histAt(ws - 1) || histAt(dayAdd(ws, 1)), h1 = histAt(Math.min(we, now) - 1);
  const T = S.nodes.ghTraini, cov = T ? trainCov(T, Math.min(we, now) - 1, ws).cov : null;
  return { ws, we, n: es.length, xp, xpPrev, top: top && top[1] > 0 ? { id: top[0], name: S.nodes[top[0]]?.name || "", xp: top[1] } : null,
    avg, perfect: days.filter(v => v >= 1 - 1e-9).length, serie: days.filter(v => v >= thr - 1e-9).length, nd: days.length,
    low: low ? { id: low[0], name: S.nodes[low[0]]?.name || low[0], v: low[1] } : null,
    l0: h0 ? h0.c : null, l1: h1 ? h1.c : m.level, prs: es.filter(e => e.pr), chests: es.reduce((s, e) => s + (e.ch || []).length, 0), gold: es.reduce((s, e) => s + Math.max(0, +e.g || 0), 0), cov };
}
const wrLabel = ws => `KW ${isoWeek(ws)} · ${fmtShort(ws)} – ${fmtShort(dayAdd(ws, 6))}`;
const wrLast = () => weekAdd(weekStart(Date.now()), -1);
function weekReviewCardHtml() {
  if (!S) return ""; const now = Date.now(), ws = wrLast();
  if (wdOf(now) > 2 || (S.wr && S.wr.seen === ws)) return "";
  let r; try { r = weekReview(ws); } catch (e) { return ""; } if (!r.n) return "";
  const dl = r.l0 != null ? r.l1 - r.l0 : null;
  return `<section class="sheetcard wrcard" style="gap:10px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><div><div class="eyebrow">Wochenrückblick</div><h3 style="margin:2px 0 0">${esc(wrLabel(ws))}</h3></div><button class="iconbtn" data-act="wrseen" aria-label="Rückblick ausblenden">${ICON.x}</button></div>
    <div class="kv"><div class="stat"><b class="num">${fmt(r.xp)}</b><span>XP</span></div><div class="stat"><b class="num">${fmt(r.avg * 100)} %</b><span>Ø Tagesziele</span></div><div class="stat"><b class="num">${dl == null ? "–" : (dl >= 0 ? "+" : "−") + fmt1(Math.abs(dl))}</b><span>Level</span></div></div>
    <button class="btn" data-act="wropen" data-ws="${ws}">Ganzen Rückblick ansehen</button></section>`;
}
function openWeekReview(ws) {
  ws = ws ? weekStart(ws + 12 * 3600e3) : wrLast(); const r = weekReview(ws), cur = weekStart(Date.now()), prevW = weekAdd(ws, -1), nextW = weekAdd(ws, 1);
  let first = Infinity; for (const mk in LOGS) for (const e of LOGS[mk]) if (!e.his && e.t < first) first = e.t;
  const canPrev = first !== Infinity && prevW >= weekStart(first), canNext = nextW <= cur;
  S.wr = S.wr || {}; if (ws === wrLast() && S.wr.seen !== ws) { S.wr.seen = ws; saveState(); }
  const dl = r.l0 != null ? r.l1 - r.l0 : null, dx = r.xpPrev ? (r.xp - r.xpPrev) / Math.abs(r.xpPrev) : null;
  const tips = { ghObstGe: "Eine Portion zu jeder Mahlzeit.", ghEiweis: "Eiweiß zu jeder Mahlzeit, z. B. Quark oder ein Shake.", ghBallas: "Haferflocken oder Flohsamen am Morgen.", ghWasser: "Eine Flasche sichtbar auf den Tisch.", ghLymph1: "Nach dem Essen 10 Minuten gehen.", ghLicht1: "Morgens als Erstes raus, bis 9 Uhr zählt es voll.", ghBettZt: "Wecker um 21:15 als Erinnerung zum Hinlegen.", ghSchDau: "„Aufgewacht“ tippen, dann zählt die Nacht automatisch.", ghVitami: "Ergänzungen neben die Kaffeemaschine stellen.", ghKoffe1: "Letzter Kaffee bis 13:30.", ghClean1: "Süßes nicht im Haus lagern." };
  let h = sheetHead("Rückblick", wrLabel(ws));
  h += `<div class="wrnav"><button class="btn" data-act="wropen" data-ws="${prevW}" ${canPrev ? "" : "disabled"}>‹ Woche davor</button><button class="btn" data-act="wropen" data-ws="${nextW}" ${canNext ? "" : "disabled"}>${nextW === cur ? "Diese Woche ›" : "Woche danach ›"}</button></div>`;
  if (!r.n) return openSheet(h + `<div class="empty">In dieser Woche gibt es keine Einträge.</div>`, { kind: "wr", ws });
  h += `<div class="kv"><div class="stat"><b class="num">${fmt(r.xp)}</b><span>XP${dx != null ? ` · ${dx >= 0 ? "+" : "−"}${fmt(Math.abs(dx) * 100)} % zur Vorwoche` : ""}</span></div>
    <div class="stat"><b class="num">${dl == null ? "–" : (dl >= 0 ? "+" : "−") + fmt1(Math.abs(dl))}</b><span>Level${r.l0 != null ? ` · ${fmt1(r.l0)} → ${fmt1(r.l1)}` : ""}</span></div>
    <div class="stat"><b class="num">${fmt(r.avg * 100)} %</b><span>Ø Tagesziele</span></div>
    <div class="stat"><b class="num">${r.serie} / ${r.nd}</b><span>Tage für die Serie</span></div>
    <div class="stat"><b class="num">${r.perfect}</b><span>Perfekte Tage</span></div>
    <div class="stat"><b class="num">${r.cov == null ? "–" : fmt(r.cov * 100) + " %"}</b><span>Trainingsdosis</span></div></div>`;
  const rows = [];
  if (r.top) rows.push(`<div><b>Stärkstes Attribut</b><span>${esc(r.top.name)} · <span class="xpchip num">+${fmt(r.top.xp)} XP</span></span></div>`);
  rows.push(`<div><b>Rekorde</b><span>${r.prs.length ? r.prs.map(e => `🏆 ${esc(e.name)} ${fmtAmt(e.to)} ${esc(e.unit || "")}`).join("<br>") : "keine – der nächste Test kommt"}</span></div>`);
  rows.push(`<div><b>Truhen und Gold</b><span>${r.chests} ${r.chests === 1 ? "Truhe" : "Truhen"} · ${goldTxt(r.gold, true)}</span></div>`);
  h += `<div class="wrrows">${rows.join("")}</div>`;
  if (r.low && r.low.v < 0.9) h += `<section class="sheetcard" style="gap:6px"><div class="eyebrow">Fokus für diese Woche</div><b>${esc(r.low.name)}</b><div class="small muted">Ø ${fmt(r.low.v * 100)} % – das schwächste Tagesziel. ${esc(tips[r.low.id] || "")}</div></section>`;
  else h += `<section class="sheetcard" style="gap:6px"><div class="eyebrow">Fokus für diese Woche</div><b>Halten</b><div class="small muted">Alle Tagesziele lagen im Schnitt über 90 %. Stark!</div></section>`;
  openSheet(h, { kind: "wr", ws });
}

/* ---------- 6. Erinnerungen als Kalender-Datei ---------- */
const REM_DEFS = [
  { id: "light", name: "Tageslicht", when: "täglich", t: "08:00", on: true, sum: "Raus ins Tageslicht", desc: "30 Minuten draußen, bei grauem Himmel 40. Bis 9 Uhr zählt jede Minute voll." },
  { id: "caf", name: "Letzter Kaffee", when: "täglich", t: "13:00", on: true, sum: "Letzter Kaffee bis 13:30", desc: "Danach kein Koffein mehr, dann bleibt der Tageswert 100." },
  { id: "bed", name: "Ins Bett", when: "täglich", t: "21:30", on: true, sum: "Ab ins Bett", desc: "Ideal 21–23 Uhr. In Grind „Ins Bett“ tippen." },
  { id: "wr", name: "Wochenrückblick", when: "montags", t: "07:30", on: true, sum: "Grind: Wochenrückblick", desc: "Wie lief die Woche? Der Rückblick steht in Erledigen." },
  { id: "test", name: "Kraft- und Ausdauer-Test", when: "alle 4 Wochen", t: "18:00", on: true, sum: "Grind: Kraft- und Ausdauer-Test", desc: "Neue Messung eintragen. Ein Bestwert bringt Gold und Truhen." },
  { id: "fin", name: "Finanzen aktualisieren", when: "monatlich am 1.", t: "19:00", on: true, sum: "Grind: Finanzen aktualisieren", desc: "Vermögen und Rücklagen in Grind eintragen." },
  { id: "bk", name: "Backup als Datei", when: "sonntags", t: "20:00", on: false, sum: "Grind: Backup speichern", desc: "Einstellungen → Daten → Backup speichern (z. B. in iCloud Drive)." }
];
const remCfg = () => { const R = (S && S.rem) || {}, kr = !!(S && S.settings && S.settings.kraftRem); return REM_DEFS.map(d => Object.assign({}, d, d.id === "test" && !kr ? { name: "Ausdauer-Test", sum: "Grind: Ausdauer-Test", desc: "Neue Messung eintragen. Ein Bestwert bringt Gold und Truhen." } : {}, R[d.id] || {}, d.id === "test" && !kr ? { name: "Ausdauer-Test", sum: "Grind: Ausdauer-Test" } : {})); };
/* 3.17: Schalter „Kraft-Test erinnern“ in Einstellungen → Spiel (nicht schreibgeschützt) */
document.addEventListener("change", ev => { const c = ev.target; if (!c || c.id !== "st-duel1" || !S) return; S.settings.duel1 = !!c.checked; saveState(); touch(); render(); toast(c.checked ? "Klassisches Duell aktiv (Backup)" : "Duell 2.0 aktiv"); });   // 3.48
document.addEventListener("change", ev => { const c = ev.target; if (!c || c.id !== "st-kraftrem" || !S) return; S.settings.kraftRem = !!c.checked; saveState(); touch(); render(); toast(c.checked ? "Kraft-Test: Erinnerung alle 4 Wochen an." : "Kraft-Test: keine Erinnerung mehr."); });
function remStart(d, now) {
  const p = d.t.split(":").map(Number), at = (t) => { const x = new Date(t); x.setHours(p[0] || 0, p[1] || 0, 0, 0); return x.getTime(); };
  if (d.id === "wr") { const ws = weekStart(now); return at(ws) > now ? at(ws) : at(weekAdd(ws, 1)); }
  if (d.id === "bk") { const su = dayAdd(weekStart(now), 6); return at(su) > now ? at(su) : at(dayAdd(su, 7)); }
  if (d.id === "fin") { const x = new Date(now); x.setDate(1); x.setMonth(x.getMonth() + 1); return at(x.getTime()); }
  if (d.id === "test") { const ms = measureState(now).filter(x => x.g.id !== "fin"); const nx = ms.length ? Math.min(...ms.map(x => x.next)) : now + 28 * DAY; return at(Math.max(nx, now + DAY)); }
  return at(now);
}
const REM_RULE = { light: "FREQ=DAILY", caf: "FREQ=DAILY", bed: "FREQ=DAILY", wr: "FREQ=WEEKLY;BYDAY=MO", test: "FREQ=WEEKLY;INTERVAL=4", fin: "FREQ=MONTHLY;BYMONTHDAY=1", bk: "FREQ=WEEKLY;BYDAY=SU" };
function icsText(now = Date.now()) {
  const p2 = n => String(n).padStart(2, "0"), loc = t => { const d = new Date(t); return `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}00`; };
  const stamp = new Date(now).toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""), tx = s => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  const fold = l => { const out = []; let s = l; while (s.length > 60) { out.push(s.slice(0, 60)); s = " " + s.slice(60); } out.push(s); return out.join("\r\n"); };
  const url = location.origin + location.pathname, L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Grind//Erinnerungen//DE", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Grind"];
  for (const d of remCfg()) { if (!d.on) continue;
    L.push("BEGIN:VEVENT", `UID:grind-${d.id}@grind-app`, `DTSTAMP:${stamp}`, `DTSTART:${loc(remStart(d, now))}`, "DURATION:PT10M", `RRULE:${REM_RULE[d.id]}`,
      `SUMMARY:${tx(d.sum)}`, `DESCRIPTION:${tx(d.desc)}`, `URL:${url}`, "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${tx(d.sum)}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT"); }
  L.push("END:VCALENDAR");
  return L.map(fold).join("\r\n") + "\r\n";
}
const isIos = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
async function remDeliver(share) {
  const txt = icsText(), name = "grind-erinnerungen.ics", blob = new Blob([txt], { type: "text/calendar;charset=utf-8" });
  S.rem = S.rem || {}; S.rem._t = Date.now(); saveState();
  if (share) { try { const file = new File([blob], name, { type: "text/calendar" }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Grind Erinnerungen" }); return; } } catch (e) { if (e && e.name === "AbortError") return; } }
  if (!share && isIos()) { const w = window.open("data:text/calendar;charset=utf-8," + encodeURIComponent(txt), "_blank"); if (w) return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); toast("Kalender-Datei gespeichert");
}
function openReminders() {
  const R = remCfg();
  let h = sheetHead("Erinnerungen", "Kalender");
  h += `<p class="erk small muted" style="margin:0">Grind kann ohne Server keine Mitteilungen schicken. Darum gibt es die Erinnerungen als Kalender-Datei: einmal hinzufügen, dein Kalender erinnert dich dann zur Uhrzeit.</p>
    <form data-form="rem" style="display:grid;gap:10px">${R.map(d => `<div class="remrow"><label class="switch"><span><b>${esc(d.name)}</b><br><span class="small muted">${esc(d.when)}</span></span><input type="checkbox" id="rem-on-${d.id}" ${d.on ? "checked" : ""}></label><input class="input num" type="time" id="rem-t-${d.id}" value="${esc(d.t)}" aria-label="Uhrzeit ${esc(d.name)}"></div>`).join("")}
    <button class="btn primary" type="submit" data-v="cal">Zum Kalender hinzufügen</button>
    <button class="btn" type="button" data-act="remshare">Als Datei teilen oder sichern</button></form>
    <p class="erk small muted" style="margin:0">Der Test-Termin startet bei deiner nächsten fälligen Messung. Änderst du später etwas, lösche vorher die alten Grind-Termine im Kalender, sonst erscheinen sie doppelt.${S.rem && S.rem._t ? ` Zuletzt erstellt: ${fmtShort(S.rem._t)}.` : ""}</p>`;
  openSheet(h, { kind: "rem" });
}
function remSave() { S.rem = S.rem || {}; for (const d of REM_DEFS) { const on = $("#rem-on-" + d.id), t = $("#rem-t-" + d.id); if (!on || !t) continue; S.rem[d.id] = { on: on.checked, t: /^\d{2}:\d{2}$/.test(t.value) ? t.value : d.t }; } saveState(); }

/* ---------- Ereignisse ---------- */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act;
  if (a === "wrseen") { S.wr = S.wr || {}; S.wr.seen = wrLast(); saveState(); render(); }
  else if (a === "wropen") openWeekReview(+b.dataset.ws || 0);
  else if (a === "remopen") openReminders();
  else if (a === "remshare") { remSave(); remDeliver(true); }
  else if (a === "serthr") { if (GAME_LOCK) return; S.settings.serie = +b.dataset.v; saveState(); touch(); render(); if (typeof openSettings === "function" && document.querySelector('[data-panel="game"]')) openSettings("game"); }
});
document.addEventListener("submit", ev => { const f = ev.target.closest('form[data-form="rem"]'); if (!f) return; ev.preventDefault(); remSave(); remDeliver(false); });

/* ========== Berufliche Leistung: Softwareanalyse (2.85, Pauls Wunsch; Begriff ab 2.86 „Softwareanalyse“ statt „Entwicklung“) ==========
   Status misst bisher nur Ergebnisse (€). Dazu kommt die eigentliche Arbeit als Softwareanalyst: Stunden Softwareanalyse an Stories/Tasks
   (ohne Austausch, Termine, Probleme, Boards, Sprintplanung). 4 h = recht mittelmäßig, 6 h = Ziel, 7 h = realistisches Maximum = 100 %.
   - Messwert „Softwareanalyse“ (stLeist1, 12,5 % von Status): Schnitt h pro Arbeitstag der letzten 28 Tage, Referenz 3 h = Level 30, 7 h = Level 100
     (4 h ≈ 47,5 · 5 h ≈ 65 · 6 h ≈ 82,5). Arbeitstage = Mo–Fr ohne „Frei“; Samstag/Sonntag sind freiwillig: ihre Stunden kommen dazu, ohne einen Tag zu zählen.
     Heute zählt nur, wenn es den Schnitt hebt (so gibt ein halber Tag nie Minus-XP); vorbei zählt jeder Arbeitstag, auch mit 0 h (dann „Frei“ setzen).
     Je Tag höchstens 7 h. Bis zum ersten abgeschlossenen Arbeitstag zählt der Messwert nicht (Status wie bisher). Der Starttag zählt nur mit Eintrag.
   - Frei (Urlaub, krank, Feiertag): S.workOff[Tagesbeginn] = 1, der Tag zählt nirgends.
   - Turnier-Tageswertung: an Arbeitstagen 25 % Softwareanalyse (h ÷ 7), die übrigen Teile rücken auf 75 % (Tagesziele 41,25 · Training 15 · Haus 18,75);
     freie Tage und Wochenende wie bisher (55/20/25). Samstag zählt nur, wenn es den Tag hebt. */
const DEV = { node: "stLeist1", task: "tStEntw1", full: 7, max: 10, goal: 6, mid: 4, days: 28, w: 0.25,
  name: "Softwareanalyse", ic: "💻", note: "Nur Softwareanalyse: Analyse, Umsetzung, Tests, Doku an Stories. Austausch, Termine, Boards und Sprintplanung zählen nicht." };   // name, ic, note: in der Vorschau der Beruf des Beispiel-Charakters (3.227)
/* 3.12 (Pauls Wunsch): 7 h = 100 %, aber mehr bleibt nicht unbelohnt. Stunden über 7 zählen je Tag bis 10 h mit (`DEV.max`):
   im 28-Tage-Schnitt (ein 8-h-Tag gleicht einen 6-h-Tag aus; Level höchstens 100) und in der Turnier-Tageswertung (8 h = 114 %, 10 h = 143 %). */
const devTid = () => S && S.tasks && S.tasks[DEV.task] ? DEV.task : null;
const devWd = d0 => (new Date(d0).getDay() + 6) % 7;   // 0 = Mo … 6 = So
const devOff = d0 => !!(S && S.workOff && S.workOff[d0]);
const devStart = () => dayStart(S && S.devStart ? S.devStart : Date.now());
/* Arbeitstag: Mo–Fr, nicht frei, ab dem Tag nach dem Start; der Starttag selbst nur mit Eintrag (Paul hatte da schon gearbeitet) */
const devExpected = d0 => devWd(d0) < 5 && !devOff(d0) && (d0 > devStart() || (d0 === devStart() && devHours(d0) > 0));
let devMem = { k: "" };
function devDayMap() {
  const tid = devTid(), k = `${ver}|${tid}`; if (devMem.k === k && devMem.S === S) return devMem.v;
  const v = {}; if (tid) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && +e.a > 0) { const d = dayStart(e.t); v[d] = (v[d] || 0) + (+e.a); }
  devMem = { k, S, v }; return v;
}
const devHours = d0 => devDayMap()[d0] || 0;
function devAvg(now = Date.now()) {
  const t0 = dayStart(now), M = devDayMap(), st = devStart(); let sum = 0, n = 0, extra = 0;
  for (let k = 1; k <= DEV.days; k++) { const d = dayAdd(t0, -k); if (d < st) break; if (devExpected(d)) { sum += Math.min(DEV.max, M[d] || 0); n++; } else if (!devOff(d)) extra += M[d] || 0; }
  const ht = M[t0] || 0;
  if (devExpected(t0)) { const h = Math.min(DEV.max, ht); if (n && (sum + extra + h) / (n + 1) > (sum + extra) / n) { sum += h; n++; } }   // heute nur nach oben, erst ab dem zweiten Arbeitstag
  else if (!devOff(t0)) extra += ht;
  if (!n) return null;
  return { v: Math.min(DEV.full, (sum + extra) / n), n, sum, extra };
}
AUTO_WERT[DEV.node] = () => { const a = devAvg(); return a ? a.v : null; };
/* Tageswertung im Turnier: {mode: "work" | "opt" | "off", v} */
function devDay(d0, end = d0 + DAY - 1) {
  if (!devTid() || d0 < devStart() || devOff(d0)) return { mode: "off", v: 0 };
  const tid = devTid(); let h = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && e.t >= d0 && e.t <= end) h += +e.a || 0;
  return { mode: devWd(d0) < 5 && d0 > devStart() ? "work" : "opt", v: Math.min(DEV.max, h) / DEV.full, h };   // Starttag nur, wenn es hilft; über 7 h mehr als 100 % (3.12)
}
const devLevelOf = h => clamp(30 + 70 * (h - 3) / 4, 0, 100);
/* Erledigen: Karte „Arbeit“ (jeden Tag; Wochenende freiwillig – 3.57) */
function devCardHtml() {
  const tid = devTid(), N = S.nodes[DEV.node]; if (!tid || !N) return "";
  const t0 = dayStart(Date.now()), wd = devWd(t0), h = devHours(t0), off = devOff(t0);   // 3.57: auch sonntags (Pauls Wunsch: am Wochenende freiwillig eintragen)
  const frac = Math.min(1, h / DEV.full), pct = Math.min(DEV.max, h) / DEV.full, opt = wd >= 5;
  const chip = `<span class="lchips"><button type="button" class="lchip" data-act="devoff" data-id="${t0}" aria-pressed="${off}" aria-label="Heute frei (Urlaub, krank, Feiertag)" title="Frei">🏖</button><span>${off ? "heute frei · zählt nirgends" : "frei? (Urlaub, krank, Feiertag)"}</span></span>`;
  const sub = off ? `heute frei${h ? ` · ${fmtAmt(h)} h eingetragen, zählen nicht` : ""}` : `${h ? `heute ${fmtAmt(h)} h · ${fmt(pct * 100)} %${h > DEV.full ? " 🔥" : ""}` : "heute noch nichts"}<span class="erk"> · 4 h mittel</span> · 6 h Ziel · 7 h = 100 %<span class="erk"> · bis 10 h zählt mehr</span>${opt ? `<br>${wd === 6 ? "Sonntag" : "Samstag"} freiwillig: zählt, wenn es hilft` : ""}`;
  const a = devAvg(), i = model().info[DEV.node];
  const row = goalRow(`${DEV.ic} ${esc(DEV.name)}`, sub + chip, off ? null : frac, off ? "" : qBtn(tid, 0.5, "+½ h") + qBtn(tid, 1, "+1 h") + moreBtn(tid));
  return `<section class="sheetcard" style="gap:12px;--pc:${colorOf("fdd59cf2")}"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><h3 style="margin:0">Arbeit</h3><button class="link small" data-act="open" data-id="${DEV.node}">${a ? `Ø ${fmtAmt(Math.round(a.v * 10) / 10)} h · Level ${fmt1(i.level)}` : `${esc(DEV.name)} ›`}</button></div>${row}<div class="small muted">${esc(DEV.note)}</div></section>`;
}
/* Messwert-Seite */
function devPageHtml() {
  const N = S.nodes[DEV.node], a = devAvg(), i = model().info[DEV.node], t0 = dayStart(Date.now()), M = devDayMap();
  let rows = ""; for (let k = 0; k < 14; k++) { const d = dayAdd(t0, -k); if (d < devStart() && !M[d]) break; const wd = devWd(d), off = devOff(d), h = M[d] || 0;
    rows += `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="small"><b>${WD[wdOf(d)]} ${new Date(d).getDate()}.${new Date(d).getMonth() + 1}.</b> <span class="muted">${off ? "frei" : wd < 5 ? "Arbeitstag" : "freiwillig"}</span></span><span class="small num" style="white-space:nowrap">${h ? fmtAmt(h) + " h" : "–"} <button type="button" class="lchip" data-act="devoff" data-id="${d}" aria-pressed="${off}" aria-label="${off ? "Frei aufheben" : "Als frei markieren"}" title="Frei">🏖</button></span></div>`; }
  return `<section><div class="sechead"><h3>Messwert</h3></div><div class="sheetcard" style="gap:12px">
    <div class="kv"><div class="stat"><b class="num">${a ? fmtAmt(Math.round(a.v * 10) / 10) : "–"}</b><span>Ø h pro Arbeitstag</span></div><div class="stat"><b class="num">3</b><span>Referenz = Lvl 30</span></div><div class="stat"><b class="num">7</b><span>Ziel = Lvl 100</span></div></div>
    <div class="small muted">${a ? `Letzte 28 Tage: ${a.n} Arbeitstage, ${fmtAmt(Math.round((a.sum + a.extra) * 10) / 10)} h${a.extra ? ` (davon ${fmtAmt(a.extra)} h am Wochenende)` : ""}.` : "Noch kein abgeschlossener Arbeitstag – der Messwert zählt ab dem ersten vorbeigegangenen Arbeitstag mit Eintrag, Status rechnet bis dahin wie bisher."} 4 h ≈ Level 47,5 · 5 h ≈ 65 · 6 h (Ziel) ≈ 82,5 · 7 h = 100. Mo–Fr zählen als Arbeitstage, außer „Frei“. Mehr als 7 h zählt je Tag bis 10 h mit (8 h = 114 %). Wochenend-Stunden kommen dazu, ohne einen Tag zu zählen. Heute zählt, sobald es den Schnitt hebt. Im Turnier zählt ${esc(DEV.name)} an Arbeitstagen 25 % der Tageswertung.</div>
    <div style="display:grid;gap:6px">${rows}</div>
    <div class="erk small muted">🏖 = frei (Urlaub, krank, Feiertag): Der Tag zählt weder im Schnitt noch im Turnier. Eintragen unter Erledigen → Arbeit.</div></div></section>`;
}
function devAction(a, b) {
  if (a === "devoff") { const d = +b.dataset.id; S.workOff = S.workOff || {}; if (S.workOff[d]) delete S.workOff[d]; else S.workOff[d] = 1; touch(); saveState(); render(); toast(S.workOff[d] ? "🏖 Als frei markiert – der Tag zählt nirgends." : "Frei aufgehoben."); return true; }
  return false;
}
