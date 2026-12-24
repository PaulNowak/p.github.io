/* ========== Ordnung: Haus & Garten (ab 1.76, Pauls Wunsch 05.12.2026) ==========
   Das Haus zählt im Lebensstandard (Status) nur so viel, wie es gepflegt ist.
   - Jede Ordnungs-Aufgabe hat einen Rhythmus (alle d Tage), eine Wichtigkeit w (1–3) und optional eine Saison (Monate).
   - Zustand einer Aufgabe: direkt nach dem Erledigen 100 %, bis zur Fälligkeit langsam auf 85 % (bis 3.134: 80 %),
     danach in einem weiteren Rhythmus (mindestens 3 Tage) auf 0 %.
   - Hauszustand Z = gewichteter Durchschnitt aller Aufgaben in Saison. Außerhalb der Saison zählt eine Aufgabe nicht.
   - Faktor auf den Hauswert im Lebensstandard: F = 25 % + 75 % × min(1, Z ÷ 90 %). Ab 90 % zählt das Haus voll.
   - XP kommen wie überall aus dem Level-Einfluss (Status). Gold: 1 + 10 × Wichtigkeit × gewonnener Zustand.
   - „Von anderen erledigt“: Zustand wird wieder voll, aber ohne XP, Gold und Serie (Eintrag historisch, e.by).
   - Schönes Haus (früher Vorzeigehaus): Hauszustand ≥ 95 % nach einem eigenen Eintrag → seltene Truhe, einmal pro Woche.
   - 15-Minuten-Blitz: die 3 Aufgaben mit dem größten Gewinn; alle 3 in 15 (+5) Minuten → gewöhnliche Truhe.
     Ab 2.08 (Pauls Rückmeldung „Saugen und Wischen der ganzen Etage schafft man nicht noch dazu“): nur noch 1–2 kleine Aufgaben,
     deren geschätzte Dauer (ordMin, im Bearbeiten-Blatt änderbar) zusammen in die Blitz-Zeit passt. */
const ORD = { full: 0.9, floor: 0, malus: 20, show: 0.95, gold: 10, blitzMin: 15, grace: 5, c0: 0.45 };
/* Skala (ab 1.77): was die Prozente bedeuten. [ab, Name, Beschreibung] */
const ORD_BANDS = [[0.9, "Schön", "alles im Rhythmus erledigt"], [0.7, "Ordentlich", "einzelnes ist fällig"], [0.4, "Unordentlich", "vieles ist überfällig"], [0, "Verwahrlost", "lange nichts gemacht"]];
const ordBand = c => c == null ? null : ORD_BANDS.find(b => Math.round(c * 100) >= Math.round(b[0] * 100)) || ORD_BANDS[ORD_BANDS.length - 1];   // 3.119: nach dem angezeigten (gerundeten) Prozentwert – 69,6 % zeigt „70 %“ und gilt als Ordentlich
const ORD_FLOORS = [["eg", "EG"], ["og", "OG"], ["dg", "DG"], ["haus", "Ganzes Haus"], ["garten", "Garten"]];
const ORD_ZONES = [
  ["ozGBad", "eg", "Gästebad"], ["ozKuech", "eg", "Küche"], ["ozWohn", "eg", "Wohnzimmer"], ["ozEss", "eg", "Essbereich"], ["ozHWR", "eg", "Hauswirtschaftsraum"], ["ozFlur", "eg", "Flur"],
  ["ozBad", "og", "Bad"], ["ozKind", "og", "Kinderzimmer"], ["ozSchl", "og", "Schlafzimmer"], ["ozFit", "og", "Fitnessraum"],
  ["ozBodEG", "eg", "Allgemeines"], ["ozBodOG", "og", "Allgemeines"], ["ozBodDG", "dg", "Allgemeines"],   // 1.87: Saugen & Wischen je Etage (Hund, Roboter → „Andere“); 2.56 „Böden …“ → „Allgemeines“ + Ordnung machen
  ["ozBuero", "dg", "Büro"], ["ozLager", "dg", "Lager"], ["ozKind2", "dg", "Kinderzimmer 2"],
  ["ozTrep", "haus", "Treppen"], ["ozMuell", "haus", "Müll"], ["ozAll", "haus", "Fenster & Technik"],
  ["ozRasen", "garten", "Rasen"], ["ozUnkr", "garten", "Beete & Unkraut"], ["ozGOrd", "garten", "Allgemeine Ordnung"]
];
const ORD_MONTHS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
/* [ID, Bereich, Name, alle … Tage, Wichtigkeit 1–3, Saison [von, bis] (Monate 1–12)] */
const ORD_TASKS = [
  ["orGBad1", "ozGBad", "WC und Waschbecken putzen", 7, 2], ["orGBad2", "ozGBad", "Spiegel und Armaturen", 14, 1], ["orGBad3", "ozGBad", "Handtücher wechseln", 7, 1],
  ["orKue1", "ozKuech", "Küche klar Schiff (Flächen frei, Spüle leer)", 1, 3], ["orKue2", "ozKuech", "Herd und Fronten abwischen", 7, 2], ["orKue3", "ozKuech", "Kühlschrank auswischen", 30, 1], ["orKue4", "ozKuech", "Backofen und Mikrowelle reinigen", 30, 1],
  ["orWoh1", "ozWohn", "Aufräumen, Flächen frei", 3, 2], ["orWoh2", "ozWohn", "Staub wischen", 14, 1], ["orWoh3", "ozWohn", "Sofa und Kissen absaugen", 30, 1],
  ["orEss1", "ozEss", "Tisch frei und abwischen", 2, 2], ["orEss2", "ozEss", "Stühle abwischen", 30, 1],
  ["orHwr1", "ozHWR", "Wäsche waschen und wegräumen", 14, 3, null, 5], ["orHwr2", "ozHWR", "Regale ordnen", 30, 1],
  ["orFlu1", "ozFlur", "Schuhe und Jacken wegräumen", 3, 2], ["orFlu2", "ozFlur", "Staub wischen und Spiegel", 14, 1],
  ["orBad1", "ozBad", "WC, Waschbecken und Dusche putzen", 7, 3], ["orBad2", "ozBad", "Spiegel und Armaturen", 7, 1], ["orBad3", "ozBad", "Handtücher wechseln", 7, 1], ["orBad4", "ozBad", "Fugen und Abflüsse", 30, 1],
  ["orKin1", "ozKind", "Aufräumen", 3, 2], ["orKin2", "ozKind", "Bett beziehen", 14, 1], ["orKin3", "ozKind", "Staub wischen", 14, 1],
  ["orSch1", "ozSchl", "Aufräumen, Wäsche weg", 3, 2], ["orSch2", "ozSchl", "Bett beziehen", 14, 2], ["orSch3", "ozSchl", "Staub wischen", 14, 1],
  ["orFit1", "ozFit", "Gewichte und Geräte zurückräumen", 7, 1], ["orFit2", "ozFit", "Geräte und Matten abwischen", 14, 1],
  ["orBue1", "ozBuero", "Schreibtisch frei", 7, 2], ["orBue2", "ozBuero", "Papierkram ablegen", 14, 1], ["orBue3", "ozBuero", "Staub wischen", 14, 1],
  ["orLag1", "ozLager", "Lager ordnen", 30, 2], ["orLag2", "ozLager", "Ausmisten", 180, 2],
  ["orKi21", "ozKind2", "Aufräumen", 7, 1], ["orKi22", "ozKind2", "Staub wischen", 30, 1],
  ["orTre1", "ozTrep", "Treppen saugen", 7, 2], ["orTre2", "ozTrep", "Treppen wischen", 14, 2], ["orTre3", "ozTrep", "Geländer abwischen", 30, 1],
  ["orMue1", "ozMuell", "Mülleimer leeren", 2, 2], ["orMue2", "ozMuell", "Tonnen rausstellen", 14, 2], ["orMue3", "ozMuell", "Mülleimer auswaschen", 30, 1],
  ["orAll1", "ozAll", "Fenster putzen", 90, 3], ["orAll2", "ozAll", "Saug- und Wischroboter warten", 7, 1],
  ["orBodE1", "ozBodEG", "Saugen EG", 2, 3], ["orBodE2", "ozBodEG", "Wischen EG", 7, 3],
  ["orBodO1", "ozBodOG", "Saugen OG", 2, 3], ["orBodO2", "ozBodOG", "Wischen OG", 7, 3],
  ["orBodD1", "ozBodDG", "Saugen DG", 4, 2], ["orBodD2", "ozBodDG", "Wischen DG", 14, 2],
  ["orRas1", "ozRasen", "Rasen mähen", 10, 3, [3, 10]], ["orRas2", "ozRasen", "Rasenkanten schneiden", 30, 1, [4, 10]],
  ["orUnk1", "ozUnkr", "Unkraut jäten", 14, 3, [3, 10]],
  ["orGOr1", "ozGOrd", "Terrasse und Wege fegen", 14, 2], ["orGOr2", "ozGOrd", "Werkzeug und Gartenmöbel wegräumen", 14, 1, [3, 10]], ["orGOr3", "ozGOrd", "Laub rechen", 14, 2, [10, 11]],
  /* 2.56 (Pauls Wunsch): allgemein Ordnung machen je Etage, je 5 Minuten – EG 4× pro Woche, OG und DG 2× pro Woche (Ziel-Aufgaben). Am Ende, damit die Reihenfolge-Nummern frei sind. */
  ["orBodE3", "ozBodEG", "Ordnung machen EG", 7, 2, null, 4], ["orBodO3", "ozBodOG", "Ordnung machen OG", 7, 2, null, 2], ["orBodD3", "ozBodDG", "Ordnung machen DG", 7, 2, null, 2]
];
const ordZone = zid => ORD_ZONES.find(z => z[0] === zid);
/* Geschätzte Dauer in Minuten (2.08): eigene Angabe (ord.min) > Standard je Aufgabe > Schätzung aus dem Namen */
const ORD_MIN = { orGBad1: 8, orGBad2: 5, orGBad3: 2, orKue1: 10, orKue2: 8, orKue3: 15, orKue4: 20, orWoh1: 10, orWoh2: 10, orWoh3: 10, orEss1: 3, orEss2: 5, orHwr1: 15, orHwr2: 15,
  orFlu1: 3, orFlu2: 8, orBad1: 15, orBad2: 5, orBad3: 2, orBad4: 20, orKin1: 10, orKin2: 10, orKin3: 8, orSch1: 10, orSch2: 10, orSch3: 8, orFit1: 5, orFit2: 8, orBue1: 5, orBue2: 10, orBue3: 8,
  orLag1: 30, orLag2: 60, orKi21: 10, orKi22: 8, orTre1: 10, orTre2: 15, orTre3: 5, orMue1: 3, orMue2: 5, orMue3: 10, orAll1: 60, orAll2: 10, orBodE1: 25, orBodE2: 30, orBodO1: 20, orBodO2: 25,
  orBodD1: 15, orBodD2: 20, orBodE3: 5, orBodO3: 5, orBodD3: 5, orRas1: 40, orRas2: 20, orUnk1: 30, orGOr1: 15, orGOr2: 10, orGOr3: 30 };
function ordMinDefault(t) {
  if (ORD_MIN[t.id]) return ORD_MIN[t.id];
  const n = (t.name || "").toLowerCase();
  return /fenster/.test(n) ? 45 : /mähen|ausmisten|laub/.test(n) ? 40 : /(saugen|wischen).*\b(eg|og|dg|etage|boden|böden|haus)\b/.test(n) ? 25 : /handtüch|müll|wegräumen|abwischen/.test(n) ? 5 : 10;
}
const ordMin = t => +(t.ord && t.ord.min) > 0 ? +t.ord.min : ordMinDefault(t);
const ordTasks = () => S ? Object.values(S.tasks).filter(t => t.ord && ordZone(t.ord.z)) : [];

/* Einmalig (rulesV 35): Bereiche und Aufgaben anlegen. Gelöschte Standard-Aufgaben (S.ord.del) kommen nicht wieder. */
function ensureOrd() {
  S.ord = S.ord || { start: Date.now(), del: [], c0: ORD.c0 };
  S.ord.del = S.ord.del || [];
  if (!S.tags.ordnung) S.tags.ordnung = "Haus & Garten";
  const L = S.nodes.stLebSum; if (L && /bis auf 25 %/.test(L.desc || "")) L.desc = L.desc.replace("bis auf 25 %", "bis auf 0 %");
  if (L && !/Hauszustand/.test(L.desc || "")) L.desc = (L.desc ? L.desc + " " : "") + "Das Haus zählt nach Hauszustand (Haus & Garten): ab 90 % voll, darunter bis auf 0 %.";
  ORD_TASKS.forEach(([id, z, name, d, w, m, n], k) => {
    if (S.tasks[id] || S.ord.del.includes(id)) return;
    S.tasks[id] = { id, order: 900 + k, name, tag: "ordnung", unit: "Mal", step: 1, limit: null, count: 0, prio: false, desc: "", links: [], synced: true, ord: Object.assign({ z, d, w, s: Date.now() }, m ? { m } : {}, n ? { n } : {}) };   // s: angelegt (Startwert ab dann, 1.87)
  });
}

/* ---------- Saison ---------- */
function ordActive(o, now = Date.now()) {
  if (!o || !o.m) return true;
  const mo = new Date(now).getMonth() + 1, [a, b] = o.m;
  return a <= b ? mo >= a && mo <= b : mo >= a || mo <= b;
}
function ordSeasonStart(o, now = Date.now()) {
  if (!o || !o.m) return 0;
  const d = new Date(now), [a, b] = o.m; let y = d.getFullYear();
  if (a > b && d.getMonth() + 1 < a) y--;
  return new Date(y, a - 1, 1).getTime();
}
const ordSeasonText = o => o && o.m ? `${ORD_MONTHS[o.m[0] - 1]}–${ORD_MONTHS[o.m[1] - 1]}` : "ganzjährig";

/* ---------- Zuletzt erledigt (aus dem Verlauf, auch historisch und von anderen) ---------- */
let ordCache = { ver: -1 };
function ordLastMap() {
  if (ordCache.ver === ver && ordCache.S === S) return ordCache.map;
  const map = {};
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && S.tasks[e.task]?.ord && e.t <= Date.now() + 60000 && !(map[e.task] >= e.t)) map[e.task] = e.t;
  ordCache = { ver, S, map };
  return map;
}
/* Letztes Erledigen vor time, ohne den Eintrag skip */
function ordLastBefore(tid, time, skip) {
  let last = null;
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && e.id !== skip && e.t <= time && !(last >= e.t)) last = e.t;
  return last;
}
/* Startpunkt einer Aufgabe ohne Erledigung (ab 1.77): unordentlich angenommen – jede Aufgabe steht beim Start bzw. Saisonbeginn auf c0 (45 %),
   damit sich Aufräumen sofort lohnt. o.s: später angelegte Aufgaben starten ab Anlage (1.87). */
function ordBase(o, now = Date.now()) {
  const I = Math.max(1, +o.d || 7), c0 = S.ord?.c0 ?? 0.9, off = c0 >= ORD_DUE ? (1 - c0) / (1 - ORD_DUE) * I : I + (ORD_DUE - c0) / ORD_DUE * Math.max(I, 3);
  return Math.max(S.ord?.start || now, ordSeasonStart(o, now), o.s || 0) - off * DAY;
}
/* Tage seit dem letzten Erledigen (mit Startwert) und Rhythmus */
function ordDays(t, now = Date.now(), last) {
  const o = t.ord, I = Math.max(1, +o.d || 7);
  if (last === undefined) last = ordLastMap()[t.id] ?? null;
  const base = ordBase(o, now), L = last == null ? base : Math.max(last, base);
  return { d: Math.max(0, (now - L) / DAY), I };
}
/* Rhythmus-Kurve: bis zur Fälligkeit 100 → 85 %, danach in max(Rhythmus, 3 Tage) auf 0.
   3.135 (Pauls Wunsch): 85 statt 80 % bei Fälligkeit – wer alles pünktlich erledigt, liegt im Schnitt bei ≈ 92,5 % und damit sicher in „Schön“
   (vorher genau 90 %, ohne Puffer). Bis zur Fälligkeit verliert das Haus ≈ 1,9 statt 2,5 Prozentpunkte am Tag; danach wie bisher steil auf 0. */
const ORD_DUE = 0.85;
const ordCurve = (d, I) => d <= I ? 1 - (1 - ORD_DUE) * d / I : Math.max(0, ORD_DUE - ORD_DUE * (d - I) / Math.max(I, 3));
/* Ziel-Aufgaben (ab 1.88, Pauls Wunsch, z. B. Wäsche 5× in 14 Tagen).
   Ab 3.02 (Pauls Wunsch, „sauber entsprechend der Logik“): n× in d Tagen = n Einzelaufgaben mit Rhythmus d. Die letzten n Erledigungen
   altern je nach der Rhythmus-Kurve (100 → 85 % bei Fälligkeit → 0), der Zustand ist ihr Schnitt. Fehlende Erledigungen zählen ab dem
   Startpunkt (c0). Eine Menge von 2 in einem Eintrag zählt als 2 Erledigungen. Wer genau im Plan bleibt, liegt wie bei Einzelaufgaben bei ≈ 90 %;
   kein Absturz mehr nach d Tagen. Bis 3.01: erledigt in den letzten d Tagen ÷ n (im Plan 100 %, Menge zählte 1). */
const ordGoal = o => Math.max(1, Math.round(+o.n || 1));
let ordTimesCache = { ver: -1 };
function ordTimes(tid) {
  if (ordTimesCache.ver !== ver || ordTimesCache.S !== S) { const m = {};
    for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && S.tasks[e.task]?.ord && +S.tasks[e.task].ord.n > 1 && +e.a > 0) { const a = m[e.task] = m[e.task] || []; for (let k = Math.max(1, Math.round(+e.a)); k > 0; k--) a.push([e.t, e.id]); }
    for (const k in m) m[k].sort((x, y) => x[0] - y[0]);
    ordTimesCache = { ver, S, m }; }
  return ordTimesCache.m[tid] || [];
}
/* Anzeige „k / n in d Tagen“: Erledigungen im Zeitraum (mit Menge) */
function ordCount(t, now = Date.now(), skip) {
  const o = t.ord, D = Math.max(1, +o.d || 7) * DAY, from = now - D;
  let k = 0; for (const [tt, id] of ordTimes(t.id)) if (tt > from && tt <= now && id !== skip) k++;
  return { k };
}
function ordCondGoal(t, now = Date.now(), skip) {
  const o = t.ord, n = ordGoal(o), I = Math.max(1, +o.d || 7), base = ordBase(o, now), a = ordTimes(t.id);
  let s = 0, used = 0;
  for (let i = a.length - 1; i >= 0 && used < n; i--) { const [tt, id] = a[i]; if (tt > now || id === skip) continue; s += ordCurve(Math.max(0, (now - Math.max(tt, base)) / DAY), I); used++; }
  if (used < n) s += (n - used) * ordCurve(Math.max(0, (now - base) / DAY), I);
  return s / n;
}
/* Zustand einer Aufgabe (0–1) oder null außerhalb der Saison */
function ordCond(t, now = Date.now(), last, skip) {
  if (!t.ord || !ordActive(t.ord, now)) return null;
  if (ordGoal(t.ord) > 1) return ordCondGoal(t, now, skip);
  const { d, I } = ordDays(t, now, last);
  return ordCurve(d, I);
}
/* Zustand mehrerer Aufgaben (gewichtet), null wenn keine in Saison */
function ordZ(list, now = Date.now()) {
  let s = 0, w = 0;
  for (const t of list) { const c = ordCond(t, now); if (c == null) continue; const wt = Math.max(0.1, +t.ord.w || 1); s += wt * c; w += wt; }
  return w ? s / w : null;
}
const ordHouseZ = (now = Date.now()) => ordZ(ordTasks(), now);
/* Geglättet (2.25, Pauls Wunsch „langsamer, aber konstanter steigen statt drei vor, einen zurück“):
   Für Status zählt der Hauszustand im Schnitt der letzten 7 Tage (stündlich gemessen, frühestens ab Start der Ordnung).
   Eine erledigte Aufgabe hebt den Schnitt über die folgenden Tage gleichmäßig, Unordnung senkt ihn ebenso langsam.
   Die XP eines Eintrags bleiben sofort und voll (Ziel-Level mit dem aktuellen Zustand, siehe ordTargetDelta). */
const ORD_AVG_DAYS = 7;
let ordAvgCache = { key: "" };
function ordHouseZAvg(now = Date.now()) {
  if (!S || !S.ord) return null;
  const tasks = ordTasks(), H = 3600e3, times = {};
  let sig = 0, cnt = 0;
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && S.tasks[e.task]?.ord && e.t <= now + 60000) { (times[e.task] = times[e.task] || []).push(e.t); sig = (sig + e.t % 9973 * (cnt + 1)) % 1e9; cnt++; }
  const key = [Math.floor(now / H), cnt, sig, S.ord.start, S.ord.c0, tasks.map(t => t.id + JSON.stringify(t.ord)).join()].join("|");
  if (ordAvgCache.key === key && ordAvgCache.S === S) return ordAvgCache.v;
  for (const k in times) times[k].sort((a, b) => a - b);
  const lastBefore = (tid, t) => { const a = times[tid]; if (!a) return null; let lo = 0, hi = a.length - 1, r = null; while (lo <= hi) { const mi = (lo + hi) >> 1; if (a[mi] <= t) { r = a[mi]; lo = mi + 1; } else hi = mi - 1; } return r; };
  const zAt = t => { let s = 0, w = 0; for (const tk of tasks) { const c = ordCond(tk, t, lastBefore(tk.id, t)); if (c == null) continue; const wt = Math.max(0.1, +tk.ord.w || 1); s += wt * c; w += wt; } return w ? s / w : null; };
  const from = Math.max(now - ORD_AVG_DAYS * DAY, S.ord.start || now);
  let s = 0, n = 0;
  for (let t = Math.floor(now / H) * H; t >= from; t -= H) { const z = zAt(t); if (z != null) { s += z; n++; } }
  const z1 = zAt(now); if (z1 != null) { s += z1; n++; }
  const v = n ? s / n : null;
  ordAvgCache = { key, S, v };
  return v;
}
/* Unordnung tut weh (ab 1.80, Pauls Wunsch): Status verliert direkt bis zu 20 Level, linear bis 90 % Hauszustand.
   Dazu zählt das Haus im Lebensstandard nur noch 0–100 % (vorher mindestens 25 %). Ab 2.25 mit dem 7-Tage-Schnitt. */
const ordMalusOf = Z => Z == null ? 0 : ORD.malus * (1 - Math.min(1, Z / ORD.full));
function ordMalus() { return S && S.ord ? ordMalusOf(ordHouseZAvg()) : 0; }
/* Ziel-Level für XP (2.25): wie viel höher Status wäre, wenn schon der aktuelle Hauszustand zählte statt des Schnitts */
function ordTargetDelta(m) {
  if (!S || !S.ord) return 0;
  const Z = ordHouseZ(), A = ordHouseZAvg(); if (Z == null || A == null) return 0;
  let d = ordMalusOf(A) - ordMalusOf(Z);
  const n = S.nodes.stLebSum, li = m.info.stLebSum;
  if (n && li && n.kind === "wert") { const f = finCfg(), rest = (+f.auto || 0) + (+f.ausstattung || 0), hv = +f.hauswert || 0, lv = F => levelForValue(Object.assign({}, n, { cur: hv * F + rest }));
    d += (lv(ordFactorOf(Z)) - lv(ordFactorOf(A))) * (li.share || 0); }
  return d;
}
/* 3.04: Status-Gewinn, wenn der 7-Tage-Schnitt des Hauses von A0 auf A1 steigt (direkter Malus + Lebensstandard), in Level Status */
function ordStatusGain(A0, A1) {
  if (!S || !S.ord || A0 == null || A1 == null) return 0;
  let d = ordMalusOf(A0) - ordMalusOf(A1);
  const m = model(), n = S.nodes.stLebSum, li = m.info.stLebSum;
  if (n && li && n.kind === "wert") { const f = finCfg(), rest = (+f.auto || 0) + (+f.ausstattung || 0), hv = +f.hauswert || 0, lv = F => levelForValue(Object.assign({}, n, { cur: hv * F + rest }));
    d += (lv(ordFactorOf(A1)) - lv(ordFactorOf(A0))) * (li.share || 0); }
  return d;
}
/* Was Unordnung Status gerade kostet: direkter Malus + Verlust über den Lebensstandard */
function ordStatusLoss() {
  const m = model(), n = S.nodes.stLebSum, li = m.info.stLebSum, malus = m.info.fdd59cf2?.malus || 0;
  let ls = 0; if (n && li) { const f = finCfg(), full = (+f.hauswert || 0) + (+f.auto || 0) + (+f.ausstattung || 0); ls = Math.max(0, (levelForValue(Object.assign({}, n, { cur: full })) - li.level) * (li.share || 0)); }
  return { malus, ls, total: malus + ls };
}
/* Level ohne Unordnung (2.28, Pauls Wunsch): Lebensstandard mit vollem Hauswert, Status ohne Malus und mit vollem Lebensstandard */
function ordFullLevel(id) {
  if (!S || !S.ord) return null;
  const m = model();
  if (id === "stLebSum") { const n = S.nodes.stLebSum; if (!n) return null; const f = finCfg(); return levelForValue(Object.assign({}, n, { cur: (+f.hauswert || 0) + (+f.auto || 0) + (+f.ausstattung || 0) })); }
  if (id === "fdd59cf2") { const i = m.info.fdd59cf2; if (!i || i.base == null) return null; return i.base + ordStatusLoss().ls; }
  return null;
}
/* 3.123 (Pauls Wunsch): In der Appvorschau ist der Schnitt der letzten 7 Tage verdeckt – und alles, was daraus folgt (Anteil im Lebensstandard, Status-Verlust). */
const pvH = (v, c) => PREVIEW ? `<span style="color:var(--muted)">•••</span>` : c ? `<b style="color:${c}">${v}</b>` : `<b>${v}</b>`;
const ordLossHtml = () => { if (PREVIEW) return `<span class="muted">Unordnung kostet Status ••• Level (Schnitt 7 Tage verdeckt)</span>`; const l = ordStatusLoss(); return l.total < 0.05 ? `<b style="color:${ordColor(1)}">Status bekommt den vollen Wert.</b>` : `<b style="color:${ordColor(0)}">Unordnung kostet Status −${fmt1(l.total)} Level</b> <span class="muted">(Schnitt 7 Tage: Malus −${fmt1(l.malus)}, Lebensstandard −${fmt1(l.ls)})</span>`; };
const ordFactorOf = Z => Z == null ? 1 : ORD.floor + (1 - ORD.floor) * Math.min(1, Z / ORD.full);
function houseFactor(now = Date.now()) { if (!S || !S.ord) return 1; return ordFactorOf(ordHouseZAvg(now)); }   // 2.25: 7-Tage-Schnitt
const ordPct = v => v == null ? "–" : Math.round(v * 100) + " %";
const ordColor = c => { if (c == null) return "var(--muted)"; const p = Math.round(c * 100); return classColor(p >= 90 ? "B" : p >= 70 ? "C" : p >= 40 ? "D" : "E"); };   // 3.120: Farbe wie Stufe nach dem angezeigten Prozentwert
function ordDue(t, now = Date.now()) {
  const last = ordLastMap()[t.id] ?? null, I = Math.max(1, +t.ord.d || 7);
  const lastTxt = last == null ? "noch nicht eingetragen" : dayStart(last) === dayStart(now) ? "heute erledigt" : `zuletzt vor ${Math.max(1, Math.round((dayStart(now) - dayStart(last)) / DAY))} ${Math.round((dayStart(now) - dayStart(last)) / DAY) === 1 ? "Tag" : "Tagen"}`;
  if (!ordActive(t.ord, now)) return { txt: `Saison ${ordSeasonText(t.ord)}`, due: false, lastTxt };
  if (ordGoal(t.ord) > 1) { const n = ordGoal(t.ord), { k } = ordCount(t, now), c = ordCond(t, now); return { txt: `${k} / ${n} in ${fmtAmt(+t.ord.d)} Tagen${k < n ? ` · noch ${n - k}` : " · Ziel erreicht"}`, due: c < ORD_DUE - 1e-9, lastTxt }; }
  const { d } = ordDays(t, now), left = Math.ceil(I - d - 1e-9);
  return { txt: left > 0 ? `fällig in ${left} ${left === 1 ? "Tag" : "Tagen"}` : left === 0 ? "heute fällig" : `seit ${-left} ${left === -1 ? "Tag" : "Tagen"} fällig`, due: left <= 0, lastTxt };
}
const ordRhythm = o => ordGoal(o) > 1 ? `Ziel ${ordGoal(o)}× in ${fmtAmt(+o.d)} Tagen` : +o.d === 1 ? "täglich" : `alle ${fmtAmt(+o.d)} Tage`;

/* ---------- Gold, Truhen, Abzeichen ---------- */
function ordGold(e) {
  const t = S.tasks[e.task]; if (!t || !t.ord || e.by || e.his) return 0;
  const before = ordCond(t, e.t, ordLastBefore(t.id, e.t, e.id), e.id); if (before == null) return 0;
  return Math.round(ORD.gold * Math.max(0.1, +t.ord.w || 1) * Math.max(0, 1 - before));
}
function ordChests(e) {
  const t = S.tasks[e.task], out = []; if (!t || !t.ord || e.by || e.his || !S.ord) return out;
  touch();
  const Z = ordHouseZ(), wk = weekStart(e.t);
  if (Z != null && Z >= ORD.show && S.ord.vz !== wk) { S.ord.vz = wk; e.vz = 1; out.push(addChest(e, 2, `Schönes Haus (${ordPct(Z)})`)); }
  const b = S.ord.blitz;
  if (b && !b.won && b.ids.includes(t.id) && e.t >= b.t && e.t <= b.t + (blitzMin() + ORD.grace) * 60000 && !b.done.some(x => x[0] === t.id)) {
    b.done.push([t.id, e.id]);
    if (b.ids.every(id => b.done.some(x => x[0] === id))) { b.won = e.id; e.bz = 1; out.push(addChest(e, 1, "15-Minuten-Blitz")); }
  }
  return out;
}
/* Rückgängig: Schönes Haus und Blitz wieder freigeben */
function ordUndo(e) {
  if (!S.ord) return;
  if (e.vz && S.ord.vz === weekStart(e.t)) delete S.ord.vz;
  const b = S.ord.blitz; if (b) { b.done = b.done.filter(x => x[1] !== e.id); if (b.won === e.id) b.won = false; }
}
let ordStatCache = { ver: -1 };
function ordStats() {
  if (ordStatCache.ver === ver && ordStatCache.S === S) return ordStatCache;
  const st = { ver, S, n: 0, vz: 0 };
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && !e.his && !e.by && S.tasks[e.task]?.ord) { st.n++; if (e.vz) st.vz++; }
  return ordStatCache = st;
}
BADGES.push(
  { id: "or10", icon: "⌂", name: "Hausmeister", desc: "10 Ordnungs-Aufgaben", tier: 1, val: () => ordStats().n, goal: 10 },
  { id: "or100", icon: "⌂", name: "Hausherr", desc: "100 Ordnungs-Aufgaben", tier: 2, val: () => ordStats().n, goal: 100 },
  { id: "or500", icon: "⌂", name: "Schlossherr", desc: "500 Ordnungs-Aufgaben", tier: 3, val: () => ordStats().n, goal: 500 },
  { id: "vz1", icon: "✧", name: "Schönes Haus", desc: "Hauszustand 95 % erreicht", tier: 1, val: () => ordStats().vz, goal: 1 },
  { id: "vz10", icon: "✧", name: "Immer schön", desc: "10 Wochen schönes Haus", tier: 2, val: () => ordStats().vz, goal: 10 },
  { id: "vz52", icon: "✧", name: "Musterhaus", desc: "52 Wochen schönes Haus", tier: 3, val: () => ordStats().vz, goal: 52 }
);

/* ---------- Eintragen ---------- */
/* Von jemand anderem erledigt: Zustand voll, keine XP, kein Gold, zählt nicht für die Serie */
function logOrdOther(tid, time = Date.now()) {
  const t = S.tasks[tid]; if (!t || !t.ord) return null;
  const e = { id: uid(), t: time, k: "task", task: tid, name: t.name, unit: t.unit, a: 1, x: [], q: [], his: true, by: "andere", xl: 0 };
  t.count = (t.count || 0) + 1;
  const mk = monthKey(time); (LOGS[mk] = LOGS[mk] || []).push(e);
  saveState(); saveLog(mk);
  return e;
}
/* Vorschau im Eintragen-Blatt */
function ordPreview(t, tv) {
  if (!t || !t.ord) return "";
  const time = tv ? Math.min(new Date(tv).getTime(), Date.now()) : Date.now(), z = ordZone(t.ord.z);
  const c0 = ordCond(t), Z0 = ordHouseZ(), mk = monthKey(time), e = { id: "preview", t: time, k: "task", task: t.id, a: 1 };
  (LOGS[mk] = LOGS[mk] || []).push(e); touch();
  let c1, Z1, g = 0;
  try { c1 = ordCond(t); Z1 = ordHouseZ(); g = ordGold(e); } finally { LOGS[mk].splice(LOGS[mk].indexOf(e), 1); if (!LOGS[mk].length) delete LOGS[mk]; touch(); }
  return `<div><b>${esc(z ? z[2] : "Haus")}</b><span>${esc(ordRhythm(t.ord))}</span></div>
    <div><span>Zustand der Aufgabe</span><span class="num">${ordPct(c0)} → <b>${ordPct(c1)}</b></span></div>
    <div><span>Hauszustand</span><span class="num">${ordPct(Z0)} → <b>${ordPct(Z1)}</b></span></div>
    <div class="muted"><span>Für Status (Schnitt 7 Tage)</span><span class="num">zieht in den nächsten Tagen nach</span></div>
    ${goldCfg().on ? `<div class="muted"><span>Gold</span><span class="num">≈ ${goldTxt(1 + g, true)}</span></div>` : ""}`;
}

/* 3.34 (Pauls Wunsch): Kein Erdgeschoss-Vorrang mehr. Reihenfolge nach dem Gewinn für den Hauszustand, wenn man die Aufgabe jetzt
   einmal erledigt (aktueller Stand und Wichtigkeit; bei Ziel-Aufgaben nur der Schritt einer Erledigung), bei gleichem Gewinn
   (auf 0,1 Prozentpunkte) zuerst die mit weniger Aufwand (Minuten). Gilt für Blitz und „Am dringendsten“. */
function ordGainOf(t, c, now = Date.now()) {
  const mk = monthKey(now), e = { id: "gain", t: now, k: "task", task: t.id, a: 1 }; let c1 = c;
  (LOGS[mk] = LOGS[mk] || []).push(e); touch();
  try { c1 = ordCond(t, now); } finally { LOGS[mk].splice(LOGS[mk].indexOf(e), 1); if (!LOGS[mk].length) delete LOGS[mk]; touch(); }
  return Math.max(0.1, +t.ord.w || 1) * Math.max(0, (c1 ?? c) - c);
}
/* ---------- Fokus-Etage (3.91, Pauls Wunsch): „Ich bin gerade im OG“ – Aufgaben dieser Etage zuerst (Am dringendsten, Blitz, Nächster Schritt), 3 Stunden lang ---------- */
const ORD_FOCUS = ["eg", "og", "dg", "haus", "garten"], ORD_FOCUS_H = 3;   // 3.93: auch Ganzes Haus und Garten
const ordFocusName = f => f === "haus" ? "ganzen Haus" : f === "garten" ? "Garten" : f.toUpperCase();
const ordFocusShort = f => f === "haus" ? "Ganzes Haus" : f === "garten" ? "Garten" : f.toUpperCase();
function ordFocus(now = Date.now()) { const f = S && S.ord && S.ord.focus; return f && f.until > now && ORD_FOCUS.includes(f.f) ? f.f : null; }
function ordFloorOf(t) { const z = t && t.ord && ordZone(t.ord.z); if (!z) return null; if (["eg", "og", "dg"].includes(z[1])) return z[1]; const m = /\b(EG|OG|DG)\b/.exec(t.name || ""); return m ? m[1].toLowerCase() : z[1]; }   // Treppe OG wischen → OG, sonst Ganzes Haus / Garten
function ordFocusSet(f, now = Date.now()) { if (!S.ord) return; if (ORD_FOCUS.includes(f) && ordFocus(now) !== f) { S.ord.focus = { f, until: now + ORD_FOCUS_H * 3600e3 }; UI.ordFloor = f; } else delete S.ord.focus; saveState(); }
function ordFocusHtml(now = Date.now()) {
  /* 3.92/3.121 (Pauls Wunsch): je Etage der Gewinn für den Hauszustand, wenn alle ihre fälligen Aufgaben komplett erledigt würden (Ziel-Aufgaben ganz) */
  const f = ordFocus(now), due = {}, gain = {}, W = ordTasks().reduce((a, t) => ordCond(t, now) == null ? a : a + Math.max(0.1, +t.ord.w || 1), 0) || 1;
  for (const t of ordTasks()) { const fl = ordFloorOf(t), c = fl ? ordCond(t, now) : null; if (fl && c != null && ordDue(t, now).due) { due[fl] = (due[fl] || 0) + 1; gain[fl] = (gain[fl] || 0) + Math.max(0.1, +t.ord.w || 1) * Math.max(0, 1 - c) / W; } }   // 3.121: ganzes offenes Ziel, nicht nur ein Schritt
  const chips = ORD_FOCUS.map(id => `<button data-act="ordfocus" data-id="${id}" aria-pressed="${f === id}" style="display:grid;justify-items:center;line-height:1.15;padding-top:6px;padding-bottom:6px"><span class="small num" style="color:var(--ok)">${gain[id] ? `+${fmt1(gain[id] * 100)} %` : "–"}</span><span>${esc(ORD_FLOORS.find(x => x[0] === id)[1])} <span class="num muted">${due[id] || 0}</span></span></button>`).join("");
  const until = f ? new Date(S.ord.focus.until).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" }) : "";
  return `<div style="display:grid;gap:6px"><div class="small muted">${f ? `Gerade im <b>${esc(ordFocusName(f))}</b>: seine Aufgaben kommen zuerst, bei „Am dringendsten“ und im Blitz · bis ${until} · nochmal tippen = überall · grün = Hauszustand, wenn alle fälligen komplett erledigt` : "Wo bist du gerade? Etage wählen, dann kommen ihre Aufgaben zuerst (Zahl = fällig, grün = Hauszustand, wenn alle erledigt)."}</div><div class="chiprow" role="group" aria-label="Fokus-Etage">${chips}</div></div>`;
}
function ordRanked(list, now = Date.now()) {
  const W = ordTasks().reduce((a, t) => ordCond(t, now) == null ? a : a + Math.max(0.1, +t.ord.w || 1), 0) || 1, fo = ordFocus(now);
  for (const x of list) { x.g = ordGainOf(x.t, x.c, now) / W; x.gAll = Math.max(0.1, +x.t.ord.w || 1) * Math.max(0, 1 - x.c) / W; x.gr = Math.round(x.g * 1000); x.m = ordMin(x.t); x.fo = fo && ordFloorOf(x.t) === fo ? 1 : 0; }   // gAll: bis 100 % (3.35)
  return list.sort((a, b) => b.fo - a.fo || b.gr - a.gr || a.m - b.m || a.c - b.c);   // 3.91: Fokus-Etage zuerst
}
/* ---------- 15-Minuten-Blitz ---------- */
function ordBlitzPick(now = Date.now()) {
  const sk = S.ord && S.ord.bskip && S.ord.bskip.until > now ? S.ord.bskip.ids : [];   // 3.37: übersprungene Aufgaben 3 h nicht vorschlagen
  const list = ordRanked(ordTasks().map(t => ({ t, c: ordCond(t, now) })).filter(x => x.c != null && x.c < 1 && !sk.includes(x.t.id)), now), budget = blitzMin(), out = [];
  const pick = L => { let used = 0; const o = []; for (const x of L) { const m = ordMin(x.t); if (used + m > budget) continue; o.push(x.t.id); used += m; if (o.length >= 2) break; } return o; };   // 1–2 kleine Aufgaben, die zusammen passen (2.08)
  const fo = list.filter(x => x.fo); if (fo.length) { const o = pick(fo); if (o.length) return o; }   // 3.91: mit Fokus-Etage nur dort, andere Etagen nur, wenn dort nichts passt
  out.push(...pick(list));
  return out;
}
function ordBlitzState(now = Date.now()) {
  const b = S.ord && S.ord.blitz; if (!b) return null;
  const end = b.t + blitzMin() * 60000;
  if (b.won) return now - b.t < 3 * 3600e3 ? Object.assign({ phase: "won", end }, b) : null;
  if (now <= end + ORD.grace * 60000) return Object.assign({ phase: now <= end ? "run" : "grace", end }, b);
  return now - b.t < 3 * 3600e3 ? Object.assign({ phase: "over", end }, b) : null;
}
const mmss = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
function ordRow(t, extra) {
  const c = ordCond(t), du = ordDue(t), z = ordZone(t.ord.z), done = extra && extra.done;
  const btns = done ? `<span class="small" style="color:${ordColor(1)};flex:none">✓ erledigt</span>`
    : `<button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="ordq" data-id="${esc(t.id)}" aria-label="${esc(t.name)} erledigt">✓</button><button class="btn" style="width:auto;padding:8px 10px;font-size:13px;flex:none" data-act="ordother" data-id="${esc(t.id)}" aria-label="${esc(t.name)} von jemand anderem erledigt">Andere</button>`;
  const sub = `${extra && extra.zone && z ? esc(z[2]) + " · " : ""}${extra && extra.min ? `≈ ${ordMin(t)} min · ` : ""}${esc(du.txt)} · ${esc(ordRhythm(t.ord))}<br>${esc(du.lastTxt)}${extra && extra.gain ? `<br><span style="color:var(--ok)">Haus +${fmt1(extra.gain.g * 100)} %${ordGoal(t.ord) > 1 && extra.gain.gAll - extra.gain.g > 0.0005 ? ` einmal · +${fmt1(extra.gain.gAll * 100)} % komplett` : ""}</span>` : ""}`;   // Gewinn (3.35)
  return `<div style="display:grid;gap:6px"><div style="display:flex;align-items:center;gap:8px"><button class="main" style="flex:1;min-width:0;background:none;border:0;padding:0;text-align:left;color:inherit" data-act="ordedit" data-id="${esc(t.id)}"><div style="font-weight:600;overflow-wrap:anywhere">${esc(t.name)} <span class="num" style="color:${ordColor(c)}">${ordPct(c)}</span></div><div class="small muted num">${sub}</div></button>${btns}</div>${c == null ? "" : bar(c, "thin")}</div>`;
}
function ordBlitzHtml() {
  const b = ordBlitzState(), now = Date.now();
  if (!b) return `<div style="display:flex;gap:10px;align-items:center"><div class="small muted" style="flex:1">${blitzMin()}-Minuten-Blitz: 1–2 kleine Aufgaben, die gerade am meisten bringen und zusammen in ${blitzMin()} Minuten passen (${ordFocus(now) ? `nur ${ordFocusShort(ordFocus(now))}, solange dort etwas passt; ` : ""}größter Gewinn zuerst, bei Gleichstand die schnellere). Geschafft = Truhe.${(() => { const ids = ordBlitzPick(now), L = ordRanked(ids.map(id => S.tasks[id]).filter(Boolean).map(t => ({ t, c: ordCond(t, now) })), now); return L.length ? `<br>Jetzt: ${L.map(x => `${esc(x.t.name)} <span style="color:var(--ok)">+${fmt1(x.g * 100)} %</span>`).join(" · ")} · <button class="link small" data-act="ordblitzskip">andere vorschlagen</button>` : ""; })()}</div><button class="btn primary" style="width:auto;flex:none;padding:9px 14px" data-act="ordblitz">Blitz starten</button></div>`;
  const gx = {}; for (const x of ordRanked(b.ids.map(id => S.tasks[id]).filter(t => t && !b.done.some(y => y[0] === t.id)).map(t => ({ t, c: ordCond(t, now) })).filter(x => x.c != null), now)) gx[x.t.id] = x;   // Gewinn je Aufgabe (3.36)
  const rows = b.ids.map(id => S.tasks[id]).filter(Boolean).map(t => ordRow(t, { zone: true, min: true, done: b.done.some(x => x[0] === t.id), gain: gx[t.id] })).join("");
  const n = b.done.length;
  const head = b.phase === "won" ? `<b style="color:${ordColor(1)}">⚡ Blitz geschafft! Truhe gefunden.</b>`
    : b.phase === "over" ? `<b>Zeit um · ${n} / ${b.ids.length} geschafft</b>`
    : `<b>⚡ Blitz läuft · noch <span class="num" id="blitz-t" data-end="${b.end}">${mmss(b.end - now)}</span></b>${b.phase === "grace" ? ` <span class="small muted">(5 Minuten Nachspielzeit)</span>` : ""}`;
  return `<div style="display:grid;gap:10px;border:1px solid var(--line);border-radius:12px;padding:10px 12px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><div>${head}</div>${b.phase === "won" || b.phase === "over" ? `<button class="link" data-act="ordblitz">Neuer Blitz</button>` : `<span class="small muted num">${n} / ${b.ids.length}</span>`}</div>${b.phase === "won" ? "" : rows}${b.phase === "run" || b.phase === "grace" ? `<button class="link small" style="text-align:left" data-act="ordblitzskip">Blitz überspringen (ohne Truhe; diese Aufgaben 3 h nicht vorschlagen)</button>` : ""}</div>`;
}
setInterval(() => { const el = document.getElementById("blitz-t"); if (!el) return; const left = +el.dataset.end - Date.now(); if (left > -ORD.grace * 60000) el.textContent = mmss(left); else render(); }, 1000);

/* ---------- Ansichten ---------- */
function ordSummaryHtml() {
  const Z = ordHouseZ(), A = ordHouseZAvg(), F = ordFactorOf(A), f = finCfg(), hv = +f.hauswert || 0;
  return `<div style="display:flex;align-items:baseline;gap:12px"><div class="bignum num" style="font-size:52px;color:${ordColor(Z)}">${ordPct(Z).replace(" %", "")}<small>%</small></div><div class="small muted" style="flex:1"><b style="color:${ordColor(Z)};font-size:15px">${esc(ordBand(Z)?.[1] || "")}</b><br>Hauszustand jetzt · für Status zählt der Schnitt der letzten 7 Tage: ${pvH(ordPct(A), ordColor(A))}. Das Haus zählt damit mit ${pvH(ordPct(F), ordColor(F >= 1 ? 1 : A))} seines Werts im Lebensstandard (${fmt(hv * F)} € von ${fmt(hv)} €)</div></div>
    <div class="small">${ordLossHtml()}</div>`;
}
/* Kleiner Kasten auf der Status- und Lebensstandard-Seite */
function ordStatusBox() {
  if (!S.ord) return "";
  const Z = ordHouseZ(), A = ordHouseZAvg(), F = ordFactorOf(A);
  return `<button class="sheetcard" style="gap:6px;text-align:left;color:inherit;width:100%" data-act="ordopen"><div style="display:flex;justify-content:space-between;gap:10px"><b>Haus & Garten</b><span class="small muted">Tab Haus ›</span></div><div class="small muted num">Hauszustand <b style="color:${ordColor(Z)}">${ordPct(Z)} · ${esc(ordBand(Z)?.[1] || "")}</b> · Schnitt 7 Tage ${pvH(ordPct(A), ordColor(A))} · Haus zählt ${pvH(ordPct(F))} im Lebensstandard</div><div class="small">${ordLossHtml()}</div></button>`;
}
/* Skala: Bänder mit Markierung des aktuellen Zustands, darunter die Erklärung (ab 1.77) */
function ordScaleHtml(Z) {
  const asc = [...ORD_BANDS].reverse(), cur = ordBand(Z)?.[1];
  const segs = asc.map((b, k) => { const to = k < asc.length - 1 ? asc[k + 1][0] : 1; return `<i style="display:block;width:${((to - b[0]) * 100).toFixed(1)}%;height:8px;border-radius:2px;background:${ordColor(b[0] + 0.001)};opacity:${cur === b[1] ? 1 : 0.4}"></i>`; }).join("");
  const legend = asc.map((b, k) => { const to = k < asc.length - 1 ? Math.round(asc[k + 1][0] * 100) : 100, on = cur === b[1];
    return `<div style="min-width:0;font-size:11px;line-height:1.2;${on ? "" : "opacity:.65"}"><b style="color:${ordColor(b[0] + 0.001)};overflow-wrap:anywhere">${esc(b[1])}</b><br><span class="muted num">${Math.round(b[0] * 100)}–${to} %</span></div>`; }).join("");
  const mark = Z == null ? "" : `<div style="position:absolute;top:-8px;left:calc(${(Z * 100).toFixed(1)}% - 6px);width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid var(--ink)" aria-hidden="true"></div>`;
  return `<div role="img" aria-label="Skala: Hauszustand ${ordPct(Z)} (${esc(cur || "")})" style="display:grid;gap:8px;margin-top:6px"><div style="position:relative;display:flex;gap:3px">${segs}${mark}</div><div class="ordlegend">${legend}</div></div>
    <details${UI.ordScale ? " open" : ""} data-ui="ordScale"><summary class="small muted" style="cursor:pointer">Was bedeuten die Prozente?</summary>
    <div class="small" style="display:grid;gap:10px;margin-top:8px">
      <div><b>Eine Aufgabe</b><div class="preview" style="margin-top:4px"><div><span>gerade erledigt</span><b class="num">100 %</b></div><div><span>Rhythmus vorbei, jetzt fällig</span><b class="num">85 %</b></div><div><span>halben Rhythmus überfällig</span><b class="num">43 %</b></div><div><span>ganzen Rhythmus überfällig</span><b class="num">0 %</b></div></div>
        <div class="muted" style="margin-top:4px">Beispiel Bad (alle 7 Tage): nach 7 Tagen 85 %, nach 10–11 Tagen gut 40 %, nach 14 Tagen 0 %. Tägliche Aufgaben brauchen 3 Tage bis 0 %. Aufgaben mit Ziel (z. B. Wäsche 5× in 14 Tagen) zählen wie 5 Einzelaufgaben mit Rhythmus 14 Tage: Jede deiner letzten 5 Erledigungen altert nach derselben Kurve, der Zustand ist ihr Schnitt. Wer gleichmäßig im Plan bleibt, liegt bei etwa 92 % – also in „Schön“ mit gut einem Tag Puffer; eine Menge von 2 zählt doppelt.</div></div>
      <div><b>Bereich und Haus</b><div class="muted">Durchschnitt der Aufgaben, wichtige zählen mehr (Wichtigkeit 1–3). Wer alles genau im Rhythmus macht, liegt bei etwa 90 %.</div>
        <div class="preview" style="margin-top:4px">${ORD_BANDS.map((b, k) => `<div><span style="color:${ordColor(b[0] + 0.001)}">${esc(b[1])}</span><span>${k ? Math.round(b[0] * 100) + "–" + (Math.round(ORD_BANDS[k - 1][0] * 100) - 1) : Math.round(b[0] * 100) + "–100"} % · ${esc(b[2])}</span></div>`).join("")}</div></div>
      <div><b>Wirkung auf Status</b><div class="preview" style="margin-top:4px">${[0, 0.3, 0.6, 0.9].map(z => `<div><span>Hauszustand ${Math.round(z * 100)} %${z === 0.9 ? " und mehr" : ""}</span><b class="num">Malus −${fmt1(ordMalusOf(z))} · Haus ${ordPct(ordFactorOf(z))}</b></div>`).join("")}</div>
        <div class="muted" style="margin-top:4px">Zweifach: Status verliert direkt bis zu ${ORD.malus} Level (Malus), und der Hauswert zählt im Lebensstandard nur nach Hauszustand (0–100 %). Ab ${ordPct(ORD.full)} entfällt beides. Für Status zählt der Schnitt der letzten 7 Tage: Aufräumen hebt Status über die folgenden Tage gleichmäßig, Unordnung senkt ihn ebenso langsam. Die XP eines Eintrags bekommst du sofort. Ab ${ordPct(ORD.show)}: schönes Haus, seltene Truhe einmal pro Woche.</div></div>
    </div></details>`;
}
function viewHouse() {
  const now = Date.now(), fl = ORD_FLOORS.some(f => f[0] === UI.ordFloor) ? UI.ordFloor : "eg", Z = ordHouseZ(now), b = ordBlitzState(now);
  let h = topbar(`<h2>Haus</h2>`);
  h += `<div class="sheetcard" style="gap:12px"><div class="eyebrow">Haus & Garten · Status</div>${ordSummaryHtml()}${ordScaleHtml(Z)}${ordFocusHtml(now)}${ordBlitzHtml()}</div>`;
  const due = ordRanked(ordTasks().map(t => ({ t, c: ordCond(t, now) })).filter(x => x.c != null && ordDue(x.t, now).due && !(b && b.ids.includes(x.t.id))), now).slice(0, 3);
  if (due.length) h += `<section class="sheetcard" style="gap:14px;margin-top:14px"><button type="button" class="eyebrow" data-act="orddue" style="all:unset;cursor:pointer;display:flex;justify-content:space-between;gap:8px;font:inherit" aria-label="Alle Aufgaben nach Dringlichkeit ansehen"><span class="eyebrow">Am dringendsten${ordFocus(now) ? ` · ${ordFocusShort(ordFocus(now))} zuerst` : ""}</span><span class="eyebrow" style="color:var(--accent)">Alle ›</span></button>${due.map(x => ordRow(x.t, { zone: true, gain: x })).join("")}</section>`;
  h += `<div class="chiprow" role="group" aria-label="Etage" style="margin-top:14px">${ORD_FLOORS.map(([id, name]) => { const z = ordZ(ordTasks().filter(t => ordZone(t.ord.z)[1] === id), now); return `<button data-act="ordfloor" data-id="${id}" aria-pressed="${id === fl}">${esc(name)} <span class="num" style="color:${ordColor(z)}">${z == null ? "–" : Math.round(z * 100)}</span></button>`; }).join("")}</div>`;
  h += `<div class="ordgrid">${ORD_ZONES.filter(z => z[1] === fl).map(([zid, , name]) => {
      const ts = ordTasks().filter(t => t.ord.z === zid), z = ordZ(ts, now), due = ts.filter(t => ordDue(t, now).due).length;
      const sub = !ts.length ? "keine Aufgaben" : z == null ? "Winterpause" : due ? `${due} fällig` : "alles erledigt";
      return `<button class="ordtile" style="--oc:${ordColor(z)}" data-act="ordzone" data-id="${zid}"><span style="font-weight:700;overflow-wrap:anywhere">${esc(name)}</span><b class="num">${z == null ? "–" : Math.round(z * 100) + " %"}</b>${bar(z ?? 0, "thin")}<span class="small muted">${sub}</span></button>`; }).join("")}</div>`;
  return h;
}
/* 3.95 (Pauls Wunsch): „Am dringendsten“ antippen → alle Aufgaben in derselben Reihenfolge (Fokus-Bereich zuerst, dann größter Gewinn
   für den Hauszustand, bei Gleichstand die schnellere). Fällige oben, darunter die noch nicht fälligen. */
function openOrdDue(fsel) {
  /* 3.96: Filter nach Bereich; ohne Auswahl übernimmt das Blatt den Fokus-Bereich (Blitz/Am dringendsten), sonst „Alle“ */
  const now = Date.now(), fo = ordFocus(now); if (fsel !== undefined) UI.ordDueF = fsel; else UI.ordDueF = fo || "all";
  const sel = ORD_FOCUS.includes(UI.ordDueF) ? UI.ordDueF : "all";
  const base = ordTasks().map(t => ({ t, c: ordCond(t, now) })).filter(x => x.c != null), all = sel === "all" ? base : base.filter(x => ordFloorOf(x.t) === sel);
  const chips = [["all", "Alle"]].concat(ORD_FOCUS.map(f => [f, ordFocusShort(f)])).map(([id, nm]) => { const n = (id === "all" ? base : base.filter(x => ordFloorOf(x.t) === id)).filter(x => ordDue(x.t, now).due).length;
    return `<button data-act="ordduef" data-id="${id}" aria-pressed="${id === sel}">${esc(nm)} <span class="num muted">${n}</span></button>`; }).join("");
  const due = ordRanked(all.filter(x => ordDue(x.t, now).due), now), later = ordRanked(all.filter(x => !ordDue(x.t, now).due), now);
  const y = document.querySelector(".sheet")?.scrollTop, sum = due.reduce((a, x) => a + x.gAll, 0), sum1 = due.reduce((a, x) => a + x.g, 0);   // 3.121: komplett (ganzes offenes Ziel)
  openSheet(`${sheetHead("Am dringendsten", `${sel === "all" ? "Haus & Garten" : esc(ordFocusShort(sel))} · ${due.length} fällig${sel === "all" && fo ? ` · ${ordFocusShort(fo)} zuerst` : ""}`)}
    <div style="display:grid;gap:14px">
      <div class="chiprow" role="group" aria-label="Bereich">${chips}</div>
      <div class="small muted">${sel === "all" ? `Reihenfolge wie oben: ${fo ? `erst ${esc(ordFocusShort(fo))}, dann ` : ""}größter` : "Größter"} Gewinn für den Hauszustand zuerst, bei Gleichstand die schnellere. Alle fälligen${sel === "all" ? "" : ` im Bereich ${esc(ordFocusShort(sel))}`} komplett erledigt (offene Ziele ganz): <b style="color:var(--ok)">+${fmt1(sum * 100)} %</b>${sum - sum1 > 0.0005 ? ` · je einmal: +${fmt1(sum1 * 100)} %` : ""}.</div>
      ${due.length ? due.map(x => ordRow(x.t, { zone: true, gain: x })).join("") : `<div class="empty">Gerade ist nichts fällig.</div>`}
      ${later.length ? `<details><summary class="small muted">Noch nicht fällig (${later.length})</summary><div style="display:grid;gap:14px;margin-top:10px">${later.map(x => ordRow(x.t, { zone: true, gain: x })).join("")}</div></details>` : ""}
    </div>`, { kind: "orddue", key: "orddue", re: () => openOrdDue(UI.ordDueF) });
  if (y) { const s = document.querySelector(".sheet"); if (s) s.scrollTop = y; }
}
function openOrdZone(zid) {
  const z = ordZone(zid); if (!z) return;
  const ts = ordTasks().filter(t => t.ord.z === zid).sort((a, b) => (ordCond(a) ?? 2) - (ordCond(b) ?? 2) || a.name.localeCompare(b.name)), Z = ordZ(ts);
  const gx = {}; for (const x of ordRanked(ts.map(t => ({ t, c: ordCond(t) })).filter(x => x.c != null && x.c < 1))) if (x.g >= 0.0005) gx[x.t.id] = x;   // 3.118: Gewinn für den Hauszustand auch in der Bereichsübersicht
  const y = document.querySelector(".sheet")?.scrollTop;
  openSheet(`${sheetHead(z[2], (ORD_FLOORS.find(f => f[0] === z[1]) || [, ""])[1] + " · Zustand " + ordPct(Z))}
    <div style="display:grid;gap:14px">${ts.length ? ts.map(t => ordRow(t, { gain: gx[t.id] })).join("") : `<div class="empty">Noch keine Aufgaben in diesem Bereich.</div>`}
    <button class="btn" data-act="ordnew" data-id="${esc(zid)}">+ Aufgabe</button>
    <div class="small muted">✓ = du hast es erledigt (XP und Gold). „Andere“ = jemand anderes hat es erledigt: der Zustand wird wieder voll, ohne XP und Gold. Aufgabe antippen zum Ändern.</div></div>`, { kind: "ordzone", id: zid, key: "ordzone:" + zid, re: () => openOrdZone(zid) });
  if (y) { const s = document.querySelector(".sheet"); if (s) s.scrollTop = y; }
}
function openOrdTask(tid, zid) {
  const t = tid ? S.tasks[tid] : null, o = t ? t.ord : { z: zid, d: 7, w: 2 };
  const mo = (id, v) => `<select class="input" id="${id}">${ORD_MONTHS.map((m, k) => `<option value="${k + 1}"${k + 1 === v ? " selected" : ""}>${m}</option>`).join("")}</select>`;
  openSheet(`${sheetHead(t ? t.name : "Neue Aufgabe", "Haus & Garten")}
    <form data-form="ordtask" style="display:grid;gap:14px">
      <div class="field"><label for="ot-name">Name</label><input class="input" id="ot-name" value="${esc(t ? t.name : "")}" required></div>
      <div class="field"><label for="ot-zone">Bereich</label><select class="input" id="ot-zone">${ORD_FLOORS.map(([f, fn]) => `<optgroup label="${esc(fn)}">${ORD_ZONES.filter(z => z[1] === f).map(z => `<option value="${z[0]}"${z[0] === o.z ? " selected" : ""}>${esc(z[2])}</option>`).join("")}</optgroup>`).join("")}</select></div>
      <div class="grid2"><div class="field"><label for="ot-days">Zeitraum: … Tage</label><input class="input num" id="ot-days" inputmode="decimal" value="${esc(fmtAmt(o.d))}"></div><div class="field"><label for="ot-n">Ziel: … Mal</label><input class="input num" id="ot-n" inputmode="numeric" value="${ordGoal(o)}"></div></div>
      <div class="small muted" style="margin-top:-6px">1 Mal = klassischer Rhythmus (alle … Tage einmal). Mehr als 1 = Ziel im Zeitraum, z. B. 5 Mal in 14 Tagen: zählt wie 5 Einzelaufgaben mit Rhythmus 14 Tage, jedes Mal frischt eine davon auf.</div>
      <div class="field"><label for="ot-min">Dauer ca. … Minuten</label><input class="input num" id="ot-min" inputmode="numeric" value="${t ? ordMin(t) : 10}"></div>
      <div class="small muted" style="margin-top:-6px">Für den Blitz: Er wählt nur Aufgaben, die zusammen in die Blitz-Zeit passen.</div>
      <div class="field"><span class="lbl">Wichtigkeit</span><div class="chiprow" role="group">${[[1, "Wenig"], [2, "Normal"], [3, "Hoch"]].map(([v, l]) => `<button type="button" data-act="ordw" data-v="${v}" aria-pressed="${v === (+o.w || 1)}">${l}</button>`).join("")}</div><input type="hidden" id="ot-w" value="${+o.w || 1}"></div>
      <label class="switch"><span><b>Nur in einer Saison</b><br><span class="small muted">Außerhalb der Saison zählt die Aufgabe nicht (z. B. Rasen im Winter).</span></span><input type="checkbox" id="ot-season" ${o.m ? "checked" : ""}></label>
      <div class="grid2"><div class="field"><label for="ot-from">Von</label>${mo("ot-from", o.m ? o.m[0] : 3)}</div><div class="field"><label for="ot-to">Bis</label>${mo("ot-to", o.m ? o.m[1] : 10)}</div></div>
      <div class="btnrow"><button class="btn primary" type="submit" style="flex:1">Speichern</button>${t ? `<button class="btn" type="button" data-act="orddel" data-id="${esc(tid)}">Löschen</button>` : ""}</div>
    </form>`, { kind: "ordtask", id: tid, zone: o.z });
}
function saveOrdTask() {
  const ctx = sheetCtx, name = $("#ot-name").value.trim(), d = parseNum($("#ot-days").value), w = +$("#ot-w").value || 1, z = $("#ot-zone").value;
  if (!name) { toast("Bitte gib einen Namen ein."); return; }
  if (!(d > 0)) { toast("Bitte gib einen Rhythmus in Tagen ein."); return; }
  const n = Math.max(1, Math.round(parseNum($("#ot-n").value) || 1));
  const o = { z, d, w }; if (n > 1) o.n = n;
  const mi = Math.round(parseNum($("#ot-min").value) || 0); if (mi > 0 && (!ctx.id || !S.tasks[ctx.id] || mi !== ordMinDefault(S.tasks[ctx.id]))) o.min = mi; if ($("#ot-season").checked) o.m = [+$("#ot-from").value, +$("#ot-to").value];
  if (ctx.id && S.tasks[ctx.id]) { if (S.tasks[ctx.id].ord?.s) o.s = S.tasks[ctx.id].ord.s; Object.assign(S.tasks[ctx.id], { name, ord: o }); }
  else { const id = "or" + uid(); o.s = Date.now(); S.tasks[id] = { id, order: Object.keys(S.tasks).length, name, tag: "ordnung", unit: "Mal", step: 1, limit: null, count: 0, prio: false, desc: "", links: [], synced: true, ord: o }; }
  saveState(); render(); openOrdZone(z); toast("Gespeichert");
}

/* ---------- Ereignisse ---------- */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (!a.startsWith("ord")) return;
  const zoneOpen = sheetCtx && sheetCtx.kind === "ordzone" ? sheetCtx.id : null, dueOpen = sheetCtx && sheetCtx.kind === "orddue";
  switch (a) {
    case "ordopen": closeSheet(); UI.tab = "haus"; render(); scrollTop0(); break;
    case "ordfloor": UI.ordFloor = id; render(); break;
    case "ordfocus": ordFocusSet(id); render(); break;   // 3.91
    case "ordzone": openOrdZone(id); break;
    case "orddue": openOrdDue(); break;   // 3.95
    case "ordduef": openOrdDue(id); break;   // 3.96
    case "ordq": { if (!S.tasks[id]) break; const res = logTask(id, 1); afterLog(res); if (zoneOpen) openOrdZone(zoneOpen); else if (dueOpen) openOrdDue(UI.ordDueF); break; }
    case "ordother": { const e = logOrdOther(id); if (!e) break; render(); if (zoneOpen) openOrdZone(zoneOpen); else if (dueOpen) openOrdDue(UI.ordDueF); toast(`${esc(e.name)} · von anderen erledigt<br><span class="small">Zustand wieder voll, ohne XP und Gold.</span>`, e.id); break; }
    case "ordedit": openOrdTask(id); break;
    case "ordnew": openOrdTask(null, id); break;
    case "ordw": { $("#ot-w").value = b.dataset.v; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); break; }
    case "orddel": { if (!armed(b, "Wirklich löschen?")) return; const z = S.tasks[id]?.ord?.z; if (ORD_TASKS.some(x => x[0] === id)) S.ord.del.push(id); deleteTask(id); saveState(); render(); if (z) openOrdZone(z); else closeSheet(); toast("Aufgabe gelöscht"); break; }
    case "ordblitzskip": { const now = Date.now(), bz = ordBlitzState(now), run = bz && (bz.phase === "run" || bz.phase === "grace"); if (run && !armed(b, "Wirklich überspringen?")) return;
      const ids = run ? bz.ids : ordBlitzPick(now), old = S.ord.bskip && S.ord.bskip.until > now ? S.ord.bskip.ids : [];
      S.ord.bskip = { until: now + 3 * 3600e3, ids: [...new Set(old.concat(ids))] }; if (run) delete S.ord.blitz; saveState(); render();
      toast(run ? "Blitz übersprungen – diese Aufgaben kommen 3 h nicht im Blitz." : "Andere Aufgaben vorgeschlagen."); break; }   // 3.37
    case "ordblitz": { const ids = ordBlitzPick(); if (!ids.length) { toast("Gerade ist nichts zu tun."); break; } S.ord.blitz = { t: Date.now(), ids, done: [], won: false }; saveState(); render(); toast(`⚡ Blitz gestartet: ${blitzMin()} Minuten, ${ids.length === 1 ? "1 Aufgabe" : ids.length + " Aufgaben"}.`); break; }
  }
});
document.addEventListener("submit", ev => { const f = ev.target.closest('form[data-form="ordtask"]'); if (!f) return; ev.preventDefault(); saveOrdTask(); });
