/* ========== Turnier (2.46, Pauls Wunsch; Konzept grind-konzept-turnier.md) ==========
   30 Tage, alle 100 (Paul + 99 Rivalen). Start Mo 14.12.2026, danach alle 35 Tage (30 Tage Turnier + 5 Tage Pause); ab 2.88 ohne Pause: das nächste beginnt am Tag nach dem Ende (alle 30 Tage, Pauls Wunsch).
   - Auslosung: 20 Töpfe à 5 nach Level, jede der 5 Gruppen (A–E) bekommt aus jedem Topf einen → 5 Gruppen à 20.
   - Gruppenphase Tag 1–19: täglich zwei Kämpfe, 12 und 21 Uhr. Jeder gegen jeden, Hin- und Rückrunde (38 Kämpfe, Rückrunde = Revanche).
   - Platz 1–6 jeder Gruppe kommen sicher weiter (30). Die fünf Siebten kämpfen jeder gegen jeden (Tag 20–22), die besten 2 kommen dazu → 32.
   - K.-o. ab 3.103: Paarungen komplett zufällig ausgelost (keine Setzliste mehr).
   - Gold-K.-o. (Plätze 1–32): Tag 23, 25, 27, 29 (Halbfinale), 30 (Finale 21 Uhr, Spiel um Platz 3 12 Uhr), jeweils 21 Uhr.
     Silber-K.-o. (Plätze 33–64, 2.47 nach Pauls Wunsch) an denselben Tagen: die 3 Siebten, die es nicht in Gold geschafft haben,
     Platz 8–12 jeder Gruppe (25) und die besten 4 der fünf Dreizehnten aus eigenen Entscheidungsduellen (Tag 20–22, wie die Siebten).
     Plätze 65–100: der fünfte Dreizehnte, dann Platz 14–20 nach der Gruppenphase.
   - Pauls Turnier-Kampfwert T = Kampfwert + (100 − Kampfwert) × g(Form). Form W = gleitender Schnitt (0,2) der Tageswertung
     s = 55 % Tagesziele + 20 % Training (Wochendosis anteilig) + 25 % Haus (Zustand ÷ 90 %) + Erfolge (Rekord +25 %, Bestätigung +10 %, höchstens +25 % am Tag).
     Am Kampftag zählt der Tag bis zur Kampfzeit nur, wenn er die Form hebt (abgerechnet wird um Mitternacht). Kein Formschutz.
   - Rivalen: Level bei der Auslosung + (100 − Level) × (Turnierform ±6 % + Tagesform ±6 % mit Gedächtnis).
   - Pauls Kämpfe: Siegchance aus dem Rundenkampf (2.42, 1.000 Kämpfe), Ergebnis = fester Zufallswert u < Chance. Mehr Einsatz schadet nie.
     Rivale gegen Rivale: Normalverteilung des Abstands (σ = 7,5 Level, wie der Rundenkampf im Mittel).
   - Belohnungen: je Sieg Gold, Überraschungssieg (Chance < 25 %) seltene Truhe, gewonnene Revanche Gold, Endplatz Truhe (nie XP). */
const TOUR = { days: 30, cycle: 30, groups: 5, direct: 6, silver: 12, silverPi: 4, slots: [12, 21], alpha: 0.2,
  gm: [[0.3, -0.1], [0.5, 0], [0.6, 0.08], [0.7, 0.17], [0.8, 0.27], [0.9, 0.38], [0.95, 0.45], [1, 0.5]],   // 2.48 strenger in der Mitte; 2.84 ab 80 % flacher, höchstens +50 % des Abstands (bis 2.83: 90 → 0,5, 95 → 0,74, 100 → 0,94), damit das Level ganz oben mitentscheidet
  pi: [[20, 0], [20, 1], [21, 0], [21, 1], [22, 0]], piPairs: [[0, 1, 2, 3], [0, 2, 3, 4], [0, 3, 1, 4], [0, 4, 1, 2], [1, 3, 2, 4]],
  ko: [[23, 1], [25, 1], [27, 1], [29, 1], [30, 1]], third: [30, 0], koNames: ["Sechzehntelfinale", "Achtelfinale", "Viertelfinale", "Halbfinale", "Finale"],
  w: { g: 0.55, tr: 0.2, ha: 0.25 }, pr: 0.25, cf: 0.1, fx: 0.05, bonusMax: 0.25, npcSd: 7.5, nPaul: 1000, mix: 1 / 3 };   // mix (3.20): Anteil der Rivalen-Formel an Pauls Siegchance
/* Turnierklasse (2.49, Pauls Wunsch „wenn man das erste Mal im Achtelfinale ist, ziehen die Gegner an“): dauerhaft nach der
   Bestplatzierung, festgelegt bei der Auslosung. Rivalen bekommen im Turnier einen Zuschlag auf den Kampfwert (höchstens 100),
   dafür steigen Prämie und K.-o.-Gold. Rangliste und Rivalen-Duelle bleiben unverändert. Sinkt nie wieder.
   Simulation: Siegquote ganz oben ≈ 40–55 % statt ≈ 90 %, erster Sieg 1–4 Turniere später.
   3.175 (Paul: „+2 ist zu viel, +1 okay, bei den anderen ersten Etappen ähnlich“): +1/+2/+3 statt +2/+4/+6. Seit 3.169 wirkt der Zuschlag dauerhaft auf fast
   alle Rivalen, nicht nur im Turnier; bei 10 Level pro Jahr kosteten +2 rund 2½ Monate Fortschritt. Die Meister-Sterne (+1 je Sieg) holen den Rest auf. */
const TOUR_CLS = [
  { name: "Normal", T: 0, need: 999, prize: 1 },
  { name: "Herausforderer", T: 1, need: 16, prize: 1.1, why: "ersten Achtelfinale" },
  { name: "Elite", T: 2, need: 4, prize: 1.2, why: "ersten Halbfinale" },
  { name: "Meister", T: 3, need: 1, prize: 1.3, why: "ersten Turniersieg" }
];
const tourClassOf = best => { let k = 0; TOUR_CLS.forEach((c, i) => { if ((best || 999) <= c.need) k = i; }); return k; };
/* Endlos-Modus (2.89, Pauls Wunsch): Ab „Meister“ bringt jeder weitere Turniersieg einen Meister-Stern: Gegner +1 Kampfwert, Prämien +5 % je Stern.
   Kein Deckel bei 100: die normale Form der Rivalen bleibt unter 100, der Klassen-Zuschlag kommt obendrauf. Sterne sinken nie. */
const TOUR_STAR = { T: 1, prize: 0.05 };
/* Stammgast-Bonus (3.175, Paul: „jede weitere gute Platzierung im Gold-K.-o. sollte sich wiederholt lohnen, z. B. je 5 % mehr Gold“):
   Jedes weitere Turnier mit Achtelfinale oder besser hebt alles Turnier-Gold dauerhaft um 5 %, ab dem 11. Mal um 2 % (sonst wäre es bei 12 Turnieren im Jahr
   nach 3 Jahren fast das Dreifache). Die Gegner werden dadurch nicht stärker. Bringt das Turnier eine neue Klasse oder einen Stern, zählt nur deren Zuschlag. */
const TOUR_REP = { place: 16, step: 0.05, full: 10, late: 0.02 };
const tourRepPct = n => TOUR_REP.step * Math.min(n || 0, TOUR_REP.full) + TOUR_REP.late * Math.max(0, (n || 0) - TOUR_REP.full);
const tourRepNow = () => (S && S.tourRep) || 0;
const LOSS_COL = "#FF6B6B";   // 3.06 (Pauls Wunsch): Niederlagen rot
/* 3.07 (Pauls Wunsch): Sieg trotz geringer Chance (unter 25 %, wie die seltene Truhe) gesondert hervorheben – Gold mit ⚡ */
const TOUR_UPSET = 0.25, UPSET_COL = "#F2C14E";   // echtes Gold (var(--gold) ist im System-Design blau)
const tourUpset = r => !!(r && r.win && r.p < TOUR_UPSET);
const tourResCol = r => tourUpset(r) ? UPSET_COL : r.win ? "var(--ok)" : LOSS_COL;
const tourWinsNow = () => (S && S.tourWins) || 0;
const tourStarsOf = wins => Math.max(0, wins - 1);
function tourCls(T) {
  const b = TOUR_CLS[(T && T.cls) || 0], st = b === TOUR_CLS[3] ? (T && T.star) || 0 : 0;
  const rep = tourRepPct(T && T.rep);   // Stammgast-Bonus (3.175)
  return st || rep ? Object.assign({}, b, { name: st ? `Meister ★${st}` : b.name, T: b.T + st * TOUR_STAR.T, prize: Math.round((b.prize + st * TOUR_STAR.prize + rep) * 100) / 100, star: st }) : b;
}
/* Laufbahn (2.89): Normal → Herausforderer → Elite → Meister → ★1, ★2 … mit Häkchen, aktuellem Stand und nächstem Ziel */
function tourLadderHtml(T) {
  const best = S.tourBest || 999, wins = tourWinsNow(), st = tourStarsOf(wins), k = tourClassOf(best);
  const steps = [...TOUR_CLS.map((c, i) => [c.name, ["Start", "erstes Achtelfinale", "erstes Halbfinale", "erster Turniersieg"][i], c.T, Math.round((c.prize - 1) * 100)]), [st ? `Meister ★${st} → ★${st + 1}` : "Meister ★1, ★2 …", "jeder weitere Sieg", 0, 0]], rep = tourRepNow();
  const rows = steps.map((x, i) => { const done = i < 4 ? i <= k : false, cur = i < 4 ? i === k && !(i === 3 && st) : st > 0, nx = i < 4 ? i === k + 1 : k === 3;
    return `<div style="display:grid;grid-template-columns:20px minmax(0,1fr);gap:6px;align-items:baseline;padding:4px 6px;border-radius:8px;${cur ? "background:rgba(227,174,74,.14);" : ""}"><span class="small" style="${done || cur ? "color:var(--gold)" : "opacity:.5"}">${done || (i === 4 && st) ? "✓" : nx ? "→" : "○"}</span><span class="small" style="min-width:0"><b>${esc(x[0])}</b> <span class="muted">· ${esc(x[1])}</span><span class="muted num" style="display:block">${i ? `Gegner +${i === 4 ? 1 : x[2]}${i === 4 ? " je Sieg" : ""} · Prämien +${i === 4 ? 5 : x[3]} %${i === 4 ? " je Sieg" : ""}` : "Gegner ±0"}</span></span></div>`; }).join("");
  return `<details class="duelhow"><summary class="small"><b>Laufbahn</b> <span class="muted">· ${best < 999 ? `Bestplatz ${best}` : "noch kein Turnier beendet"}${wins ? ` · ${wins} ${wins === 1 ? "Sieg" : "Siege"}` : ""}</span></summary><div style="display:grid;gap:2px;margin:8px 0 4px">${rows}</div><div class="small" style="padding:8px 6px;border-top:1px solid var(--line)"><b>🎟 Stammgast im Gold-K.-o.</b> <span class="muted num">· ${rep ? `${rep}× · Prämien +${Math.round(tourRepPct(rep) * 100)}\u00a0%` : "noch 0×"}</span><span class="erk muted" style="display:block">Jedes weitere Achtelfinale oder besser: Prämien dauerhaft +5 %, ab dem 11. Mal +2 %. Die Gegner werden dadurch nicht stärker.</span></div><div class="erk small muted">Prämien heißt: alles Turnier-Gold – je Sieg, Revanche, K.-o.-Gold, Endplatz und die Talente Siegprämie und Preisgeld. Die Klasse gilt ab dem nächsten Turnier und sinkt nie. Ohne Obergrenze: Mit den Sternen können Gegner über 100 kommen – du ebenso mit Ausrüstung, Kampferfahrung und Tränken.</div></details>`;
}
/* Klasse für das nächste Turnier (nach Bestplatz und Siegen), z. B. für Anzeigen außerhalb des Turniers */
const tourClsNext = () => tourCls({ cls: tourClassOf(S.tourBest), star: tourClassOf(S.tourBest) === 3 ? tourStarsOf(tourWinsNow()) : 0, rep: tourRepNow() });
const TOUR_ORDER = [1, 32, 16, 17, 9, 24, 8, 25, 5, 28, 12, 21, 13, 20, 4, 29, 3, 30, 14, 19, 11, 22, 6, 27, 7, 26, 10, 23, 15, 18, 2, 31];
const TOUR_GN = ["A", "B", "C", "D", "E", "F", "G", "H"];
const tourFirst = () => PV.tour0 || new Date(2026, 11, 14).getTime();   // PV.tour0: Vorschau (3.227), damit das Turnier immer mitten im Lauf ist
/* 2.99 (Pauls Wunsch „damit das eigentliche Level noch etwas wichtiger ist“): Der positive Teil der Formkurve wirkt 20 % schwächer
   (100 % → 40 % statt 50 % des Abstands; der Abzug unter 50 % bleibt). Auf Pauls Wunsch sofort, auch im laufenden Turnier T1;
   schon ausgetragene Kämpfe (T.res) bleiben. Betrifft nur Pauls Form, nicht die Rivalen. */
const TOUR_GF = 0.4;   // 3.152 (Pauls Hinweis: Level ähnlich, Duelle eindeutig): 0,8 → 0,4 – Form 90 % bringt +15 % des Abstands zu 100 statt +30 %   // 2.99: 0,85 → 3.00: 0,8 (Pauls Wunsch „−20 % statt −15 %“)
const tourGf = () => TOUR_GF;
const tourG = W => { const v = curveAt(TOUR.gm, W); return v > 0 ? v * tourGf() : v; };
/* Tageswertung aus den Teilen (2.85): an Arbeitstagen 25 % Softwareanalyse, Rest × 0,75; Samstag nur, wenn es hilft */
function tourSOf(sc) {
  const base = TOUR.w.g * sc.g + TOUR.w.tr * sc.tr + TOUR.w.ha * sc.ha, ww = typeof DEV !== "undefined" ? DEV.w : 0, withW = (1 - ww) * base + ww * (sc.wk || 0);
  return (sc.wm === "work" ? withW : sc.wm === "opt" ? Math.max(base, withW) : base) + (sc.b || 0);
}
const tourT = (KW, W) => KW + (100 - KW) * tourG(W);
const tourHash = (...a) => hashStr(a.join(":"));
const tourAt = (T, day, slot) => dayAdd(T.start, day - 1) + TOUR.slots[slot] * 3600e3;
const tourDayOf = (T, t) => Math.floor((dayStart(t) - T.start) / DAY + 0.5) + 1;
const tourPhi = x => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = 0.3989423 * Math.exp(-x * x / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return x > 0 ? 1 - p : p; };
/* 3.187: Wurde ein Platz während des Turniers neu besetzt (T.alt), kämpft dort bis zum Ende die alte Figur */
const tourTid = (T, id) => T && T.alt && T.alt[id] ? id + "_alt" : id, tourRival = id => rvAny(tourTid(S && S.tour, id));
const tourName = id => id === "me" ? "Du" : (r => r ? rivalName(r) : id)(tourRival(id));
const tourTimeTxt = t => `${WD[wdOf(t)]} ${new Date(t).getDate()}.${new Date(t).getMonth() + 1}. ${fmtClock(hourOf(t))}`;

/* ---------- Anlegen und Auslosung ---------- */
function tourStartFor(now) {
  const f = tourFirst(); if (now < dayAdd(f, TOUR.days)) return f;
  const k = Math.floor((dayStart(now) - f) / (TOUR.cycle * DAY)); let s = dayAdd(f, k * TOUR.cycle);
  if (now >= dayAdd(s, TOUR.days)) s = dayAdd(f, (k + 1) * TOUR.cycle);
  return s;
}
/* Auslosung (2.87, Pauls Wunsch): Paul wird nach seinem Kampfwert ohne Form gesetzt (inkl. Ausrüstung), nicht nach dem Charakter-Level –
   so bestimmen durchgehend die Fähigkeiten das Turnier, der persönliche Fokus (Säulen-Gewichte) wirkt nicht hinein. Rivalen: ihr Level (= ihr Kampfwert). */
function tourSeedMe() { try { const v = duelF(tourMyVec()); if (isFinite(v) && v > 0) return v; } catch (e) {} return model().level; }
function tourCreate(start) {
  const id = "T" + toDateInput(start), seed = PV.seed || Math.floor(tourHash(id, S.createdAt || 0) * 4294967296), now = Date.now();
  const list = RIVALS.map(r => ({ id: r[0], L: rivalLv(r, Math.min(now, start)) })).concat([{ id: "me", L: tourSeedMe() }]).sort((a, b) => b.L - a.L);
  const lv = {}; for (const x of list) lv[x.id] = Math.round(x.L * 100) / 100;
  const G = TOUR.groups, groups = [...Array(G)].map(() => []);
  for (let p = 0; p * G < list.length; p++) { const pot = list.slice(p * G, p * G + G), perm = [...Array(G).keys()].sort((a, b) => tourHash(seed, "pot", p, a) - tourHash(seed, "pot", p, b)); pot.forEach((x, i) => groups[perm[i]].push(x.id)); }
  for (let g = 0; g < G; g++) groups[g].sort((a, b) => tourHash(seed, "ord", a) - tourHash(seed, "ord", b));
  const mu = {}; for (const x of list) if (x.id !== "me") mu[x.id] = Math.round((tourHash(seed, "mu", x.id) - 0.5) * 0.12 * 1000) / 1000;
  return { id, start, seed, lv, bst: Math.round(clsBoost(Math.min(now, start)) * 100) / 100, groups, mu, res: {}, seen: 0, paid: false, cls: tourClassOf(S.tourBest), star: tourClassOf(S.tourBest) === 3 ? tourStarsOf(tourWinsNow()) : 0, rep: tourRepNow() };
}
/* Aktuelles Turnier anlegen bzw. nach dem Ende (5 Tage vor dem nächsten Start) archivieren und neu auslosen */
function tourEnsure(now = Date.now()) {
  if (!S || !S.createdAt) return null;
  if (!S.tour) { S.tour = tourCreate(tourStartFor(now)); touch(); saveState(); return S.tour; }
  const T = S.tour, end = dayAdd(T.start, TOUR.days);
  if (now >= end && T.paid) { const nx = tourStartFor(now); if (nx > T.start && now >= dayAdd(nx, -5)) {
    S.tourLog = (S.tourLog || []).concat([{ id: T.id, start: T.start, place: T.place, pl: T.pl, w: T.w, W: T.Wend }]).slice(-24);
    S.tour = tourCreate(nx); touch(); saveState(); } }
  return S.tour;
}

/* ---------- Rivalen-Form ---------- */
const tourFormMem = {};
function tourNpcG(T, id, day) {
  const k = T.id + "|" + id; let a = tourFormMem[k]; if (!a) a = tourFormMem[k] = [0];
  while (a.length <= day) { const d = a.length; a.push(a[d - 1] * 0.6 + (tourHash(T.seed, "f", id, d) - 0.5) * 0.12); }
  return clamp((T.mu[id] || 0) + a[Math.max(0, day)], -0.3, 0.3);
}
/* 3.111 (Pauls Wunsch): geänderte Rivalen (T.lvNew[id] = ab Turniertag) kämpfen ab diesem Tag mit ihrem aktuellen Level statt dem
   der Auslosung – frühere Kämpfe bleiben, wie sie waren. Wachsende (Mirio, Shoto) wachsen dabei auch im Turnier weiter. */
/* 3.169: Rivalen-Level enthalten den festen Klassen-Zuschlag (clsBoost) – im Turnier wird er abgezogen, tourNpcT gibt die Klasse wie bisher dazu */
const tourLvAt = (T, id, day) => { const f = T.lvNew && T.lvNew[id], r = id !== "me" && RIVALS.find(x => x[0] === id), arch = r && isArch(r);
  if (f && day >= f && r) { const t = Math.min(Date.now(), dayAdd(T.start, day - 1) + 12 * 3600e3); return rivalLv(r, t) - (arch ? 0 : clsBoost(t)); }
  return (T.lv[id] ?? 50) - (r && !arch ? (T.bst || 0) : 0); };
const tourNpcT = (T, id, day, slot, k) => { let L = tourLvAt(T, id, day); if (slot != null && typeof tourFxL === "function") L = tourFxL(T, id, L, day, slot, k); /* 3.192: Escanor, Broly */ return (L >= 100 ? L : Math.min(100, L + (100 - L) * tourNpcG(T, id, day))) + tourCls(T).T; };   // 3.177: wer über 100 ist, bleibt es   // + Turnierklasse (2.49), ab 2.89 ohne Deckel bei 100
const tourArrow = (T, id, day) => { const g = tourNpcG(T, id, day); return g > 0.03 ? "↑" : g < -0.03 ? "↓" : "→"; };

/* ---------- Pauls Form ---------- */
let TOUR_SIM = 0;
function tourLogsUntil(end, fn) {
  const v0 = ver, c0 = CACHE, cut = [];
  for (const mk in LOGS) { const a = LOGS[mk]; for (let i = a.length - 1; i >= 0; i--) if (a[i].t > end) { cut.push([mk, i, a[i]]); a.splice(i, 1); } }
  /* 2.76: Ein Fasten wird erst am Ende eingetragen. Lief es zum Zeitpunkt end schon, gilt es hier als laufend (wie mit „Starten“),
     sonst verliert ein vergangener Fastentag beim Neuberechnen seinen Status (Essensziele ruhen, Fasten-Tagesziel). */
  let fsx = null; const ft = typeof fastTid === "function" ? fastTid() : null;
  if (ft) for (const [, , e] of cut) if (e.k === "task" && e.task === ft && +e.a > 0) { const s = e.t - e.a * 3600e3; if (s <= end && (fsx == null || s < fsx)) fsx = s; }
  const fHad = !!S.fast, fOld = fHad ? S.fast.start : undefined;
  if (fsx != null) { S.fast = S.fast || {}; S.fast.start = fsx; }
  ver = "tour" + (++TOUR_SIM); CACHE = null;
  try { return fn(); }
  finally { for (let k = cut.length - 1; k >= 0; k--) { const [mk, i, e] = cut[k]; LOGS[mk].splice(i, 0, e); } ver = v0; CACHE = c0;
    if (fsx != null) { if (!fHad) delete S.fast; else if (fOld === undefined) delete S.fast.start; else S.fast.start = fOld; } }
}
/* ---------- Rage-Modus (3.10, Pauls Wunsch) ----------
   Verliert Paul einen Turnierkampf, obwohl seine Chance über 50 % lag, kommt er für 24 h in einen Rage-Modus. Kein Bonus auf den Kampfwert –
   stattdessen bringt Grind in dieser Zeit mehr: Was die Tageswertung ab der Niederlage zulegt, zählt ×(1 + r), und Gold aus Einträgen ×(1 + r).
   Stufen nach der verspielten Chance: über 50 % Ärger ×1,25 · ab 65 % Wut ×1,5 · ab 80 % Rage ×2. Mehrere zugleich: die stärkste zählt.
   Die Tageswertung steigt höchstens bis 100 % (bzw. bis zum Wert mit Erfolgs-Zuschlag). Wird nur aus T.res abgeleitet, kein eigener Zustand. */
const RAGE = { h: 24, tiers: [[0.8, 1, "Rage", "🔥"], [0.65, 0.5, "Wut", "😠"], [0.5, 0.25, "Ärger", "😤"]] };
const rageTier = p => p > 0.5 ? RAGE.tiers.find(x => p >= x[0]) : null;
/* Glückssieg (3.22, Pauls Wunsch „Ein glücklicher Sieg soll ebenfalls motivieren … aber der Bonus ist geringer“): Gewinnt Paul trotz unter 50 % Chance,
   gilt 24 h dieselbe Mechanik wie beim Rage-Modus, nur schwächer – etwa der halbe Zuschlag: unter 50 % 🍀 Rückenwind ×1,1 · unter 35 % ✨ Höhenflug ×1,25 ·
   unter 25 % (⚡ Überraschungssieg) Siegesrausch ×1,5. Überlappt ein Fenster mit Rage oder einem anderen Glückssieg, zählt das stärkste. */
const LUCK = { tiers: [[TOUR_UPSET, 0.5, "Siegesrausch", "⚡"], [0.35, 0.25, "Höhenflug", "✨"], [0.5, 0.1, "Rückenwind", "🍀"]] };
const luckTier = p => p < 0.5 ? LUCK.tiers.find(x => p < x[0]) : null;
/* Bonus-Modus nach einem Ergebnis: Rage nach Niederlage als Favorit, Glückssieg nach Sieg als Außenseiter */
function boostOf(r) {
  if (!r || r.p == null) return null; const ti = r.win ? luckTier(r.p) : rageTier(r.p); if (!ti) return null;
  return { kind: r.win ? "luck" : "rage", r: ti[1], name: ti[2], ic: ti[3], lbl: r.win ? ti[2] : ti[2] + "-Modus", col: r.win ? UPSET_COL : LOSS_COL };
}
let rageMem = { k: "" };
function tourRages(T = S && S.tour) {
  if (!T || !T.res) return []; const k = T.id + "|" + Object.keys(T.res).length; if (rageMem.k === k && rageMem.T === T) return rageMem.v;
  const v = []; for (const key in T.res) { const r = T.res[key], bo = r.t && boostOf(r); if (bo) v.push(Object.assign({ k: key, from: r.t, until: r.t + RAGE.h * 3600e3, p: r.p, opp: r.opp }, bo)); }   // inkl. Glückssieg (3.22)
  v.sort((a, b) => a.from - b.from); rageMem = { k, T, v }; return v;
}
const rageKey = (T = S && S.tour) => tourRages(T).map(x => x.from).join(",");
function rageAt(t, T = S && S.tour) { let b = null; for (const x of tourRages(T)) if (t >= x.from && t < x.until && (!b || x.r > b.r)) b = x; return b; }
const rageFmt = x => `×${String(1 + x.r).replace(".", ",")}`;
let rageSMem = { v: null, m: {} };
function rageS(d0, a) { if (rageSMem.v !== ver) rageSMem = { v: ver, m: {} }; const k = d0 + "|" + a; if (rageSMem.m[k] == null) rageSMem.m[k] = tourScoreBase(d0, a).s; return rageSMem.m[k]; }
/* s = Tageswertung (ohne Rage) des Tages d0 bis end → mit Rage-Zuschlag auf den Zuwachs im Rage-Fenster */
function rageAdd(d0, end, s) {
  const T = S && S.tour, L = tourRages(T); if (!L.length) return { s, add: 0, rg: null };
  let add = 0, rg = null;
  for (const x of L) { const a = Math.max(d0, x.from), b = Math.min(end, x.until); if (b <= a) continue;
    const s0 = rageS(d0, a), s1 = b >= end ? s : rageS(d0, b), v = x.r * Math.max(0, s1 - s0); if (v > add) { add = v; rg = x; } }
  return { s: add > 0 ? Math.min(Math.max(s, 1), s + add) : s, add, rg };
}
/* Tageswertung bis zum Zeitpunkt t mit Rage-Zuschlag (3.10); tourScoreBase ohne */
function tourScore(d0, t) {
  const sc = tourScoreBase(d0, t), end = Math.min(t, d0 + DAY - 1, Date.now()), ra = rageAdd(d0, end, sc.s);
  return ra.add > 0 ? Object.assign({}, sc, { s0: sc.s, s: ra.s, rg: ra.add, rgx: ra.rg, rgDone: 1 }) : sc;
}
/* Tageswertung bis zum Zeitpunkt t (Einträge danach zählen nicht) */
function tourScoreBase(d0, t) {
  const end = Math.min(t, d0 + DAY - 1, Date.now());
  const calc = () => {
    const gs = dayGoals(d0), g = gs.length ? gs.reduce((s, x) => s + x[1], 0) / gs.length : 0;
    const n = S.nodes.ghTraini, wd = ((new Date(d0).getDay() + 6) % 7) + 1, tr = n ? Math.min(1, trainCov(n, end).cov) : 0;   /* 3.202: volle Dosis der letzten 7 Tage statt Anteil der Kalenderwoche */
    const z = S.ord && typeof ordHouseZ === "function" ? ordHouseZ(end) : null, ha = z == null ? 0.5 : Math.min(1, z / ORD.full);
    let b = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "wert" && e.t >= d0 && e.t <= end) b += e.pr ? TOUR.pr : e.cf ? TOUR.cf : e.fx ? TOUR.fx : 0;   // 3.17: 📈 Fortschritt +5 % (Pauls Wunsch), Bestätigung +10 %, Rekord +25 %
    b = Math.min(TOUR.bonusMax, b);
    const dv = typeof devDay === "function" ? devDay(d0, end) : { mode: "off", v: 0 };
    const sc = { g, tr, ha, b, wk: dv.v, wm: dv.mode }; sc.s = tourSOf(sc); return sc;
  };
  return Object.values(LOGS).some(a => a.some(e => e.t > end)) ? tourLogsUntil(end, calc) : calc();
}
/* Volle Tage: zwischengespeichert, solange sich bis zum Tagesende nichts geändert hat (Signatur aller Einträge bis dahin) */
const tourDayMem = {};
function tourSigs(days) {
  const ev = []; for (const mk in LOGS) for (const e of LOGS[mk]) ev.push([e.t, (e.a || 0) + ":" + (e.task || e.node || e.k) + ":" + (e.to ?? "")]);
  ev.sort((a, b) => a[0] - b[0]);
  const out = {}; let h = 0, i = 0;
  for (const d of days) { const end = d + DAY - 1; while (i < ev.length && ev[i][0] <= end) { h = (Math.imul(h ^ Math.floor(ev[i][0] / 1000), 16777619) + hashStr(ev[i][1]) * 1e6) >>> 0; i++; } out[d] = h + ":" + i; }
  return out;
}
let tourWMem = { k: "" };
function tourWDays(upto) {
  const T = S.tour, key = `${ver}|${upto}|${T && T.id}|${rageKey(T)}`; if (tourWMem.k === key && tourWMem.S === S) return tourWMem.v;
  const f = firstEntry(healthSrc()), from = Math.max(dayAdd(T.start, -21), f === Infinity ? upto : dayStart(f));
  const days = []; for (let d = from; d <= upto; d = dayAdd(d, 1)) days.push(d);
  const sig = tourSigs(days), v = {}; let W = 0.5;
  const rgs = tourRages(T);   // Rage (3.10) im Schlüssel der Tage
  for (const d of days) { const sg = sig[d] + (typeof devOff === "function" && devOff(d) ? "|off" : "") + rgs.filter(x => x.from < d + DAY && x.until > d).map(x => `|rg${x.from}:${x.r}`).join(""); let m = tourDayMem[d]; if (!m || m.sig !== sg || m.S !== S) m = tourDayMem[d] = { sig: sg, S, sc: tourScore(d, d + DAY - 1) };   // Frei-Tage im Schlüssel (2.85)
    W = clamp(W + TOUR.alpha * (m.sc.s - W), 0, 1); v[d] = { W, sc: m.sc }; }
  tourWMem = { k: key, S, v }; return v;
}
/* Form zum Zeitpunkt t: gestern abgerechnet, heute nur nach oben */
function tourWAt(t, sOverride) {
  const d0 = dayStart(t), y = dayAdd(d0, -1), hist = tourWDays(y), Wp = hist[y] ? hist[y].W : 0.5;
  let sc = sOverride || tourScore(d0, t);
  if (sOverride && !sOverride.rgDone) { const ra = rageAdd(d0, Math.min(t, d0 + DAY - 1), sOverride.s); if (ra.add > 0) sc = Object.assign({}, sOverride, { s0: sOverride.s, s: ra.s, rg: ra.add, rgx: ra.rg }); }   // Rage auch in Vorschauen (3.10)
  return { W: Math.min(1, Wp + TOUR.alpha * Math.max(0, sc.s - Wp)), Wp, sc };
}
function tourMyVec(dL) { const st = sysStats(); return DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); if (!x) return 1; const L = x.L + ((dL && dL[x.id]) || 0); return typeof combatL === "function" ? combatL(ab, L) : clamp(L, 1, 100); }); }   // dL: Level-Änderung je Attribut-ID (3.04, Prognose)   // inkl. Ausrüstung (2.48)
function tourShift(v, T, cap = 200) { let sh = 0; for (let k = 0; k < 14; k++) { const w = v.map(x => clamp(x + sh, 1, cap)); sh += T - duelF(w); } return v.map(x => clamp(x + sh, 1, cap)); }
/* Pauls Turnier-Kampfwert (2.91, Pauls Wunsch „auch meine Grenze nicht bei 100“): wie bei den Rivalen bleibt der normale Teil (Kampfwert + Form) bis 100;
   was Ausrüstung und Kampferfahrung über 100 heben, sowie Tränke, Nervenstärke und Heldentrank kommen obendrauf – ohne Deckel. Unter 100 ändert sich nichts. */
const tourTp = (KW, Wb, dT) => tourT(Math.min(100, KW), Wb) + Math.max(0, KW - 100) + (dT || 0);
/* Siegchance Paul gegen opp an Tag day mit Form W */
/* 3.102 (Pauls Wunsch): skD = was deine eigenen Fähigkeiten an Siegchance bringen (gleiche Würfe mit/ohne, Ausrüstung und
   Gegner-Fähigkeiten gleich). Im Turnier zählt dieser Unterschied voll auf die Siegchance. Anzeige im Duell-Kopf (vsHtml). */
function tourChance(T, key, opp, day, W, t, dL, uv = null) {   // uv: angenommene ★ Überwindung (3.236, Vorschau)
  const bo = typeof tourBoosts === "function" && t ? tourBoosts(t, /^k/.test(key), key) : { gap: 0, dT: 0 }; if (uv != null) { bo.dT += uv - (bo.ueb || 0); bo.ueb = uv; }   // Waffenkammer (2.48)
  const v = tourMyVec(dL), KW = duelF(v), Wb = typeof tourWb === "function" ? tourWb(W, bo.gap) : W, Tp = tourTp(KW, Wb, bo.dT), To = tourNpcT(T, opp, day, t != null ? (hourOf(t) < 17 ? 0 : 1) : null, key);   // 3.192: Uhrzeit für Escanor/Broly
  bo.dW = Wb - W;
  const tid = tourTid(T, opp), A = tourShift(v, Tp), B = duelVer() === 2 ? rivalFitVec(tid, rvProf(tid) || [6, 6, 6, 6, 6], To) : duelFit(rvProf(tid) || [6, 6, 6, 6, 6], To, 200), skB = typeof rivalSk === "function" ? rivalSk(B, To, tid) : null;   // 3.55: Rivalen-Fähigkeiten
  /* 3.20 (Pauls Entscheidung nach Simulation): Pauls Siegchance = ⅔ Rundenkampf + ⅓ Rivalen-Formel Φ(Abstand/7,5). Der Rundenkampf war steiler
     als die Kämpfe der Rivalen untereinander (−5 Level: 12 % statt 25 %). Mit ⅓: −10 → 4 %, −5 → 16 %, gleich → 47 %, +5 → 80 %, +10 → 95 %.
     Turnierplätze im Schnitt unverändert, Einzelkämpfe etwas offener; Profil und Lücken zählen weiter zu zwei Dritteln. */
  const seed = Math.floor(tourHash(T.seed, key) * 4294967296), pF = tourPhi((Tp - To) / TOUR.npcSd);
  /* 3.23 Spezialfähigkeiten (Pauls Wunsch „nicht nur zu ⅔“): Unterschied im Rundenkampf mit/ohne Fähigkeiten kommt voll auf die Siegchance */
  /* 3.40: Rüstung (Lebenspunkte) und Stiefel (Tempo) wirken nicht auf den Kampfwert, sondern im Rundenkampf – ihr Unterschied zählt wie die Fähigkeiten voll (gD) */
  const skO = typeof skParams === "function" ? skParams(t || Date.now(), true) : null, gs = typeof gearSk === "function" ? gearSk() : null, sk = fightSk(skO, gs);
  /* 3.152: wie duelOdds – Fähigkeiten beider Seiten zu SK_W, Rüstung/Waffe voll */
  const q = duelParts(A, B, seed, TOUR.nPaul, skO, gs, skB), gD = q.gD, skD = q.skD;
  return { p: clamp((1 - TOUR.mix) * q.pR0 + TOUR.mix * pF + gD + q.bD + skD, 0, 1), pR: q.pR0, pF, skD, gD, sk: skO ? sk : gs, skO, gs, skB, A, B, Tp, To, KW, W, bo };
}
const r1 = x => Math.round(x * 10) / 10, r3 = x => Math.round(x * 1000) / 1000;
function tourResolve(T, key, opp, t, day, kind) {
  const w = tourWAt(t), c = tourChance(T, key, opp, day, w.W, t), u = tourHash(T.seed, "u", key), win = u < c.p;
  if (c.bo && c.bo.held) c.bo.held.used = key;   // Heldentrank verbraucht
  const r = { t, opp, kind, p: r3(c.p), u: r3(u), win, W: r3(w.W), Tp: r1(c.Tp), To: r1(c.To), A: c.A.map(r1), B: c.B.map(r1), sc: [w.sc.g, w.sc.tr, w.sc.ha, w.sc.b].map(x => Math.round(x * 100) / 100), bW: r3(c.bo.dW || 0), bT: r1(c.bo.dT || 0), skD: r3(c.skD || 0) };   // 3.102: Anteil der eigenen Fähigkeiten
  /* 3.166: Diese zwei Zeilen standen seit 3.128 versehentlich hinter dem Kommentar oben – Kampfberichte wurden ohne Fähigkeiten nachgespielt */
  if (duelVer() === 2) { r.dv = 2; if (c.skB) r.skB = c.skB; }   // 3.48: mit Duell 2.0 gerechnet; 3.55: Rivalen-Fähigkeiten
  if (c.sk) { r.sk = c.sk; r.skD = r3(c.skD); if (c.gD) r.gD = r3(c.gD); }   // Fähigkeiten (3.23), Rüstung/Stiefel (3.40)
  r.dl = 1;   // 3.166: vollständig gespeichert → Duelllevel im Bericht
  T.res[key] = r;
  if (c.bo.ueb) r.uv = c.bo.ueb;   // 3.236: ★ Überwindung im Kampfbericht
  if (win) {   // Belohnung je Sieg (nie XP)
    const D = Math.max(10, rewardStats().avgDay || 0) * tourCls(T).prize, g = goldCfg();   // ab 2.90 auch das Sieg- und Revanche-Gold mit Klassen-Zuschlag (Pauls Wunsch)
    const e = { id: uid(), t, k: "tour", his: true, name: `Turnier: Sieg gegen ${tourName(opp)}`, g: g.on ? Math.max(1, Math.round(D * 0.1)) : 0 };
    if (kind === "g" && /^g(\d+):/.test(key) && +key.match(/^g(\d+):/)[1] >= 19) { const first = Object.entries(T.res).find(([k, x]) => k !== key && x.opp === opp && x.kind === "g" && !x.win); if (first && g.on) { e.g += Math.round(D * 0.1); e.rev = true; } }
    if (c.p < TOUR_UPSET && g.chests) { addChest(e, 2, "Turnier: Überraschungssieg"); e.upset = true; }
    if (g.on && /^kg/.test(key)) e.g += Math.round(300 * tourCls(T).prize); else if (g.on && /^ks/.test(key)) e.g += Math.round(100 * tourCls(T).prize);   // K.-o.-Siege (2.48), Klasse (2.49)
    if (g.on && typeof perkV === "function" && perkV("siegpraemie")) e.g += Math.round(perkV("siegpraemie") * tourCls(T).prize);   // Siegprämie (2.53)
    const mk = monthKey(t); (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk);
  }
  touch(); saveState();
  return r;
}

/* ---------- Ablauf berechnen (Gruppen, Entscheidungsduelle, K.-o.) ---------- */
function tourPairs(grp, r) { const n = grp.length, m = n - 1, rr = r % m, rot = [grp[0]].concat(grp.slice(1).map((_, i) => grp[1 + ((i + rr) % m)])), out = []; for (let i = 0; i < n / 2; i++) out.push([rot[i], rot[n - 1 - i]]); return out; }
let tourCMem = { k: "" };
function tourCalc(T, now = Date.now()) {
  const key = `${T.id}|${ver}|${Math.floor(now / 60000)}`; if (tourCMem.k === key && tourCMem.S === S) return tourCMem.v;
  if (typeof rageStart === "function") rageStart(T);   // 3.192: Brolys Zorn in zeitlicher Reihenfolge
  const out = { mine: [], groups: [], pi: null, gold: null, silver: null, place: null, done: false, gIdx: {} };
  const grpOf = {}; T.groups.forEach((g, i) => g.forEach(id => grpOf[id] = i)); out.grpOf = grpOf;
  const duel = (k, a, b, day, slot, kind, label) => {
    if (typeof escNoonSlot === "function") slot = escNoonSlot(T, k, a, b, slot);   // 3.192: Escanors Mittagsduell im K.-o.
    const t = tourAt(T, day, slot), mine = a === "me" || b === "me", opp = a === "me" ? b : a;
    let x = null;
    if (t <= now) {
      if (mine) { const r = T.res[k] || tourResolve(T, k, opp, t, day, kind); x = { w: r.win ? "me" : opp, pa: a === "me" ? r.p : 1 - r.p }; }
      else { const p = tourPhi((tourNpcT(T, a, day, slot, k) - tourNpcT(T, b, day, slot, k)) / TOUR.npcSd); x = { w: tourHash(T.seed, "u", k) < p ? a : b, pa: p }; }
      if (typeof rageHook === "function") rageHook(T, k, a, b, t, x);   // 3.192: Brolys Zorn
    }
    if (mine) out.mine.push({ k, opp, day, slot, t, kind, label, x, r: T.res[k] || null });
    return x;
  };
  /* Gruppen */
  const st = {}, h2h = {};
  const rounds = 2 * (Math.max(...T.groups.map(g => g.length)) - 1);
  T.groups.forEach((grp, gi) => {
    for (const id of grp) st[id] = { id, g: gi, w: 0, l: 0, sp: 0, n: 0 };
    for (let r = 0; r < 2 * (grp.length - 1); r++) { const day = Math.floor(r / 2) + 1, slot = r % 2;
      for (const [a, b] of tourPairs(grp, r)) { const k = `g${r}:${a}:${b}`, x = duel(k, a, b, day, slot, "g", `Gruppe ${TOUR_GN[gi]} · ${r < grp.length - 1 ? "Hinrunde" : "Rückrunde"}`); if (!x) continue;
        const L = x.w === a ? b : a; st[x.w].w++; st[L].l++; st[a].sp += x.pa; st[b].sp += 1 - x.pa; st[a].n++; st[b].n++; h2h[x.w + ">" + L] = (h2h[x.w + ">" + L] || 0) + 1; } }
  });
  const cmp = (a, b) => b.w - a.w || ((h2h[b.id + ">" + a.id] || 0) - (h2h[a.id + ">" + b.id] || 0)) || b.sp - a.sp || (T.lv[b.id] || 0) - (T.lv[a.id] || 0);
  out.groups = T.groups.map(g => g.map(id => st[id]).sort(cmp));
  out.st = st;
  const gEnd = tourAt(T, Math.ceil(rounds / 2), (rounds - 1) % 2);
  if (now < gEnd) { tourCMem = { k: key, S, v: out }; if (typeof rageDone === "function") rageDone(); return out; }
  /* Entscheidungsduelle: die Siebten um 2 Plätze im Gold-K.-o., die Dreizehnten um 4 Plätze im Silber-K.-o. (2.47) – jeder gegen jeden, 5 Runden */
  const playIn = (place, tag, label) => {
    const list = out.groups.map(g => g[place]).filter(Boolean).sort(cmp), ps = {}; for (const x of list) ps[x.id] = { id: x.id, w: 0, sp: 0, base: x };
    TOUR.pi.forEach(([day, slot], k) => { const q = TOUR.piPairs[k]; for (const [i, j] of [[q[0], q[1]], [q[2], q[3]]]) { const a = list[i]?.id, b = list[j]?.id; if (!a || !b) continue; const x = duel(`${tag}${k}:${a}:${b}`, a, b, day, slot, tag, label); if (!x) continue; ps[x.w].w++; ps[a].sp += x.pa; ps[b].sp += 1 - x.pa; } });
    return { list: Object.values(ps).sort((a, b) => b.w - a.w || b.sp - a.sp || cmp(a.base, b.base)), ids: ps, done: now >= tourAt(T, ...TOUR.pi[TOUR.pi.length - 1]) };
  };
  out.pi = playIn(TOUR.direct, "p", "Entscheidungsduell · Gold");
  out.pi13 = playIn(TOUR.silver, "q", "Entscheidungsduell · Silber");
  const piRank = out.pi.list, ps = out.pi.ids, qRank = out.pi13.list;
  if (!out.pi.done) { tourCMem = { k: key, S, v: out }; if (typeof rageDone === "function") rageDone(); return out; }
  /* K.-o.: Setzliste */
  const direct = []; for (let p = 0; p < TOUR.direct; p++) direct.push(...out.groups.map(g => g[p]).filter(Boolean).sort(cmp));
  const goldIds = direct.map(x => x.id).concat(piRank.slice(0, 2).map(x => x.id));
  const byPlace = (from, to) => { const r = []; for (let p = from; p <= to; p++) r.push(...out.groups.map(g => g[p]).filter(Boolean).sort(cmp)); return r.map(x => x.id); };
  const silverIds = piRank.slice(2).map(x => x.id).concat(byPlace(TOUR.direct + 1, TOUR.silver - 1), qRank.slice(0, TOUR.silverPi).map(x => x.id));
  const restIds = silverIds.concat(qRank.slice(TOUR.silverPi).map(x => x.id), byPlace(TOUR.silver + 1, 99));
  /* 3.103 (Pauls Wunsch: Dynamik statt vorhersehbarer Setzliste): Nach der Vorrunde werden Gold- und Silber-K.-o. komplett zufällig
     ausgelost – jeder kann auf jeden treffen, auch auf Gruppenersten oder Teilnehmer der eigenen Gruppe. Gilt für Turniere, deren
     K.-o. bei der Einführung noch nicht begonnen hatte (T.drawV = 1); ältere behalten die Setzliste. */
  if (T.drawV == null) { T.drawV = now < tourAt(T, ...TOUR.ko[0]) ? 1 : 0; try { saveState(); } catch (e) {} }
  const bracket = (ids, tag) => { if (T.drawV === 1) return ids.slice().sort((a, b) => tourHash(T.seed, "draw", tag, a) - tourHash(T.seed, "draw", tag, b));
    const b = TOUR_ORDER.map(i => ids[i - 1]); for (let i = 0; i < b.length; i += 2) if (grpOf[b[i]] === grpOf[b[i + 1]]) for (let j = i + 2; j < b.length; j += 2) if (grpOf[b[j + 1]] !== grpOf[b[i]] && grpOf[b[i + 1]] !== grpOf[b[j]]) { [b[i + 1], b[j + 1]] = [b[j + 1], b[i + 1]]; break; } return b; };
  const ko = (ids, tag, base) => {
    let cur = bracket(ids, tag); const rounds = [], place = {}; let size = cur.length, sf = null;
    for (let j = 0; j < TOUR.ko.length && cur.length > 1; j++) { const [day, slot] = TOUR.ko[j], nx = [], pairs = [];
      for (let i = 0; i < cur.length; i += 2) { const a = cur[i], b = cur[i + 1], x = duel(`k${tag}${j}:${a}:${b}`, a, b, day, slot, tag, `${tag === "s" ? "Silber · " : ""}${TOUR.koNames[j]}`); pairs.push({ a, b, x });
        if (x) { nx.push(x.w); place[x.w === a ? b : a] = [base + size / 2 + 1, base + size]; } else nx.push(null); }
      rounds.push({ name: TOUR.koNames[j], day, slot, pairs });
      if (j === TOUR.ko.length - 2) sf = pairs;
      if (nx.some(v => v == null)) { cur = null; break; } cur = nx; size /= 2; }
    if (cur && cur.length === 1) place[cur[0]] = [base + 1, base + 1];
    let third = null;
    if (tag === "g" && sf && sf.every(p => p.x)) { const [a, b] = sf.map(p => p.x.w === p.a ? p.b : p.a), [day, slot] = TOUR.third, x = duel(`kg3:${a}:${b}`, a, b, day, slot, "g", "Spiel um Platz 3"); third = { a, b, x }; if (x) { place[x.w] = [base + 3, base + 3]; place[x.w === a ? b : a] = [base + 4, base + 4]; } }
    return { rounds, place, third };
  };
  out.gold = ko(goldIds, "g", 0); out.silver = ko(restIds.slice(0, 32), "s", 32);
  const outIds = restIds.slice(32); out.out = outIds;
  const pl = id => out.gold.place[id] || out.silver.place[id] || (outIds.includes(id) ? [65 + outIds.indexOf(id), 65 + outIds.indexOf(id)] : null);
  out.placeOf = pl; out.place = pl("me");
  out.done = now >= tourAt(T, TOUR.days, 1);
  tourCMem = { k: key, S, v: out }; if (typeof rageDone === "function") rageDone(); return out;
}

/* ---------- Tick: auflösen, Endabrechnung, Meldungen ---------- */
function tourTick(now = Date.now()) {
  const T = tourEnsure(now); if (!T || now < tourAt(T, 1, 0) - 0) return null;
  const c = tourCalc(T, now), mine = c.mine.filter(m => m.x);
  if (c.done && !T.paid) {
    const p = c.place || [65, 100], best = Math.min(...(S.tourLog || []).map(x => (x.pl || [999])[0]), 999);
    const sk1 = p[0] === 1 ? ((S.tourStreak || 0) + 1) : 0, skM = 1 + ARENA.streak * Math.max(0, sk1 - 1); S.tourStreak = sk1; if (sk1 > (S.tourStreakBest || 0)) S.tourStreakBest = sk1;   // 3.183: Siegesserie
    const tier = p[0] === 1 ? 5 : p[0] === 2 ? 4 : p[0] <= 4 ? 3 : p[0] <= 8 ? 3 : p[0] <= 34 ? 2 : p[0] <= 64 ? 1 : 0, mult = p[0] >= 3 && p[0] <= 4 ? 1.5 : p[0] >= 9 && p[0] <= 16 ? 2 : 1;
    const e = { id: uid(), t: tourAt(T, TOUR.days, 1), k: "tour", his: true, name: `Turnier beendet: ${tourPlaceTxt(p)}`, g: goldCfg().on ? Math.round(tourPrize(p[0]) * tourCls(T).prize * (1 + perkV("preisgeld") / 100) * skM) : 0, fin: true };   // Preisgeld (2.53); 3.183: × Siegesserie
    if (sk1 >= 2) e.name += ` · 🔥 Serie ×${sk1} (+${fmt(Math.round((skM - 1) * 100))} % Prämie)`;
    if (tier && goldCfg().chests) addChest(e, tier, `Turnier: ${tourPlaceTxt(p)}`, mult);
    if (p[0] < best && (S.tourLog || []).length) { e.best = true; if (goldCfg().chests) addChest(e, 1, "Turnier: neue Bestplatzierung"); }
    const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk);
    T.paid = true; T.place = p[0]; T.pl = p; T.w = mine.filter(m => m.r && m.r.win).length; T.Wend = r3(tourWAt(now).W);
    const lastF = mine.filter(m => m.r || T.res[m.k]).slice(-1)[0]; hallAdd(T, p[0], lastF && lastF.opp);   // Ruhmeshalle (2.92)
    hofAdd(T, c);   // Hall of Fame (3.21)
    const bets = betSettle(T, p); if (bets.length) setTimeout(() => toast(bets.map(b => b.win ? `💰 Einsatz gewonnen: ${esc(betGoalTxt(b))} ${goldTxt(b.paid || 0, true)}` : `💰 Einsatz verloren: ${esc(betGoalTxt(b))} (${betValTxt(b)})`).join("<br>")), 1500);   // Einsatz (2.92)
    const Tb = tourClsNext().T;   // 3.169: Klassen-Zuschlag vorher
    const c0 = tourClassOf(S.tourBest); S.tourBest = Math.min(S.tourBest || 999, p[0]); const c1 = tourClassOf(S.tourBest);
    if (p[0] === 1) { const pr0 = prestNow(); S.tourWins = tourWinsNow() + 1; relGrant(T.id); const st = tourStarsOf(S.tourWins), pr1 = prestNow();   // 3.183: Relikt, +10 Fähigkeitspunkte, Prestige (Meister-Erfahrung 3.185 entfernt)
      setTimeout(() => toast(`🏺 <b>Relikt wählen</b> (Schatz → Waffenkammer) · <b>+${ARENA.skWin} Fähigkeitspunkte</b> im freien Topf${sk1 >= 2 ? ` · 🔥 Siegesserie ×${sk1}: +${fmt(Math.round((skM - 1) * 100))} % Siegprämie` : ""}`), 2700);
      if (pr1 && pr1 !== pr0) { e.name += ` · 👑 ${pr1[1]}`; setTimeout(() => toast(`👑 Neuer Titel: <b>${esc(pr1[1])}</b> – mit goldenem Rahmen ums Profilbild und in der Ruhmeshalle.`), 3900); } if (st > 0) { e.name += ` · Meister-Stern ★${st}`; e.star = st; const nc = tourClsNext(); setTimeout(() => toast(`🏆 Meister-Stern <b>★${st}</b> – ab dem nächsten Turnier sind die Gegner +${nc.T} stärker, die Prämien +${Math.round((nc.prize - 1) * 100)} %.`), 900); } }   // Endlos-Modus (2.89)
    { const ra = typeof skReAward === "function" ? skReAward(p[0], true) : null; if (ra && ra.add) { e.name += ` · ♻ Neuverteilung +${ra.add}`; setTimeout(() => toast(`♻ <b>Neuverteilung +${ra.add}</b> (${ra.out.map(x => esc(x[0])).join(", ")}) – du darfst gelernte Fähigkeits-Ränge zurückgeben und neu verteilen.`), 2100); } }   // 3.162
    if (c1 > c0) { e.name += ` · neue Turnierklasse: ${TOUR_CLS[c1].name}`; e.cls = c1; const nc = tourClsNext(); setTimeout(() => toast(`⚔ Neue Turnierklasse: <b>${TOUR_CLS[c1].name}</b> – ab dem nächsten Turnier sind die Gegner +${nc.T} stärker, die Prämien +${Math.round((nc.prize - 1) * 100)} %.`), 900); }
    else if (p[0] > 1 && p[0] <= TOUR_REP.place) { S.tourRep = tourRepNow() + 1; const n = S.tourRep, pr = Math.round((tourClsNext().prize - 1) * 100); e.name += ` · Stammgast ×${n}`; e.rep = n; setTimeout(() => toast(`🎟 <b>Stammgast im Gold-K.-o. ×${n}</b> – ab dem nächsten Turnier gibt es insgesamt +${pr} % Turnier-Gold. Die Gegner bleiben gleich stark.`), 900); }   // 3.175
    { const Ta = tourClsNext().T; if (Ta > Tb && typeof clsRampAdd === "function") { clsRampAdd(Ta - Tb, now); setTimeout(() => toast(`📈 Alle Rivalen wachsen in den nächsten ${CLS_RAMP} Tagen um +${fmt(Ta - Tb)} Level – sie haben mit dir Schritt gehalten.`), 3300); } }   // 3.169
    touch(); saveState(); checkBadges();
  }
  if (mine.length > (T.seen || 0)) { const nw = mine.slice(T.seen || 0); T.seen = mine.length; saveState();
    const last = nw[nw.length - 1], r = last.r || T.res[last.k];
    if (r && typeof toast === "function") setTimeout(() => toast(`⚔ ${last.label}: ${tourUpset(r) ? `<b style="color:${UPSET_COL}">⚡ Überraschungssieg</b>` : r.win ? `<b style="color:var(--ok)">Sieg</b>` : `<b style="color:${LOSS_COL}">Niederlage</b>`} gegen ${esc(tourName(last.opp))} (Chance ${Math.round(r.p * 100)} %)${tourUpset(r) && goldCfg().chests ? " · seltene Truhe" : ""}${nw.length > 1 ? ` · ${nw.length} neue Ergebnisse` : ""}${boostOf(r) ? (() => { const bo = boostOf(r); return `<br><b style="color:${bo.col}">${bo.ic} ${bo.lbl}</b>: 24 h zählt alles, was du erledigst, ${rageFmt(bo)} – in der Tageswertung (Form) und beim Gold.`; })() : ""}`), 300); }
  return c;
}
/* Endplatz-Prämie in Gold (2.48, Pauls Wunsch: lohnt ab Silber-K.-o., steigt im Gold-K.-o. gravierend) */
/* 2.93 (Pauls Wunsch): Silber-Sieg und Silber-Finale fast so viel wie das Gold-K.-o. – wer aus einer schweren Gruppe kommt und im Silber-K.-o. alles
   bzw. alles bis aufs Finale gewinnt, hat mindestens so gut gekämpft wie jemand, der in der Vorrunde ein paar Plätze höher lag. */
const TOUR_PRIZE = [[1, 40000], [2, 30000], [3, 23000], [4, 20000], [8, 15000], [16, 10000], [32, 6500], [33, 6000], [34, 5500], [36, 2500], [40, 2000], [48, 1600], [64, 1200]];
const tourPrize = place => { for (const [p, g] of TOUR_PRIZE) if (place <= p) return g; return 0; };
const tourPlaceTxt = p => !p ? "–" : p[0] === p[1] ? `Platz ${p[0]}` : `Platz ${p[0]}–${p[1]}`;

/* ---------- Anzeige ---------- */
function tourNext(T, c, now = Date.now()) { return c.mine.filter(m => !m.x && m.t > now - 60000).sort((a, b) => a.t - b.t)[0] || null; }
function tourKoNext(T, c) {   // nächster K.-o.-Gegner, sobald bekannt
  for (const br of [c.gold, c.silver]) if (br) for (const rd of br.rounds) for (const p of rd.pairs) if (!p.x && (p.a === "me" || p.b === "me")) return { opp: p.a === "me" ? p.b : p.a, t: tourAt(T, rd.day, rd.slot), label: rd.name, day: rd.day };
  return null;
}
let tourLiveMem = { k: "" };
/* 3.03 (Pauls Wunsch): Kämpfe an einem späteren Tag. Dafür zählt der heutige Tag voll in die Form (um Mitternacht abgerechnet, auch nach unten);
   Tage dazwischen werden als gleichbleibend angenommen, der Kampftag selbst hebt nur. */
function tourWSettle(sc, now = Date.now()) { const d0 = dayStart(now), y = dayAdd(d0, -1), h = tourWDays(y), Wp = h[y] ? h[y].W : 0.5; return clamp(Wp + TOUR.alpha * (rageAdd(d0, d0 + DAY - 1, tourSOf(sc)).s - Wp), 0, 1); }
const tourIsFut = (n, now = Date.now()) => dayStart(n.t) > dayStart(now);
function tourLive(T, n) {   // Chance jetzt und mit allen Tageszielen
  const now = Date.now(), key = `${ver}|${n.k}|${Math.floor(now / 60000)}`; if (tourLiveMem.k === key && tourLiveMem.S === S) return tourLiveMem.v;
  const t = Math.min(now, n.t), fut = tourIsFut(n, now), w = tourWAt(t), sMax = Object.assign({}, w.sc, { g: 1 }); sMax.s = tourSOf(sMax);
  const Wof = sc => fut ? tourWSettle(sc, now) : tourWAt(t, sc).W;
  const W0 = fut ? Wof(w.sc) : w.W, Wm = Wof(sMax), wm = Object.assign({}, tourWAt(t, sMax), { W: Wm });
  const c = tourChance(T, n.k, n.opp, n.day, W0, n.t), cm = tourChance(T, n.k, n.opp, n.day, Wm, n.t);
  const v = { w, c, cm, wm, fut, W0, Wof }; tourLiveMem = { k: key, S, v }; return v;
}
/* 2.81 (Pauls Wunsch): Was bis zur Kampfzeit noch drin ist, Schritt für Schritt aufbauend (der Tag hebt die Form nur, wenn er besser ist als gestern,
   darum einzeln oft fast nichts): alle Tagesziele → + Training (Wochendosis bis heute) → + Haus 90 % → + neuer Rekord. */
function tourSteps(T, n, lv) {
  const t = Math.min(Date.now(), n.t), sc0 = lv.w.sc, sc = Object.assign({}, sc0), out = [];
  let dL = null;
  const calc = () => { sc.s = tourSOf(sc); const c = tourChance(T, n.k, n.opp, n.day, lv.Wof ? lv.Wof(sc) : tourWAt(t, sc).W, n.t, dL, uv); return { p: c.p, Tp: c.Tp }; }; let uv = null;
  if (sc.g < 0.999) { const gs = dayGoals(dayStart(t)), open = gs.filter(g => g[1] < 1 - 1e-9).length; sc.g = 1; out.push(Object.assign({ label: "Alle Tagesziele", sub: `noch ${open} von ${gs.length} offen` }, calc())); }
  if (sc.tr < 0.999) { const it = healthItem("ghTraini"), N = S.nodes.ghTraini, wd = ((new Date(dayStart(t)).getDay() + 6) % 7) + 1, miss = Math.max(0, 1 - (N ? trainCov(N, t).cov : 0));
    sc.tr = 1; out.push(Object.assign({ label: "+ Training", sub: `noch ${Math.max(1, Math.ceil(miss * it.parts[0].dose))} harte Sätze oder ${Math.max(1, Math.ceil(miss * it.parts[1].dose))} min Zone 2` }, calc())); }
  if (sc.wm === "work" && sc.wk < 0.999) { const left = Math.max(0.5, Math.ceil((1 - sc.wk) * DEV.full * 2) / 2); sc.wk = 1; out.push(Object.assign({ label: "+ " + DEV.name, sub: `noch ${fmtAmt(left)} h ${DEV.name} (7 h = 100 %)` }, calc())); }
  if (sc.ha < 0.999) { sc.ha = 1;
    /* 3.04 (Pauls Wunsch): Ein ordentliches Haus hebt nicht nur die Tageswertung (Form), sondern über den 7-Tage-Schnitt auch Status und damit
       den Kampfwert. Annahme: Haus jetzt auf 90 % und so gehalten bis zur Kampfzeit; der Schnitt steigt um (90 % − Zustand) × Stunden ÷ 168. */
    let dS = 0; if (typeof ordHouseZAvg === "function" && S.nodes.fdd59cf2) { const Z = ordHouseZ(), A0 = ordHouseZAvg(), h = Math.max(0, (n.t - Date.now()) / 3600e3);
      if (Z != null && A0 != null && Z < ORD.full) dS = Math.max(0, ordStatusGain(A0, Math.min(1, A0 + (ORD.full - Z) * Math.min(1, h / (ORD_AVG_DAYS * 24))))); }
    if (dS >= 0.05) dL = { fdd59cf2: dS };
    out.push(Object.assign({ label: "+ Haus", sub: `Zustand ${fmt(sc0.ha * ORD.full * 100)} → ${fmt(ORD.full * 100)} %${dS >= 0.05 ? ` · Status +${fmt1(dS)} bis zum Kampf` : ""}` }, calc())); }
  if (typeof uebAt === "function" && baTask()) { const d0 = dayStart(Date.now()), a = uebAt(n.t).v, b = uebAt(n.t, [d0]).v;   // 3.236: heute noch üben
    if (b > a) { uv = b; out.push(Object.assign({ label: "+ ★ Überwindung", sub: `noch ${fmtAmt(Math.round((uebNeed(d0) - uebAmt(d0)) * 100) / 100)} ${uebUnit()} ${esc(baTask().name)} → +${b} Duelllevel` }, calc())); } }
  if (sc.b < TOUR.bonusMax - 1e-9) { sc.b = Math.min(TOUR.bonusMax, sc.b + TOUR.pr); out.push(Object.assign({ label: "+ neuer Rekord", sub: "+25 % Tageswertung" }, calc())); }
  return out;
}
function tourStepsHtml(T, n, lv) {
  const st = tourSteps(T, n, lv), off = tourDl(lv.c).me - lv.c.Tp; let prev = lv.c.p;
  const row = (label, sub, p, Tp, d) => `<div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><span style="min-width:0;overflow-wrap:anywhere"><b class="small">${label}</b>${sub ? `<span class="small muted" style="display:block">${sub}</span>` : ""}</span><span class="num" style="white-space:nowrap;text-align:right"><b>${Math.round(p * 100)} %</b><span class="small muted" style="display:block">${d != null ? `${d >= 0 ? "+" : "−"}${Math.abs(d)} · ` : ""}Duelllevel ${fmt1(Tp + off)}</span></span></div>`;
  return `<div class="sheetcard" style="gap:10px"><div class="small muted">${lv.fut ? "Heute bis Mitternacht noch drin, jeweils zusätzlich:" : `Bis ${fmtClock(hourOf(n.t))} Uhr noch drin, jeweils zusätzlich:`}</div>${row(lv.fut ? "Wenn der Tag so endet" : "Jetzt", "", lv.c.p, lv.c.Tp, null)}${st.length ? st.map(x => { const d = Math.round(x.p * 100) - Math.round(prev * 100); prev = x.p; return row(x.label, x.sub, x.p, x.Tp, d); }).join("") : `<div class="small muted">Mehr geht heute nicht: Tagesziele, Training und Haus sind voll.</div>`}</div>`;
}
const tourRang = Tv => tierOf(Tv);
/* 3.166: Duelllevel im Turnier (mit Form, Tränken, Fähigkeiten und Ausrüstung) – für dich und den Gegner gleich gemessen */
const tourDl = c => ({ me: duelRate(c.A, c.Tp, c.skO, c.gs).L, rv: duelRate(c.B, c.To, c.skB, null).L });
function tourMyDl(Tp, now = Date.now()) { return duelRate(tourShift(tourMyVec(), Tp), Tp, typeof skParams === "function" ? skParams(now, true) : null, typeof gearSk === "function" ? gearSk() : null).L; }
/* Gespeicherter Kampf: sk enthält Fähigkeiten und Waffe/Rüstung zusammen */
function tourResDl(r) { const g = {}, k = {}; for (const x in r.sk || {}) (/^(hpA|dmgA|agiA)$/.test(x) ? g : k)[x] = r.sk[x]; const n = o => Object.keys(o).length ? o : null; return { me: duelRate(r.A, r.Tp, n(k), n(g)).L, rv: duelRate(r.B, r.To, r.skB || null, null).L }; }
function tourCardHtml() {
  if (!S || !S.createdAt) return "";
  let T, c; try { T = tourEnsure(); if (!T) return ""; c = tourCalc(T); } catch (e) { console.error(e); return ""; }
  const now = Date.now(), day = tourDayOf(T, now), gi = c.grpOf.me, row = gi != null ? c.groups[gi].findIndex(x => x.id === "me") : -1, me = c.st && c.st.me;
  const btn = `<button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="touropen">Turnier</button>`;
  let head, body = "";
  if (now < T.start) head = `Turnier ab ${tourTimeTxt(T.start).replace(/ 00:00$/, "")} · Gruppe ${TOUR_GN[gi]}`;
  else if (c.done) head = `Turnier beendet · ${tourPlaceTxt(c.place)}`;
  else head = `${T.cls ? tourCls(T).name + "-" : ""}Turnier · Tag ${Math.min(TOUR.days, day)}/${TOUR.days} · Gruppe ${TOUR_GN[gi]} · Platz ${row + 1}${me ? ` (${me.w}–${me.l})` : ""}`;
  const n = c.done ? null : tourNext(T, c, now) || (() => { const k = tourKoNext(T, c); return k ? Object.assign({ k: "next", kind: "k" }, k) : null; })();
  if (n && n.k !== "next") {
    const lv = tourLive(T, n), dl = tourDl(lv.c), rk = tourRang(dl.me), today = dayStart(n.t) === dayStart(now);
    body += `<div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><div style="font-weight:700;overflow-wrap:anywhere">${today ? "Heute" : tourTimeTxt(n.t).split(" ").slice(0, 2).join(" ")} ${fmtClock(hourOf(n.t))} gegen ${esc(tourName(n.opp))} <span class="muted num" style="font-weight:600">${fmt1(dl.rv)} ${tourArrow(T, n.opp, n.day)}</span></div>
      <div class="small muted">${lv.fut ? "Siegchance, wenn heute so endet" : "Siegchance jetzt"} <b class="num" style="color:var(--ink)">${Math.round(lv.c.p * 100)} %</b>${lv.cm.p > lv.c.p + 0.005 && (today || lv.fut) ? ` · mit allen Tageszielen <b class="num" style="color:var(--ink)">${Math.round(lv.cm.p * 100)} %</b>` : ""}</div>
      <div class="small muted">Form ${fmt((lv.fut ? lv.W0 : lv.w.W) * 100)} %${lv.fut ? " (nach heute)" : ""} → <b style="color:${rk[1]}">${rk[0]}</b> (Duelllevel ${fmt1(dl.me)})</div>${lv.c.bo && lv.c.bo.ueb ? `<div style="margin-top:3px">${uebChip(lv.c.bo.ueb)}</div>` : ""}</div>${btn}</div>`;
  } else if (n) body += `<div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0" class="small muted">${esc(n.label)} ${tourTimeTxt(n.t)} gegen ${esc(tourName(n.opp))}</div>${btn}</div>`;
  else body += `<div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0" class="small muted">${c.done ? "Das nächste Turnier beginnt am Tag nach dem Finale." : c.place ? `Für dich ist das Turnier vorbei · ${tourPlaceTxt(c.place)}` : c.pi && row + 1 <= TOUR.direct ? `Gruppenphase geschafft: Platz ${row + 1} – sicher im Gold-K.-o. (ab Tag 23).` : c.pi && row + 1 > TOUR.direct + 1 && row + 1 <= TOUR.silver ? `Gruppenphase vorbei: Platz ${row + 1} – sicher im Silber-K.-o. um die Plätze 33–64 (ab Tag 23).` : c.pi && row + 1 > TOUR.silver + 1 ? `Gruppenphase vorbei: Platz ${row + 1} – ausgeschieden. Dein Endplatz (65–100) steht nach den Entscheidungsduellen fest.` : c.pi ? "Entscheidungsduelle laufen – warte auf deinen nächsten Kampf." : "Warte auf die nächste Runde."}</div>${btn}</div>`;
  const last = c.mine.filter(m => m.x).slice(-1)[0];
  if (last && last.r && now - last.t < 18 * 3600e3) body += `<button class="link small" style="text-align:left" data-act="tourduel" data-id="${esc(last.k)}">Zuletzt ${fmtClock(hourOf(last.t))} Uhr: <b style="color:${tourResCol(last.r)}">${tourUpset(last.r) ? "⚡ Überraschungssieg" : last.r.win ? "Sieg" : "Niederlage"}</b> gegen ${esc(tourName(last.opp))} (Chance ${Math.round(last.r.p * 100)} %) · Bericht</button>`;
  body += tourRageLine(now);   // Rage (3.10)
  body += `<div class="small muted">🏆 ${tourGoalTxt()}</div>`;   // Laufbahn (2.89)
  { const bl = tourBetLine(T, now); if (bl) body += `<button class="link small" style="text-align:left" data-act="touropen">${esc(bl)} ›</button>`; }   // Einsatz (2.92)
  return `<section class="sheetcard tourcard" style="gap:8px"><div class="eyebrow">⚔ ${esc(head)}</div>${body}</section>`;
}
/* 3.66 (Pauls Wunsch): Turnier als eigene Kachel neben Rangliste, Historie und Verlauf – kurzer Stand als Untertitel */
function tourTileTxt() {
  if (!S || !S.createdAt) return "";
  let T, c; try { T = tourEnsure(); if (!T) return ""; c = tourCalc(T); } catch (e) { return ""; }
  const gi = c.grpOf.me, row = gi != null ? c.groups[gi].findIndex(x => x.id === "me") + 1 : 0, now = Date.now();
  return now < T.start ? `ab ${fmtDate(T.start)}` : c.done ? tourPlaceTxt(c.place) : c.place ? tourPlaceTxt(c.place) : `Gruppe ${TOUR_GN[gi]} · Platz ${row}`;
}
function tourLineHtml() {   // Startseite (Liga-Box) – seit 3.66 nicht mehr angezeigt
  if (!S || !S.createdAt) return "";
  let T, c; try { T = tourEnsure(); if (!T) return ""; c = tourCalc(T); } catch (e) { return ""; }
  const gi = c.grpOf.me, row = gi != null ? c.groups[gi].findIndex(x => x.id === "me") + 1 : 0, now = Date.now();
  const txt = now < T.start ? `ab ${tourTimeTxt(T.start).split(" ").slice(0, 2).join(" ")} · Gruppe ${TOUR_GN[gi]}` : c.done ? tourPlaceTxt(c.place) : c.place ? `raus · ${tourPlaceTxt(c.place)}` : `Tag ${Math.min(TOUR.days, tourDayOf(T, now))} · Gruppe ${TOUR_GN[gi]}, Platz ${row}`;
  return `<button class="lgline" data-act="touropen" style="--lc:#E3AE4A"><span class="small"><b>⚔ Turnier</b> <span class="muted">${esc(txt)}</span></span></button>`;
}
/* Aktueller Stand der Turnierform: Form, vorübergehendes Duelllevel und Rang. Für die Turnier-Seite und (3.247, Pauls Wunsch) die Arena-Übersicht */
function tourFormNow(now = Date.now()) {
  const w = tourWAt(now), KW = duelF(tourMyVec()), bo = typeof tourBoosts === "function" ? tourBoosts(now, false, "") : { gap: 0, dT: 0 }, Wb = typeof tourWb === "function" ? tourWb(w.W, bo.gap) : w.W, Tp = tourTp(KW, Wb, bo.dT), Dl = tourMyDl(Tp, now);
  return { w, KW, bo, Wb, Tp, Dl, rk: tourRang(Dl) };
}
function viewTour() {
  const T = tourEnsure(); if (!T) return topbar(`<h2>Turnier</h2>`);
  const c = tourCalc(T), now = Date.now(), gi = c.grpOf.me;
  let h = topbar(`<div style="display:flex;align-items:center;gap:10px;min-width:0"><button class="iconbtn" data-act="tab" data-tab="arena" aria-label="Zurück zur Arena">${ICON.back}</button><h2 style="margin:0;min-width:0;overflow:hidden;text-overflow:ellipsis">Turnier</h2></div>`);
  /* Form */
  const { w, KW, bo, Wb, Tp, Dl, rk } = tourFormNow(now), sc = w.sc;
  const cl = tourCls(T), ncl = (TOUR_CLS[(T.cls || 0) + 1] ? Object.assign({}, TOUR_CLS[(T.cls || 0) + 1], { prize: tourCls({ cls: (T.cls || 0) + 1, rep: T.rep }).prize }) : null) || (T.cls === 3 ? { name: `Meister ★${((T.star || 0) + 1)}`, why: "nächsten Turniersieg", T: cl.T + TOUR_STAR.T, prize: Math.round((cl.prize + TOUR_STAR.prize) * 100) / 100 } : null);
  /* 3.64 (Pauls Wunsch): Navigation oben – zu deinen Kämpfen, deiner Gruppe und zur Übersicht aller Gruppen */
  h += `<div class="seg" role="group" aria-label="Turnier-Bereiche" style="margin-bottom:12px"><button type="button" data-act="tourjump" data-id="tour-kampf">Deine Kämpfe</button>${gi != null ? `<button type="button" data-act="tourjump" data-id="tour-gruppe">Gruppe ${TOUR_GN[gi]}</button>` : ""}<button type="button" data-act="tourgroups" data-id="${gi != null ? gi : 0}">Alle Gruppen</button></div>`;
  h += `<section class="sheetcard" style="gap:10px"><div class="eyebrow">${esc(T.id.slice(1).split("-").reverse().join("."))} – ${fmtDate(dayAdd(T.start, TOUR.days - 1))} · Tag ${clamp(tourDayOf(T, now), 0, TOUR.days)}/${TOUR.days}</div>
    <div class="small"><b>Turnierklasse: ${esc(cl.name)}</b>${cl.T ? ` <span class="muted">· Gegner +${cl.T} Kampfwert · Prämien +${Math.round((cl.prize - 1) * 100)} %</span>` : ""}${ncl ? `<span class="muted" style="display:block">Nächste Klasse „${esc(ncl.name)}“ nach dem ${esc(ncl.why)}: Gegner +${ncl.T}, Prämien +${Math.round((ncl.prize - 1) * 100)} %.</span>` : ""}</div>
    ${tourLadderHtml(T)}${tourHallHtml()}${tourHofHtml()}
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><div><div class="small muted">Deine Turnierform</div><div class="bignum num" style="font-size:36px;white-space:nowrap">${fmt(w.W * 100)} %</div></div>
      <div style="text-align:right"><div class="small muted">Turnier-Rang (vorübergehend)</div><div style="font-weight:800;font-size:22px;color:${rk[1]}">${rk[0]}</div><div class="small muted num">Duelllevel <b style="color:var(--ink)">${fmt1(Dl)}</b></div><div class="small muted num">Kampfwert ${fmt1(KW)} · Form ${dlSign(Tp - KW)} · Fähigkeiten & Stil\u00a0${dlSign(Dl - Tp)}</div>${(x => bo.gap || x > 0.001 ? `<div class="small muted num">inkl. ${bo.gap ? `Form ${fmt(w.W * 100)} → ${fmt(Wb * 100)} %` : ""}${bo.gap && x > 0.001 ? " · " : ""}${x > 0.001 ? `+${fmtAmt(x)} Kampfwert` : ""} aus der Waffenkammer</div>` : "")(bo.dT - (bo.ueb || 0))}${bo.ueb ? `<div style="margin-top:3px">${uebChip(bo.ueb)}</div>` : ""}</div></div>
    ${bar(w.W)}
    <div class="small muted">Heute bisher: Tagesziele ${fmt(sc.g * 100)} % · Training ${fmt(sc.tr * 100)} % · Haus ${fmt(sc.ha * 100)} %${sc.wm === "work" || (sc.wm === "opt" && sc.wk) ? ` · ${esc(DEV.name)} ${fmt(sc.wk * 100)} %` : ""}${sc.b ? ` · Erfolge +${fmt(sc.b * 100)} %` : ""} → Tageswertung ${fmt(sc.s * 100)} %${sc.rg ? ` <b style="color:${sc.rgx.col || LOSS_COL}">(${sc.rgx.ic} ${sc.rgx.name} +${fmt(sc.rg * 100)} %)</b>` : ""} (Form bis gestern ${fmt(w.Wp * 100)} %)</div>${tourRageLine()}
    <details class="erk duelhow"><summary class="small muted">So entsteht die Form</summary><p class="erk small muted">Jeden Tag: 55 % Tagesziele + 20 % Training (Wochendosis bis heute) + 25 % Haus (Zustand ÷ 90 %). An Arbeitstagen (Mo–Fr, nicht frei) zählt ${esc(DEV.name)} 25 % (7 h = 100 %, bis 10 h mehr), die übrigen Teile zusammen 75 %; am Wochenende zählt sie nur, wenn sie den Tag hebt. Ein neuer Rekord zählt +25 %, eine Bestwert-Bestätigung +10 %, ein 📈 Fortschritt (über der letzten Messung) +5 % (zusammen höchstens +25 % am Tag). Nach einer Niederlage trotz über 50 % Chance zählt 24 h lang, was die Tageswertung dazugewinnt, ×1,25 bis ×2 (Rage-Modus); nach einem Sieg mit unter 50 % Chance ×1,1 bis ×1,5 (🍀 Rückenwind, ✨ Höhenflug, ⚡ Siegesrausch). Die Form ist der gleitende Schnitt: jeder Tag zählt etwa ein Fünftel. Am Kampftag zählt der Tag bis zur Kampfzeit nur, wenn er die Form hebt – abgerechnet wird um Mitternacht. Die Form schließt einen Teil des Abstands zu 100: 50 % = dein Kampfwert, ${[0.6, 0.7, 0.8, 0.9, 0.95, 1].map(x => `${fmt(x * 100)} % → ${fmt(tourG(x) * 100)} %`).join(", ")} des Abstands; unter 50 % sinkt er (30 % → −10 %). Je höher die Form, desto mehr bringt jeder Prozentpunkt (am meisten zwischen 90 und 95 %). Weil höchstens ${fmt(tourG(1) * 100)} % des Abstands geschlossen werden, entscheidet dein Level immer mit. Ausrüstung (auch veredelt), Kampferfahrung und Lückenschluss heben den Kampfwert, Kampfelixier und Heldentrank (nur K.-o.) den Turnier-Kampfwert, Nervenstärke jeden K.-o.-Kampf; ★ Überwindung (Bonus-Attribut geübt) bringt bis zu +4 Duelllevel bis zum Ende des nächsten Tages; Turnierroutine und Konzentrationstrank heben die Form (Schatz → Waffenkammer und Talente). Kampfwert und Form zusammen reichen bis 100; Ausrüstung, Talente und Tränke können dich darüber heben. Deine Siegchance im Turnier: zu ⅔ aus dem Rundenkampf (alle fünf Werte, Erstschlag, Lücken), zu ⅓ aus dem Kampfwert-Abstand wie bei den Rivalen untereinander.</p></details></section>`;
  h += tourBetHtml(T, c, now);   // Einsatz (2.92)
  /* Pauls Kämpfe */
  const nx = tourNext(T, c, now);
  const all = c.mine.slice().sort((a, b) => a.t - b.t), row = m => { const r = m.r || T.res[m.k], fut = !m.x;
    return `<button class="rrow" data-act="tourduel" data-id="${esc(m.k)}" style="display:grid;grid-template-columns:auto minmax(0,1fr) auto"><span class="small muted num" style="min-width:74px">${tourTimeTxt(m.t).split(" ").slice(0, 2).join(" ")}<br>${fmtClock(hourOf(m.t))}</span><span style="min-width:0;overflow-wrap:anywhere"><b>${esc(tourName(m.opp))}</b> <span class="small muted">${esc(m.label)}</span></span><span class="small num" style="text-align:right;white-space:nowrap;color:${fut ? "var(--muted)" : tourResCol(r)}">${fut ? (m === nx ? "als<br>Nächstes" : "") : `${tourUpset(r) ? "⚡ Sieg" : r.win ? "Sieg" : "Niederl."}<br>${Math.round(r.p * 100)} %`}</span></button>`; };
  const done = all.filter(m => m.x), fut = all.filter(m => !m.x), shown = fut.slice(0, 3), rest = all.filter(m => !shown.includes(m));   // 2.83: oben nur die nächsten Kämpfe, Abgeschlossene unter „Alle Kämpfe“
  h += `<section id="tour-kampf" style="scroll-margin-top:70px"><div class="sechead"><h3>Deine Kämpfe</h3><span class="small muted num">${done.filter(m => (m.r || T.res[m.k] || {}).win).length}–${done.filter(m => !(m.r || T.res[m.k] || {}).win).length} · 12 und 21 Uhr</span></div><div class="rlist">${shown.map(row).join("") || `<div class="empty">${all.length ? "Gerade keine offenen Kämpfe." : "Keine Kämpfe."}</div>`}</div>${rest.length ? `<details class="duelhow" style="margin-top:8px"><summary class="small muted">Alle ${all.length} Kämpfe${done.length ? ` · ${done.length} abgeschlossen` : ""}</summary><div class="rlist" style="margin-top:8px">${all.map(row).join("")}</div></details>` : ""}</section>`;
  /* 2.80 (Pauls Wunsch): Gegner in Gruppe und Entscheidung antippen → Kampfvorschau. Nächster offener Kampf gegen ihn, sonst der letzte. */
  const oppK = {}; for (const m of all) { const cur = oppK[m.opp]; if (!m.x) { if (!cur || cur.x || m.t < cur.t) oppK[m.opp] = m; } else if (!cur || (cur.x && m.t > cur.t)) oppK[m.opp] = m; }
  const tapRow = (id, style, inner) => oppK[id] && id !== "me" ? `<button class="rrow" data-act="tourduel" data-id="${esc(oppK[id].k)}" aria-label="Kampfvorschau gegen ${esc(tourName(id))}" style="${style}">${inner}</button>` : `<div class="rrow${id === "me" ? " me" : ""}" style="${style}">${inner}</div>`;
  const chev = id => oppK[id] && id !== "me" ? `<span class="muted" aria-hidden="true"> ›</span>` : "";
  /* Gruppe */
  /* 3.01 (Pauls Wunsch): In der Gruppe steht bei dir der Turnier-Kampfwert von jetzt (inkl. Ausrüstung, Tränke, Form) und darunter, woraus er besteht. */
  const bon = Dl - (T.lv.me || 0), meLv = `<span class="small num" style="color:var(--ok);white-space:nowrap">⚔ ${fmt1(Dl)}</span> <span class="small muted num" style="white-space:nowrap">(${fmt1(T.lv.me || 0)} ${bon < 0 ? "−" : "+"} ${fmt1(Math.abs(bon))})</span>`;
  if (gi != null) { const g = c.groups[gi], day = clamp(tourDayOf(T, now), 1, TOUR.days);
    h += `<section id="tour-gruppe" style="scroll-margin-top:70px"><div class="sechead"><h3>Gruppe ${TOUR_GN[gi]}</h3><span class="erk small muted">1–6 Gold · 7 Entscheidung Gold · 8–12 Silber · 13 Entscheidung Silber</span></div><div class="rlist">${g.map((x, i) => tapRow(x.id, `display:grid;grid-template-columns:28px minmax(0,1fr) auto${i === TOUR.direct - 1 ? ";border-bottom:2px solid #E3AE4A" : i === TOUR.direct ? ";border-bottom:2px dashed #E3AE4A" : i === TOUR.silver - 1 ? ";border-bottom:2px solid #AEB8C4" : i === TOUR.silver ? ";border-bottom:2px dashed #AEB8C4" : ""}`, `<span class="num muted">${i + 1}</span><span style="min-width:0;overflow-wrap:anywhere">${esc(tourName(x.id))} ${x.id === "me" ? meLv : `<span class="small muted num">${fmt1(T.lv[x.id] || 0)} ${tourArrow(T, x.id, day)}</span>`}</span><span class="num small" style="white-space:nowrap">${x.w}–${x.l}${chev(x.id)}</span>`)).join("")}</div><div class="erk small muted" style="margin-top:6px">Gegner antippen: Kampfvorschau des nächsten Kampfs gegen ihn. Bei den Gegnern steht ihr Level (= Kampfwert) ohne Tagesform, Pfeil = Formtrend. Bei dir ⚔ = dein Duelllevel jetzt (Level bei der Auslosung + Bonus aus Profil, Ausrüstung, Fähigkeiten, Tränken, ★ Überwindung und Form).</div></section>`; }
  /* Entscheidungsduelle und K.-o. */
  const piHtml = (pi, title, sub, n, col) => `<section><div class="sechead"><h3>${title}</h3><span class="small muted">${sub}</span></div><div class="rlist">${pi.list.map((x, i) => tapRow(x.id, `display:grid;grid-template-columns:28px minmax(0,1fr) auto${i === n - 1 ? `;border-bottom:2px solid ${col}` : ""}`, `<span class="num muted">${i + 1}</span><span style="min-width:0;overflow-wrap:anywhere">${esc(tourName(x.id))} <span class="small muted">Gruppe ${TOUR_GN[c.grpOf[x.id]]}</span></span><span class="num small" style="white-space:nowrap">${x.w} ${x.w === 1 ? "Sieg" : "Siege"}${chev(x.id)}</span>`)).join("")}</div></section>`;
  if (c.pi) h += piHtml(c.pi, "Entscheidung Gold", "die 5 Siebten · 2 kommen ins Gold-K.-o.", 2, "#E3AE4A");
  if (c.pi13) h += piHtml(c.pi13, "Entscheidung Silber", "die 5 Dreizehnten · 4 kommen ins Silber-K.-o.", TOUR.silverPi, "#AEB8C4");
  for (const [br, title] of [[c.gold, "Gold-K.-o. · Plätze 1–32"], [c.silver, "Silber-K.-o. · Plätze 33–64"]]) { if (!br) continue;
    h += `<section><div class="sechead"><h3>${title}</h3>${T.drawV === 1 ? `<span class="small muted">🎲 frei ausgelost</span>` : ""}</div>${br.rounds.map(rd => `<div class="small muted" style="margin:10px 0 4px">${esc(rd.name)} · ${tourTimeTxt(tourAt(T, rd.day, rd.slot))}</div><div class="rlist">${rd.pairs.map(p => `<div class="rrow${p.a === "me" || p.b === "me" ? " me" : ""}" style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)"><span style="min-width:0;overflow-wrap:anywhere;${p.x && p.x.w === p.a ? "font-weight:700" : ""}">${esc(tourName(p.a))}</span><span class="small muted">–</span><span style="min-width:0;overflow-wrap:anywhere;text-align:right;${p.x && p.x.w === p.b ? "font-weight:700" : ""}">${esc(tourName(p.b))}</span></div>`).join("")}</div>`).join("")}${br.third ? `<div class="small muted" style="margin:10px 0 4px">Spiel um Platz 3</div><div class="rlist"><div class="rrow" style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)"><span>${esc(tourName(br.third.a))}</span><span class="small muted">–</span><span style="text-align:right">${esc(tourName(br.third.b))}</span></div></div>` : ""}</section>`; }
  if (c.place) h += `<div class="sheetcard"><b>Dein Endplatz: ${tourPlaceTxt(c.place)}</b>${S.tourBest && S.tourBest < 999 ? `<span class="small muted">Bestplatzierung bisher: Platz ${S.tourBest}</span>` : ""}</div>`;
  h += `<details class="erk duelhow" style="margin-top:12px"><summary class="small muted">Ablauf und Belohnungen</summary><p class="erk small muted">5 Gruppen à 20, jeder gegen jeden mit Hin- und Rückrunde, täglich um 12 und 21 Uhr (Tag 1–19). Platz 1–6 kommen ins Gold-K.-o. (Plätze 1–32), die fünf Siebten kämpfen jeder gegen jeden (Tag 20–22), die besten zwei kommen dazu. Ins Silber-K.-o. (Plätze 33–64) kommen die drei übrigen Siebten, Platz 8–12 jeder Gruppe und die besten vier der fünf Dreizehnten aus eigenen Entscheidungsduellen (ebenfalls Tag 20–22). Beide K.-o.-Runden ab Tag 23, jeweils 21 Uhr. Wer ausscheidet, wird nach der Gruppenphase eingeordnet (Plätze 65–100). Am Tag nach dem Finale beginnt das nächste Turnier.</p><p class="erk small muted">Endplatz-Prämie: Silber 49–64 1.200 · 41–48 1.600 · 37–40 2.000 · 35–36 2.500 · Silber-Finale 5.500 · Silber-Sieg 6.000 Gold. Gold-K.-o. 17–32 6.500 · Achtelfinale 10.000 · Viertelfinale 15.000 · Platz 4 20.000 · Platz 3 23.000 · Finale 30.000 · Sieg 40.000 Gold. Dazu Truhen nach Platz (Sieg mythisch … Plätze 35–64 gewöhnlich). Turnierklasse: nach dem ersten Achtelfinale „Herausforderer“ (Gegner +${TOUR_CLS[1].T}, Prämien +10 %), nach dem ersten Halbfinale „Elite“ (+${TOUR_CLS[2].T}, +20 %), nach dem ersten Sieg „Meister“ (+${TOUR_CLS[3].T}, +30 %), danach je weiterem Sieg ein Meister-Stern (+1, +5 %), jeweils ab dem nächsten Turnier und dauerhaft. Jedes weitere Achtelfinale oder besser hebt die Prämien dauerhaft um 5 % (ab dem 11. Mal 2 %), ohne dass die Gegner stärker werden. Je Sieg Gold (10 % deines Tagesgolds), K.-o.-Sieg Silber +100 und Gold +300, Überraschungssieg (Chance unter 25 %) eine seltene Truhe, gewonnene Revanche extra Gold. Der Prämien-Zuschlag gilt für alles Turnier-Gold: Siege, Revanche, K.-o.-Gold, Endplatz und die Talente Siegprämie und Preisgeld (Truhen bleiben gleich). Keine XP.</p></details>`;
  return h;
}
function openTourDuel(k) {
  const T = S.tour; if (!T) return; const c = tourCalc(T), m = c.mine.find(x => x.k === k); if (!m) return;
  const fxT = typeof tourFxTag === "function" ? tourFxTag(T, m.opp, m.day, m.slot, k) : "";   // 3.192: Escanor nach Uhrzeit, Broly nach Zorn
  const r = m.r || T.res[k], rn = tourName(m.opp), rv = tourRival(m.opp), img = rv ? rivalImg(rv, { T, t: m.t, day: m.day, slot: m.slot, k }) : null, tr = tierOf(fxT && typeof tourFxL === "function" ? tourFxL(T, m.opp, tourLvAt(T, m.opp, m.day), m.day, m.slot, k) + (T.bst || 0) : T.lv[m.opp] || 0), pic = img ? `<img src="${img}" alt="">` : rivalSvg(m.opp, tr[1]), nick = rv ? esc(rivalNick(rv)) + (fxT ? ` · ${fxT}` : "") : "";
  let body = "";
  if (r) {
    const lost = !r.dv && !r.sk && r.skD != null, rdv = r.dv || (lost ? 2 : 1), rskB = r.skB || (lost && typeof rivalSk === "function" ? rivalSk(r.B, r.To, tourTid(T, m.opp)) : null), dl = r.dl ? tourResDl(r) : null;   // lost: Kämpfe seit 3.128 ohne gespeicherte Fähigkeiten (3.166)
    const st = sysStats(), rows = DUEL_ORDER.map((ab, i) => ({ ab, name: (st.find(y => y.ab === ab) || {}).name || ab, me: r.A[i], rv: r.B[i] }));
    const rnd = duelRng(Math.floor(tourHash("rep", k, T.seed) * 4294967296)); let log = []; for (let j = 0; j < 400; j++) { const l = []; if (duelFight(r.A, r.B, rnd, l, r.sk, rdv, rskB) === r.win) { log = l; break; } if (!j) log = l; }
    const rep = duelReport(log, rows, rn);
    const bst = boostOf(r), skPc = Math.round((r.skD || 0) * 100), note = [tourUpset(r) ? `<b style="color:${UPSET_COL}">⚡ Überraschungssieg!</b>` : "", bst ? `<b style="color:${bst.col}">${bst.ic} ${bst.lbl} ${rageFmt(bst)}</b>` : "", skPc ? `Fähigkeiten <b style="color:var(--${skPc > 0 ? "ok" : "warn"})">${skPc > 0 ? "+" : "−"}${Math.abs(skPc)}</b> Prozentpunkte` : ""].filter(Boolean).join(" · ");
    body = `${vsHtml({ me: { pic: avatarHtml(), name: "Du", tr: tierOf(dl ? dl.me : r.Tp), sub: `Form ${fmt(r.W * 100)} %` }, rv: { pic, name: esc(rn), tr, sub: nick },
        big: r.win ? "Sieg" : "Niederlage", word: 1, col: tourResCol(r), cap: `Chance war ${Math.round(r.p * 100)} %`, p: r.p, note,
        dl: dl ? [dl.me, dl.rv] : [r.Tp, r.To], dlName: dl ? "" : "Kampfwert", rows: dl ? [["Kampfwert mit Form", fmt1(vsR(r.Tp) - (r.uv || 0)), fmt1(vsR(r.To))], r.uv ? ["★ Überwindung", vsD(r.uv), ""] : null, ["Fähigkeiten & Stil", vsD(dl.me - vsR(r.Tp)), vsD(dl.rv - vsR(r.To))]] : [] })}
      ${rskB ? vsSkills(r.B, r.To || T.lv[m.opp] || 0, tourTid(T, m.opp), rn, true) : ""}
      ${rep.length ? `<div class="sheetcard duelrep" style="gap:6px"><b class="small" style="color:var(--ink)">Kampfbericht</b>${rep.map(x => `<span class="small">${x}</span>`).join("")}</div>` : ""}
      ${hofCardHtml(m.opp, true)}
      <div class="small muted">Tageswertung bis ${fmtClock(hourOf(m.t))} Uhr: Tagesziele ${fmt(r.sc[0] * 100)} % · Training ${fmt(r.sc[1] * 100)} % · Haus ${fmt(r.sc[2] * 100)} %${r.sc[3] ? ` · Erfolge +${fmt(r.sc[3] * 100)} %` : ""}</div>`;
  } else {
    const lv = tourLive(T, m), now = Date.now(), nx2 = c.mine.filter(x => !x.x && x.t > now - 60000).sort((a, b) => a.t - b.t).slice(0, 2), today = nx2.includes(m) || dayStart(m.t) === dayStart(now);   // 3.03: die nächsten zwei Kämpfe mit Schritten
    const gapD = Math.round((dayStart(m.t) - dayStart(now)) / DAY), dl = tourDl(lv.c);
    /* 3.180: Kampfwert + Form (+ Trank und Vorteile, Klasse) + Fähigkeiten & Stil = Duelllevel */
    const q = lv.c, uv = (q.bo && q.bo.ueb) || 0, dT = vsR(((q.bo && q.bo.dT) || 0) - uv), Lr = vsR(tourLvAt(T, m.opp, m.day)), cl = tourCls(T).T, skPc = Math.round((q.skD || 0) * 100), ar = tourArrow(T, m.opp, m.day);
    body = `${vsHtml({ me: { pic: avatarHtml(), name: "Du", tr: tierOf(dl.me), sub: `Level ${fmt1(model().level)}` }, rv: { pic, name: esc(rn), tr, sub: nick },
        big: `${Math.round(q.p * 100)}<small>%</small>`, col: q.p >= 0.5 ? "var(--ok)" : "", cap: "Siegchance", p: q.p,
        note: `${lv.fut ? "Wenn der heutige Tag so endet" : "Stand jetzt"}${skPc ? ` · Fähigkeiten <b style="color:var(--${skPc > 0 ? "ok" : "warn"})">${skPc > 0 ? "+" : "−"}${Math.abs(skPc)}</b> Prozentpunkte` : ""}`,
        dl: [dl.me, dl.rv], rows: [["Kampfwert", fmt1(vsR(q.KW)), fmt1(Lr)], ["Form", `${vsD(vsR(q.Tp) - dT - uv - vsR(q.KW))} <span class="small muted">${fmt(q.W * 100)} %</span>`, `${vsD(vsR(q.To) - cl - Lr)} <span class="small muted">${ar}</span>`],
          Math.abs(dT) >= 0.05 ? ["Trank & Vorteile", vsD(dT), ""] : null, uv ? ["★ Überwindung", vsD(uv), ""] : null, cl ? ["Klasse", "", vsD(cl)] : null, ["Fähigkeiten & Stil", vsD(dl.me - vsR(q.Tp)), vsD(dl.rv - vsR(q.To))]] })}
      ${q.skB ? vsSkills(q.B, q.To, tourTid(T, m.opp), rn) : ""}
      ${today ? tourStepsHtml(T, m, lv) + (lv.fut ? `<div class="erk small muted">Für diesen Kampf zählt der heutige Tag voll in die Form (etwa ein Fünftel, um Mitternacht abgerechnet) – auch nach unten, wenn er schwächer ist als deine Form.${gapD > 1 ? " Die Tage bis dahin sind als gleichbleibend angenommen." : ""} Am Kampftag zählt der Tag bis ${fmtClock(hourOf(m.t))} Uhr nur, wenn er die Form hebt. Die Chance hängt auch vom Kampfstil des Gegners ab.</div>` : `<div class="erk small muted">Der heutige Tag zählt etwa ein Fünftel in die Form und nur, wenn er sie hebt. Die Chance hängt auch vom Kampfstil des Gegners ab.</div>`) : `<div class="erk small muted">Tagesziele, Training (Wochendosis) und ein ordentliches Haus heben am Kampftag die Form, ein neuer Rekord gibt +25 % Tageswertung.</div>`}`;
  }
  openSheet(`${sheetHead("Turnier-Duell", `${esc(m.label)} · ${tourTimeTxt(m.t)}`)}<div class="duel">${body}</div>`, { kind: "tourduel", id: k });
}
/* Abzeichen */
BADGES.push(
  { id: "tourko", icon: "⚔", name: "Im K.-o.", desc: "Im Turnier die Gold-K.-o.-Runde erreicht", tier: 1, val: () => (S.tourBest || 999) <= 32 ? 1 : 0, goal: 1 },
  { id: "tourhf", icon: "⚔", name: "Halbfinalist", desc: "Im Turnier unter die letzten 4", tier: 2, val: () => (S.tourBest || 999) <= 4 ? 1 : 0, goal: 1 },
  { id: "tourwin", icon: "⚔", name: "Turniersieger", desc: "Ein Turnier gewonnen", tier: 3, val: () => (S.tourBest || 999) <= 1 ? 1 : 0, goal: 1 });
/* Kurzzeile Laufbahn für die Erledigen-Karte (2.89) */
function tourGoalTxt() { const best = S.tourBest || 999, k = tourClassOf(best), st = tourStarsOf(tourWinsNow()), nm = k === 3 && st ? `Meister ★${st}` : TOUR_CLS[k].name;
  return `Klasse ${nm} · nächstes Ziel: ${k === 0 ? "Achtelfinale → Herausforderer" : k === 1 ? "Halbfinale → Elite" : k === 2 ? "Turniersieg → Meister" : `weiterer Sieg → ★${st + 1}`}`; }
/* Titel im Charakter-Kopf ab dem ersten Turniersieg (2.89) */
function tourTitleHtml() { const x = hofStats("me"), hl = x.n ? `<div class="small muted bonusline">🏛 ${x.n} ${x.n === 1 ? "Turnier" : "Turniere"} · Bestplatz ${x.best} · Ø Platz ${fmt(x.avg)}${x.g ? ` · Gold-K.-o. ${x.g}×` : ""}${x.sw ? ` · 🏅 Silber-Sieg ${x.sw}×` : ""}</div>` : "";   // Hall of Fame (3.21)
  return tourTitleHtml0() + hl; }
function tourTitleHtml0() { const w = tourWinsNow(); if (!w) return ""; const st = tourStarsOf(w), pr = prestNow(), sc = S.tourStreak || 0; return `<div class="small bonusline" style="color:var(--gold)">${pr ? `👑 <b>${esc(pr[1])}</b> · ` : ""}🏆 Turniermeister${st ? ` ★${st}` : ""} · ${w} ${w === 1 ? "Turniersieg" : "Turniersiege"}${sc >= 2 ? ` · 🔥 Serie ×${sc}` : ""}</div>`; }   // 3.183: Prestige, Serie

/* ---------- Einsatz auf dich selbst (2.92, Pauls Wunsch; Quoten nach Wahrscheinlichkeit ab 2.94) ----------
   Bis Ende Tag 2 eines Turniers Gold auf ein eigenes Ziel setzen (höchstens 50 % des Golds, je Art ein Einsatz pro Turnier).
   2.94 (Pauls Wunsch „nach der Wahrscheinlichkeit, dass ich es erreiche, und strenger“): Die Quote folgt aus der Chance p bei deinem jetzigen Stand:
     Quote = 1 + c × ln(1/p), auf 0,1 gerundet; unter ×1,1 („zu sicher“) gibt es keinen Einsatz.
   - Form-Ziel: Ø Tageswertung der Turniertage (Frei-Tage zählen nicht, je Tag höchstens 100 %). Dein Stand B = der höhere Wert aus Schnitt
     der letzten bis zu 28 Tage und aktueller Form. Der Turnier-Schnitt streut um B mit ±8 Punkten → p. c = 0,09.
   - Platz-Ziel: Aus der Turnier-Simulation (300 Turniere je Stärke, Felder T1–T4) ist bekannt, ab welchem Rang im Feld ein Ziel 50 : 50 ist
     (R50). Daraus der nötige Turnier-Kampfwert; p = Chance, dass dein Turnier-Kampfwert bei Stand B (Streuung durch Form ±8 Punkte und
     Glück ±3,5 Kampfwert) darüber liegt. c = 0,2.
   Kalibriert auf Pauls Beispiel vom 15.12.2026 (Schnitt 57 %, etwa Nr. 55 im Feld): Form ≥ 60 % ×1,1 … ≥ 95 % ×2,2; Silber-K.-o. ×1,2,
   Silber-Viertelfinale ×1,5 … Gold-K.-o. ×2,5. Abrechnung mit dem Endplatz. Gewinn = Einsatz × Quote, sonst ist der Einsatz weg. */
const BET_PLACE = [[64, "Silber-K.-o.", 59], [40, "Silber-Viertelfinale", 38.4], [36, "Silber-Halbfinale", 34.3], [34, "Silber-Finale", 31.9], [33, "Silber-Sieg", 30.7],
  [32, "Gold-K.-o.", 28.7], [16, "Achtelfinale", 14.4], [8, "Viertelfinale", 6.9], [4, "Halbfinale", 4.4], [2, "Finale", 2.5], [1, "Turniersieg", 1.4]];
const BET = { sdForm: 0.08, sdLuck: 3.5, cForm: 0.09, cPlace: 0.2, min: 1.1, max: 10 };
/* 2.95 (Pauls Wunsch): Ein Form-Ziel ab 90 % lohnt sich immer – Mindestquote, auch wenn dein Stand schon so hoch ist. Platz-Ziele bekommen keine Mindestquote. */
const BET_FORM_FLOOR = { 90: 1.2, 95: 1.3 };
const BET_FRAC = [10, 25, 50];
const fmtQ = q => String(q).replace(".", ",");
const betLock = T => dayAdd(T.start, 2);
const betOpen = (T, now = Date.now()) => !!T && !T.paid && now < betLock(T);
const betsOf = T => ((S && S.bets) || []).filter(b => T && b.tour === T.id);
const betGoalTxt = b => b.kind === "form" ? `Ø Tageswertung ≥ ${b.goal} %` : `${(BET_PLACE.find(x => x[0] === b.goal) || [0, "Platz " + b.goal])[1]}`;
const betIsOff = d => typeof devOff === "function" && devOff(d);
function betDayS(T, upto) {
  const last = Math.min(upto, dayAdd(T.start, TOUR.days - 1)); if (last < T.start) return [];
  const v = tourWDays(last), out = []; for (let d = T.start; d <= last; d = dayAdd(d, 1)) if (v[d] && !betIsOff(d)) out.push(Math.min(1, v[d].sc.s));
  return out;
}
const betAvg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
function betAvg28(now = Date.now()) { const y = dayAdd(dayStart(now), -1), v = tourWDays(y), a = []; for (let d = dayAdd(y, -27); d <= y; d = dayAdd(d, 1)) if (v[d] && !betIsOff(d)) a.push(Math.min(1, v[d].sc.s)); return betAvg(a); }
/* Stand für die Quoten: der höhere Wert aus Schnitt (bis 28 Tage) und Form */
function betModel(T, now = Date.now()) {
  const avg = betAvg28(now), W = tourWAt(now).W, B = Math.max(avg ?? W, W), KW = duelF(tourMyVec()), Tp = tourTp(KW, B, 0);
  const sigF = Math.max(0.5, tourTp(KW, Math.min(1, B + BET.sdForm), 0) - Tp), sig = Math.sqrt(sigF * sigF + BET.sdLuck * BET.sdLuck), add = tourCls(T).T;
  const lv = Object.keys(T.lv).filter(id => id !== "me").map(id => T.lv[id] + add).sort((a, b) => b - a);
  return { avg, W, B, KW, Tp, sig, lv, R: 1 + lv.filter(x => x > Tp).length };
}
/* Turnier-Kampfwert, ab dem man etwa Rang R im Feld ist (R gebrochen, zwischen den Rivalen interpoliert) */
function betTpAt(lv, R) { const mid = k => k <= 1 ? lv[0] + 0.5 : (lv[Math.min(lv.length - 1, k - 2)] + lv[Math.min(lv.length - 1, k - 1)]) / 2, k = Math.floor(R); return mid(k) + (mid(k + 1) - mid(k)) * (R - k); }
const betQ = (p, c) => clamp(Math.round((1 + c * Math.log(1 / Math.max(p, 1e-300))) * 10) / 10, 1, BET.max);
const betPForm = (goal, M) => tourPhi(-((goal / 100 - M.B) / BET.sdForm));
const betPPlace = (goal, M) => { const g = BET_PLACE.find(x => x[0] === goal); return g ? tourPhi(-((betTpAt(M.lv, g[2]) - M.Tp) / M.sig)) : 0; };
const betPOf = (kind, goal, M) => kind === "form" ? betPForm(goal, M) : betPPlace(goal, M);
const betQOf = (kind, goal, M) => { const q = betQ(betPOf(kind, goal, M), kind === "form" ? BET.cForm : BET.cPlace); return kind === "form" && BET_FORM_FLOOR[goal] ? Math.max(q, BET_FORM_FLOOR[goal]) : q; };
const betFormGoals = B => { const out = []; for (let x = (Math.floor(B * 20 + 1e-9) + 1) * 5; x <= 95; x += 5) out.push(x); for (const g of [90, 95]) if (!out.includes(g)) out.push(g); return out.sort((a, b) => a - b); };
const betPctTxt = p => p >= 0.995 ? "> 99 %" : p >= 0.01 ? `${fmt(p * 100)} %` : p >= 0.001 ? "< 1 %" : "≈ 0 %";
function placeBet(kind, goal, frac) {
  const T = S.tour, now = Date.now(); if (!betOpen(T, now) || betsOf(T).some(b => b.kind === kind) || !BET_FRAC.includes(frac)) return null;
  const stake = Math.floor(goldBalance() * frac / 100 / 100) * 100; if (stake < 100) return null;
  const M = betModel(T, now), p = betPOf(kind, goal, M), q = betQOf(kind, goal, M); if (q < BET.min) return null;
  const b = { id: uid(), tour: T.id, kind, goal, stake, q, p: Math.round(p * 10000) / 10000, base: kind === "form" ? r3(M.B) : M.R, t: now };
  S.bets = (S.bets || []).concat([b]).slice(-60);
  const e = { id: uid(), t: now, k: "bet", bet: b.id, name: `Einsatz: ${betGoalTxt(b)} · Quote ×${fmtQ(q)}`, g: -stake, his: true };
  const mk = monthKey(now); (LOGS[mk] = LOGS[mk] || []).push(e); touch(); saveState(); saveLog(mk); return e;
}
/* 2.98 (Pauls Wunsch): Einsätze sind endgültig – kein Zurücknehmen mehr (auch nicht im Verlauf). Nur ein Eintrag ohne zugehörigen Einsatz bleibt löschbar. */
function betUndoOk(e) { const b = ((S && S.bets) || []).find(x => x.id === e.bet); return !b; }
function undoBet(e) { if (e.k === "bet" && S.bets) S.bets = S.bets.filter(b => b.id !== e.bet); }
function betSettle(T, p) {
  const out = [];
  for (const b of betsOf(T)) { if (b.done) continue;
    const val = b.kind === "form" ? (betAvg(betDayS(T, dayAdd(T.start, TOUR.days - 1))) ?? 0) : p[0], ok = b.kind === "form" ? val * 100 >= b.goal - 1e-9 : p[0] <= b.goal;
    b.done = true; b.win = ok; b.val = b.kind === "form" ? r3(val) : val;
    if (ok && goldCfg().on) { const e = { id: uid(), t: tourAt(T, TOUR.days, 1) + 1000, k: "tour", his: true, name: `Einsatz gewonnen: ${betGoalTxt(b)} (×${fmtQ(b.q)})`, g: Math.round(b.stake * b.q), bet: b.id }; const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk); b.paid = e.g; }
    out.push(b); }
  return out;
}
const betValTxt = b => b.kind === "form" ? `${fmt(b.val * 100)} %` : tourPlaceTxt([b.val, b.val]);
function betStatusHtml(T, c, b, now) {
  let st;
  if (b.done) st = b.win ? `<b style="color:var(--ok)">✓ gewonnen ${goldTxt(b.paid || Math.round(b.stake * b.q), true)}</b> · ${betValTxt(b)}` : `<b style="color:#FF9A7A">✗ verloren</b> · ${betValTxt(b)}`;
  else if (b.kind === "form") { const a = betDayS(T, dayAdd(dayStart(now), -1)), v = betAvg(a); st = v == null ? "zählt ab dem ersten vollen Turniertag" : `bisher <b class="num" style="color:${v * 100 >= b.goal ? "var(--ok)" : "var(--ink)"}">${fmt(v * 100)} %</b> (${a.length} ${a.length === 1 ? "Tag" : "Tage"})`; }
  else st = c.place ? (c.place[0] <= b.goal ? `<b style="color:var(--ok)">✓ geschafft</b> · Auszahlung am Turnierende` : `<b style="color:#FF9A7A">✗ verfehlt</b> · ${tourPlaceTxt(c.place)}`) : "läuft";
  return `<div style="display:flex;gap:10px;align-items:center"><div class="small" style="flex:1;min-width:0"><b>${b.kind === "form" ? "Form-Ziel" : "Platz-Ziel"}: ${esc(betGoalTxt(b))}</b><br><span class="muted">Einsatz ${goldTxt(b.stake)} × ${fmtQ(b.q)} = ${goldTxt(Math.round(b.stake * b.q))}${b.p != null ? ` · Chance beim Setzen ${betPctTxt(b.p)}` : ""} · </span>${st}</div></div>`;
}
function tourBetHtml(T, c, now = Date.now()) {
  const bs = betsOf(T), open = betOpen(T, now); if (!bs.length && !open) return "";
  let h = bs.map(b => betStatusHtml(T, c, b, now)).join("");
  const has = k => bs.some(b => b.kind === k), bal = goldBalance();
  if (open && bs.length < 2) {
    const M = betModel(T, now), sel = UI.bet && UI.bet.tour === T.id ? UI.bet : null;
    const chip = (kind, goal, label) => { const p = betPOf(kind, goal, M), q = betQOf(kind, goal, M), off = has(kind) || q < BET.min, on = !off && sel && sel.kind === kind && sel.goal === goal;
      return `<button class="gearbuy" style="--gc:${on ? "var(--gold)" : "var(--line)"};${on ? "background:rgba(227,174,74,.16);" : ""}" data-act="betgoal" data-id="${kind}:${goal}" ${off ? "disabled" : ""}><b>${esc(label)}</b><span class="small muted num">${q < BET.min ? "zu sicher" : `×${fmtQ(q)}`} · ${betPctTxt(p)}</span></button>`; };
    h += `<div class="erk small muted">Setz Gold auf dein eigenes Ziel – erreichst du es, gibt es Einsatz × Quote zurück, sonst ist der Einsatz weg. Gesetzt ist gesetzt: Ein Einsatz lässt sich nicht zurücknehmen. Die Quote richtet sich nach deiner Chance bei deinem jetzigen Stand (Prozent unter der Quote). Möglich bis ${tourTimeTxt(dayAdd(T.start, 1)).split(" ").slice(0, 2).join(" ")}, 24 Uhr.</div>`;
    if (!has("form")) { const gs = betFormGoals(M.B);
      h += `<div class="small"><b>Form-Ziel</b> <span class="muted"><span class="erk">· Ø Tageswertung im Turnier, Frei-Tage zählen nicht · ab 90 % immer mindestens ×1,2 (95 %: ×1,3) </span>· dein Stand ${fmt(M.B * 100)} %<span class="erk"> (Schnitt ${M.avg != null ? fmt(M.avg * 100) + " %" : "–"}, Form ${fmt(M.W * 100)} %, der höhere zählt)</span></span></div>${gs.length ? `<div class="gearrow">${gs.map(g => chip("form", g, `≥ ${g} %`)).join("")}</div>` : `<div class="small muted">Kein Form-Ziel möglich.</div>`}`; }
    if (!has("place")) h += `<div class="small"><b>Platz-Ziel</b> <span class="muted">· mit deinem Stand wärst du etwa Nr. ${M.R} im Feld (Turnier-Kampfwert ${fmt1(M.Tp)})</span></div><div class="gearrow">${BET_PLACE.map(([g, nm]) => chip("place", g, nm)).join("")}</div>`;
    if (sel && !has(sel.kind)) { const q = betQOf(sel.kind, sel.goal, M), p = betPOf(sel.kind, sel.goal, M);
      if (q >= BET.min) h += `<div class="small"><b>Einsatz</b> <span class="muted">· ${esc(betGoalTxt({ kind: sel.kind, goal: sel.goal }))} · Quote ×${fmtQ(q)} · Chance ${betPctTxt(p)}</span></div><div class="gearrow">${BET_FRAC.map(f => { const st = Math.floor(bal * f / 100 / 100) * 100;
        return `<button class="gearbuy" style="--gc:var(--gold)" data-act="betstake" data-id="${sel.kind}:${sel.goal}:${f}" ${st >= 100 ? "" : "disabled"}><b class="num">${goldTxt(st)}</b><span class="small muted num">${f} % · → ${fmt(Math.round(st * q))}</span></button>`; }).join("")}</div>`; }
  }
  return `<section class="sheetcard" style="gap:8px"><div class="eyebrow">💰 Einsatz auf dich selbst</div>${h}</section>`;
}
function tourBetLine(T, now = Date.now()) {
  const bs = betsOf(T).filter(b => !b.done);
  if (bs.length) return bs.map(b => { if (b.kind !== "form") return `💰 ${betGoalTxt(b)} · ×${fmtQ(b.q)}`; const v = betAvg(betDayS(T, dayAdd(dayStart(now), -1))); return `💰 Form-Ziel ${b.goal} %${v != null ? ` · bisher ${fmt(v * 100)} %` : ""}`; }).join(" · ");
  return betOpen(T, now) ? `💰 Einsatz auf dich selbst möglich bis ${tourTimeTxt(dayAdd(T.start, 1)).split(" ").slice(0, 2).join(" ")}, 24 Uhr` : "";
}

/* ---------- Ruhmeshalle (2.92, Pauls Wunsch) ----------
   Pokale für Turniersieg 🏆, Finale 🥈, Halbfinale 🥉 und Silber-Sieg 🏅 – mit Datum, Klasse/Stern und Endgegner (S.hallLog, bleibt für immer).
   Vitrinen sind reine Zierde (kein Vorteil im Kampf). */
const HALL_LV = [["Holzregal", 0, "#B08A5E"], ["Glasvitrine", 10000, "#7FD6FF"], ["Goldene Vitrine", 40000, "#E3AE4A"], ["Marmorsaal", 120000, "#ECE6D8"], ["Kristallhalle", 300000, "#C9A2FF"]];
const hallKind = p => p === 1 ? ["🏆", "Turniersieg"] : p === 2 ? ["🥈", "Finale"] : p <= 4 ? ["🥉", "Halbfinale"] : p === 33 ? ["🏅", "Silber-Sieg"] : null;
const hallLv = () => clamp((S && S.hallLv) || 0, 0, HALL_LV.length - 1);
function hallAdd(T, p, opp) { if (!hallKind(p) || (S.hallLog || []).some(x => x.id === T.id)) return; S.hallLog = (S.hallLog || []).concat([Object.assign({ id: T.id, start: T.start, place: p, cls: tourCls(T).name, opp: opp ? tourTid(T, opp) : null }, p === 1 && (S.tourStreak || 0) >= 2 ? { streak: S.tourStreak } : {})]); }   // 3.183: Serie
function buyHall() {
  const lv = hallLv() + 1, d = HALL_LV[lv]; if (!d || goldBalance() < d[1]) return null;
  S.hallLv = lv; const now = Date.now(), e = { id: uid(), t: now, k: "gear", kind: "hall", lv, name: `Ruhmeshalle: ${d[0]}`, g: -d[1], his: true };
  const mk = monthKey(now); (LOGS[mk] = LOGS[mk] || []).push(e); touch(); saveState(); saveLog(mk); return e;
}
function tourHallHtml() {
  const L = hallLv(), [nm, , col] = HALL_LV[L], items = (S.hallLog || []).slice().sort((a, b) => a.place - b.place || b.start - a.start), nx = HALL_LV[L + 1], bal = goldBalance();
  const cards = items.map(x => { const k = hallKind(x.place); return `<div style="display:grid;gap:2px;justify-items:center;text-align:center;padding:8px 4px;border-radius:10px;border:1px solid ${col};background:rgba(255,255,255,.03);${L >= 2 ? `box-shadow:0 0 ${4 + L * 3}px ${col}55;` : ""}min-width:0"><span style="font-size:${x.place === 1 ? 30 : 24}px">${k[0]}</span><b class="small">${k[1]}</b><span class="small muted num" style="font-size:11px">${esc(new Date(x.start).toLocaleDateString("de-DE", { month: "short", year: "numeric" }))} · ${esc(x.cls || "")}</span>${x.opp ? `<span class="small muted" style="font-size:11px;overflow-wrap:anywhere">gegen ${esc(tourName(x.opp))}</span>` : ""}${x.streak ? `<span class="small" style="font-size:11px;color:#FF8A3D">🔥 Serie ×${x.streak}</span>` : ""}</div>`; }).join("");
  return `<details class="duelhow"><summary class="small"><b>🏆 Ruhmeshalle</b> <span class="muted">· ${esc(nm)} · ${items.length} ${items.length === 1 ? "Trophäe" : "Trophäen"}</span></summary>${arenaHallHead()}
    ${items.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px;margin:8px 0;padding:8px;border-radius:12px;border:2px solid ${col}">${cards}</div>` : `<div class="small muted" style="margin:8px 0">Noch leer. Trophäen gibt es für Turniersieg 🏆, Finale 🥈, Halbfinale 🥉 und Silber-Sieg 🏅.</div>`}
    ${nx ? `<div style="display:flex;align-items:center;gap:10px"><div class="small muted" style="flex:1;min-width:0">Ausbauen zu <b style="color:${nx[2]}">${esc(nx[0])}</b> · ${goldTxt(nx[1])} · reine Zierde, kein Vorteil im Kampf</div><button class="btn${bal >= nx[1] ? " gold" : ""}" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="hallbuy" ${bal >= nx[1] ? "" : "disabled"}>Ausbauen</button></div>` : `<div class="small muted">Höchste Ausbaustufe.</div>`}</details>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id || "";
  if (a === "betgoal") { const [kind, g] = id.split(":"); UI.bet = { tour: S.tour && S.tour.id, kind, goal: +g }; render(); }
  else if (a === "betstake") { const [kind, g, f] = id.split(":"); if (!armed(b, "Endgültig setzen?")) return; const e = placeBet(kind, +g, +f); if (!e) { toast("Einsatz nicht möglich (Frist vorbei, schon gesetzt oder zu wenig Gold)."); return; } UI.bet = null; render(); toast(`💰 ${esc(e.name)} · ${goldTxt(e.g)} · endgültig`); }
  else if (a === "hallbuy") { if (!armed(b, "Ausbauen?")) return; const e = buyHall(); if (!e) { toast("Nicht genug Gold."); return; } render(); toast(`🏆 ${esc(e.name)} · ${goldTxt(e.g)}`, e.id); }
});

/* Rage-Hinweis (3.10): Erledigen-Karte und Turnierseite */
function tourRageLine(now = Date.now()) {
  const x = rageAt(now); if (!x) return "";
  const why = x.kind === "luck" ? `glücklicher Sieg gegen ${esc(tourName(x.opp))} mit nur ${Math.round(x.p * 100)} % Chance` : `Niederlage gegen ${esc(tourName(x.opp))} trotz ${Math.round(x.p * 100)} %`;
  return `<div class="small" style="color:${x.col}"><b>${x.ic} ${x.lbl}</b> bis ${tourTimeTxt(x.until)} · ${why} – was du jetzt erledigst, zählt ${rageFmt(x)}: Zuwachs der Tageswertung (Form) und Gold.</div>`;
}

/* ---------- Hall of Fame (3.21, Pauls Wunsch: Turnierergebnisse für alle, auch Rivalen; Leistungen am Profil) ----------
   Bei der Abrechnung jedes Turniers: Endplatz aller 100 Teilnehmer (S.hof, bleibt für immer). Daraus Ehrentafel je Turnier,
   ewige Tabelle (Titel, Finale, Halbfinale, Viertelfinale, Gold-K.-o., Silber-Sieg, Bestplatz) und die Erfolge am Profil (Rivale und du). */
function hofAdd(T, c) {
  if (!c || !c.placeOf || (S.hof || []).some(x => x.id === T.id)) return;
  const pl = {}; for (const id of Object.keys(T.lv).concat(["me"])) { const p = c.placeOf(id); if (p) pl[tourTid(T, id)] = p[0]; }
  S.hof = (S.hof || []).concat([{ id: T.id, start: T.start, cls: tourCls(T).name, pl }]);
}
function hofStats(id) {
  const L = (S && S.hof) || [], x = { n: 0, t: 0, f: 0, s: 0, q: 0, g: 0, sw: 0, best: null, sum: 0, last: null };
  for (const h of L) { const p = h.pl && h.pl[id]; if (p == null) continue; x.n++; x.sum += p; if (p === 1) x.t++; else if (p === 2) x.f++; else if (p <= 4) x.s++; else if (p <= 8) x.q++;
    if (p <= 32) x.g++; if (p === 33) x.sw++; if (x.best == null || p < x.best) x.best = p; if (!x.last || h.start > x.last.start) x.last = { start: h.start, p }; }
  x.avg = x.n ? x.sum / x.n : null; return x;
}
const hofName = id => id === "me" ? "Du" : tourName(id);
const hofMon = t => new Date(t).toLocaleDateString("de-DE", { month: "short", year: "numeric" });
function hofLineTxt(x) {
  if (!x || !x.n) return "";
  const a = []; if (x.t) a.push(`🏆 ${x.t}`); if (x.f) a.push(`🥈 ${x.f}`); if (x.s) a.push(`🥉 ${x.s}`); if (x.q) a.push(`Viertelfinale ${x.q}`);
  a.push(`Gold-K.-o. ${x.g}/${x.n}`); if (x.sw) a.push(`🏅 Silber-Sieg ${x.sw}`);
  return `${a.join(" · ")} · Bestplatz ${x.best} · Ø Platz ${fmt(x.avg)} · zuletzt Platz ${x.last.p} (${hofMon(x.last.start)})`;
}
/* 3.63 (Pauls Wunsch): Übersicht aller Gruppen – Tabelle mit Bilanz und die Ergebnisse der letzten gespielten Runde, Gruppen per Knopf umschalten */
function tourGroupRes(T, gi, r) {   // Ergebnisse einer Gruppenrunde: [a, b, Sieger] oder null, wenn noch nicht gespielt
  const grp = T.groups[gi], day = Math.floor(r / 2) + 1, slot = r % 2, t = tourAt(T, day, slot); if (t > Date.now()) return null;
  return tourPairs(grp, r).map(([a, b]) => { const k = `g${r}:${a}:${b}`;
    if (a === "me" || b === "me") { const x = T.res[k]; if (!x) return [a, b, null]; return [a, b, x.win ? "me" : (a === "me" ? b : a)]; }
    const p = tourPhi((tourNpcT(T, a, day, slot, k) - tourNpcT(T, b, day, slot, k)) / TOUR.npcSd); return [a, b, tourHash(T.seed, "u", k) < p ? a : b]; });
}
function openTourGroups(gi) {
  const T = S.tour; if (!T) return; const c = tourCalc(T), now = Date.now(), g = c.groups[gi]; if (!g) return;
  const rounds = 2 * (T.groups[gi].length - 1); let last = -1; for (let r = 0; r < rounds; r++) if (tourAt(T, Math.floor(r / 2) + 1, r % 2) <= now) last = r;
  const tabs = T.groups.map((_, i) => `<button type="button" data-act="tourgroups" data-id="${i}" aria-pressed="${i === gi}" aria-label="Gruppe ${TOUR_GN[i]}${i === c.grpOf.me ? " (deine)" : ""}">${TOUR_GN[i]}${i === c.grpOf.me ? "•" : ""}</button>`).join("");
  const line = i => i === TOUR.direct - 1 ? ";border-bottom:2px solid #E3AE4A" : i === TOUR.direct ? ";border-bottom:2px dashed #E3AE4A" : i === TOUR.silver - 1 ? ";border-bottom:2px solid #AEB8C4" : i === TOUR.silver ? ";border-bottom:2px dashed #AEB8C4" : "";
  /* 3.65: bei dir wie in der Gruppe der Turnier-Kampfwert jetzt (Level bei der Auslosung + Bonus) */
  const w = tourWAt(now), bo = typeof tourBoosts === "function" ? tourBoosts(now, false, "") : { gap: 0, dT: 0 }, Wb = typeof tourWb === "function" ? tourWb(w.W, bo.gap) : w.W;
  const Tp = tourTp(duelF(tourMyVec()), Wb, bo.dT), Dl = tourMyDl(Tp, now), bon = Dl - (T.lv.me || 0);
  const meLv = `<span class="small num" style="color:var(--ok);white-space:nowrap">⚔ ${fmt1(Dl)}</span> <span class="small muted num" style="white-space:nowrap">(${fmt1(T.lv.me || 0)} ${bon < 0 ? "−" : "+"} ${fmt1(Math.abs(bon))})</span>`;
  const rows = g.map((x, i) => `<div class="rrow${x.id === "me" ? " me" : ""}" style="display:grid;grid-template-columns:28px minmax(0,1fr) auto${line(i)}"><span class="num muted">${i + 1}</span><span style="min-width:0;overflow-wrap:anywhere">${esc(tourName(x.id))} ${x.id === "me" ? meLv : `<span class="small muted num">${fmt1(T.lv[x.id] || 0)}</span>`}</span><span class="num small" style="white-space:nowrap">${x.w}–${x.l}</span></div>`).join("");
  let res = "";
  for (const r of [last, last - 1]) { if (r < 0) continue; const R = tourGroupRes(T, gi, r); if (!R) continue; const day = Math.floor(r / 2) + 1, slot = r % 2;
    res += `<div class="small muted" style="margin:10px 0 4px">Runde ${r + 1} · ${tourTimeTxt(tourAt(T, day, slot))} Uhr</div><div class="rlist">${R.map(([a, b, w]) => `<div class="rrow${a === "me" || b === "me" ? " me" : ""}" style="display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:6px"><span style="min-width:0;overflow-wrap:anywhere;${w === a ? "font-weight:700" : "opacity:.6"}">${esc(tourName(a))}</span><span class="small muted">${w ? "–" : "offen"}</span><span style="min-width:0;overflow-wrap:anywhere;text-align:right;${w === b ? "font-weight:700" : "opacity:.6"}">${esc(tourName(b))}</span></div>`).join("")}</div>`; }
  openSheet(`${sheetHead(`Gruppe ${TOUR_GN[gi]}`, "Turnier · alle Gruppen")}<div class="seg" role="group" aria-label="Gruppe">${tabs}</div>
    <div class="rlist" style="margin-top:10px">${rows}</div><div class="erk small muted" style="margin-top:6px">Level ohne Tagesform · Bilanz Siege–Niederlagen · 1–6 Gold, 7 Entscheidung Gold, 8–12 Silber, 13 Entscheidung Silber</div>
    ${res ? `<b class="small" style="display:block;margin-top:14px">Letzte Ergebnisse</b>${res}<div class="small muted" style="margin-top:6px">Fett = Sieger.</div>` : `<div class="small muted" style="margin-top:12px">Noch keine Runde gespielt.</div>`}
    <button class="btn" style="margin-top:12px" data-act="close">Schließen</button>`, { kind: "tourgroups", id: gi });
}
/* Rivale im laufenden Turnier: Gruppe, Platz, Bilanz */
function hofLiveTxt(id) {
  const T = S && S.tour; if (!T || !T.lv || T.lv[id] == null) return "";
  try { const c = tourCalc(T); if (c.done) return ""; const pl = c.placeOf && c.placeOf(id);
    for (let gi = 0; gi < c.groups.length; gi++) { const i = c.groups[gi].findIndex(x => x.id === id); if (i >= 0) { const g = c.groups[gi][i]; return `Laufendes Turnier: Gruppe ${TOUR_GN[gi]} · Platz ${i + 1} (${g.w}–${g.l})${pl ? ` · ${tourPlaceTxt(pl)}` : ""}`; } } } catch (e) { }
  return "";
}
function hofCardHtml(id, inTour) {
  const alt = S.tour && S.tour.alt && S.tour.alt[id], x = hofStats(alt && inTour ? id + "_alt" : id), live = alt && !inTour ? "" : hofLiveTxt(id); if (!x.n && !live) return "";
  return `<div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">🏛 Turnier-Erfolge</b>${x.n ? `<span class="small">${x.n} ${x.n === 1 ? "Turnier" : "Turniere"} · ${hofLineTxt(x)}</span>` : `<span class="small muted">Noch kein Turnier beendet.</span>`}${live ? `<span class="small muted">${esc(live)}</span>` : ""}</div>`;
}
function tourHofHtml() {
  const L = ((S && S.hof) || []).slice().sort((a, b) => b.start - a.start), T = S.tour;
  let body;
  if (!L.length) body = `<div class="small muted" style="margin:8px 0">Noch leer. Nach jedem Turnier stehen hier Sieger, Finalist, Halbfinalisten und der Silber-Sieger – und die ewige Tabelle aller Teilnehmer${T ? ` (das laufende Turnier endet am ${fmtDate(tourAt(T, TOUR.days, 1))})` : ""}.</div>`;
  else {
    const who = (h, p) => Object.keys(h.pl).filter(id => h.pl[id] === p).map(id => `<b${id === "me" ? ' style="color:var(--gold)"' : ""}>${esc(hofName(id))}</b>`).join(", ") || "–";
    const tafel = L.slice(0, 12).map(h => `<div class="small" style="padding:6px 0;border-top:1px solid var(--line)"><b>${esc(hofMon(h.start))}</b> <span class="muted">· ${esc(h.cls || "Normal")}</span><br>🏆 ${who(h, 1)} · 🥈 ${who(h, 2)} · 🥉 ${who(h, 3)} · 4. ${who(h, 4)}<br><span class="muted">🏅 Silber: ${who(h, 33)} · du: Platz ${h.pl.me ?? "–"}</span></div>`).join("");
    const all = {}; for (const h of L) for (const id in h.pl) all[id] = 1;
    const rows = Object.keys(all).map(id => [id, hofStats(id)]).sort((a, b) => b[1].t - a[1].t || b[1].f - a[1].f || b[1].s - a[1].s || b[1].q - a[1].q || a[1].avg - b[1].avg);
    const me = rows.findIndex(r => r[0] === "me"), show = rows.slice(0, 10); if (me >= 10) show.push(rows[me]);
    const tab = show.map(([id, x]) => `<div class="small" style="display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:6px;padding:3px 0${id === "me" ? ";color:var(--gold)" : ""}"><span class="num muted">${rows.findIndex(r => r[0] === id) + 1}.</span><span style="overflow-wrap:anywhere">${esc(hofName(id))}</span><span class="num">${x.t ? `🏆${x.t} ` : ""}${x.f ? `🥈${x.f} ` : ""}${x.s ? `🥉${x.s} ` : ""}Ø ${fmt(x.avg)}</span></div>`).join("");
    body = `<div class="erk small muted" style="margin-top:8px">Ewige Tabelle · nach Titeln, Finals, Halbfinals, dann Ø Platz</div>${tab}<div class="small muted" style="margin-top:10px">Ehrentafel</div>${tafel}`;
  }
  return `<details class="duelhow"><summary class="small"><b>🏛 Hall of Fame</b> <span class="muted">· ${L.length} ${L.length === 1 ? "Turnier" : "Turniere"}</span></summary>${body}</details>`;
}

