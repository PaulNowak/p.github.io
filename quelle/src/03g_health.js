/* ========== Gesundheit (ab 1.33) ==========
   Gesundheit misst Verhalten, nicht Ergebnisse (die stehen bei Kraft, Ausdauer, Status, Freiheit).
   Jeder Messwert ist der Schnitt der letzten 28 Tage aus den Einträgen der zugehörigen Aufgaben.
   Solange der Verlauf jünger ist, zählt der Zeitraum seit dem ersten Eintrag (mindestens 7 Tage).
   Struktur, Anteile und Grenzen stehen NUR hier. In der App nur Einträge.
   Arten (agg):
     day   = Menge pro Tag (Summe ÷ Tage)
     week  = Menge pro Woche (Summe ÷ Wochen)
     days  = Tage pro Woche, an denen eine der Aufgaben erledigt wurde (bei Dailies: Tagesziel erreicht)
     train = Trainingsreiz: Schnitt aller Muskel-Skills über 4 Wochen (laufende Woche oder, solange sie schwächer ist, die 5. Woche zurück) */
const HEALTH_ATTR = "6bc7c5ac";
/* Joggen (2.29): lockeres Laufen zählt als Zone 2. Für Lymphe nicht zusätzlich, die Schritte beim Laufen zählen dort schon. */
const JOG_RX = /jogg|dauerlauf|^laufen\b|running/i;
/* Tageslicht (ab 1.66): zählt nach Uhrzeit des Eintrags. Morgens am wirksamsten (stellt die innere Uhr), später am Tag noch hilfreich
   (Wachheit, Stimmung, abends mehr eigenes Melatonin), ab dem frühen Abend kaum noch. Ab 1.67 steiler: Die innere Uhr stellt vor allem Licht in den ersten Stunden nach dem Aufwachen,
   später zählt nur noch die allgemeine Lichtmenge. bis 9 Uhr 100 · 10 Uhr 90 · 11 Uhr 75 · 12 Uhr 60 · 14 Uhr 40 · 16 Uhr 25 · ab 18 Uhr 0 */
const LIGHT_CURVE = [[9, 100], [10, 90], [11, 75], [12, 60], [14, 40], [16, 25], [18, 0]];
/* 2.66 (Pauls Frage „Eine Minute Tageslicht bringt genauso viel wie 10 min?“): Tageslicht ist jetzt eine Dosis statt ja/nein.
   Gewertete Minuten = Minuten × Uhrzeit-Faktor (LIGHT_CURVE) × Lichtfaktor; draußen hell 1, draußen stark bewölkt ¾, am Fenster ½.
   Tageswert = 1 − (1 − min(1, Minuten/30))² wie bei Mengen: 30 min = 100 %, 15 = 75 %, 10 = 56 %, 5 = 31 %, 1 ≈ 7 %.
   Begründung: Wirkung steigt mit der Dauer, aber nicht linear (12 min wirken pro Minute > 5× so stark wie 4 h, J Physiol 2012); 30 min helles
   Morgenlicht verschieben die innere Uhr wirksam (2015); Dauer zählt mehr als Helligkeit (2.000 vs. 8.000 lux gleich, Sleep 2011) – darum bewölkt
   nur leicht abgewertet (draußen bewölkt ≈ 10.000 lux, Büro ≈ 200 lux); am Fenster je nach Abstand nur noch ein Bruchteil. */
/* 2.67 (Pauls Wunsch): nur noch eine Aufgabe Tageslicht; Schalter ☁️ (bewölkt ×¾) und 🪟 (am Fenster ×½) gelten für den Tag und kommen an jeden
   neuen Eintrag (e.cl, e.win); beide zusammen ×⅜. Die Extra-Aufgaben aus 2.66 werden in Tageslicht übernommen (rulesV 56). */
const LIGHT_DOSE = 30, LIGHT_CL = 0.75, LIGHT_WIN = 0.5, LIGHT_EXTRA = [[/fenster/i, 0.5, "Tageslicht am Fenster", "tghLichtFe"], [/bew[öo]lkt|grau/i, 0.75, "Tageslicht bewölkt", "tghLichtBw"]];
const entryLightW = e => (e.cl ? LIGHT_CL : 1) * (e.win ? LIGHT_WIN : 1) * lightW(e.task);
const lightMainTid = () => (S.nodes.ghLicht1?.src || []).find(t => /tageslicht/i.test(S.tasks[t]?.name || "") && !isLightExtra(t)) || null;
function lightMode() { const m = S.lightMode; return m && m.d === dayStart(Date.now()) ? m : { d: dayStart(Date.now()), cl: false, win: false }; }
function lightToggle(k) { const m = Object.assign({}, lightMode()); m[k] = !m[k]; S.lightMode = m; saveState(); }
function lightTag(e) { if (e.k !== "task" || e.task !== lightMainTid()) return; const m = lightMode(); if (dayStart(e.t) !== m.d) return; if (m.cl) e.cl = 1; if (m.win) e.win = 1; }
const lightFactorTxt = m => { const f = (m.cl ? LIGHT_CL : 1) * (m.win ? LIGHT_WIN : 1); return f === 1 ? "draußen, hell: zählt voll" : `${m.cl && m.win ? "bewölkt + Fenster" : m.cl ? "bewölkt" : "am Fenster"}: zählt ${f === 0.75 ? "¾" : f === 0.5 ? "½" : "⅜"}`; };
function mergeLightTasks() {
  const main = lightMainTid(); if (!main) return;
  const extra = Object.values(S.tasks).filter(t => t.id !== main && /tageslicht/i.test(t.name || "") && LIGHT_EXTRA.some(([rx]) => rx.test(t.name || "")));
  if (!extra.length) return;
  for (const mk in LOGS) { let ch = false; for (const e of LOGS[mk]) { const x = extra.find(t => t.id === e.task); if (!x || e.k !== "task") continue;
    if (/fenster/i.test(x.name)) e.win = 1; if (/bew[öo]lkt|grau/i.test(x.name)) e.cl = 1; e.task = main; e.name = S.tasks[main].name; S.tasks[main].count = (S.tasks[main].count || 0) + (+e.a || 0); ch = true; } if (ch) saveLog(mk); }
  for (const x of extra) delete S.tasks[x.id];
}
const lightW = tid => { const nm = S.tasks[tid]?.name || ""; for (const [rx, w] of LIGHT_EXTRA) if (rx.test(nm)) return w; return 1; };
const lightExtraTids = () => Object.values(S.tasks).filter(t => /tageslicht/i.test(t.name || "") && LIGHT_EXTRA.some(([rx]) => rx.test(t.name || ""))).sort((a, b) => lightW(b.id) - lightW(a.id)).map(t => t.id);
const isLightExtra = tid => /tageslicht/i.test(S.tasks[tid]?.name || "") && lightW(tid) < 1;
/* 2.68 (Pauls Wunsch: „Bildschirm aus flexibel, man schafft nicht immer die Stunde und muss ja noch Ins Bett eintragen“):
   „Bildschirm aus“ = Zeitpunkt, ab dem Handy, TV und PC weg sind; gezählt wird bis zum letzten „Ins Bett“ derselben Nacht (12–12 Uhr).
   Kurzes Eintragen in Grind danach zählt nicht. Wert = 1 − (1 − min(1, Minuten/60))²: 60 min = 100 %, 45 = 94, 30 = 75, 15 = 44 %.
   „Ins Bett“ vor „Bildschirm aus“ = Bildschirm im Bett = 0. Ohne „Ins Bett“: bis 6 h vorläufig laufend, danach 50 %. Erneut tippen = neuer Zeitpunkt.
   Evidenz: je Stunde Bildschirm im Bett 59 % höhere Chance auf Schlafstörungen und 24 min weniger Schlaf (Frontiers in Psychiatry 2025, 45.202 Studierende);
   AASM: 30–60 min vor dem Schlafen keine Handgeräte. Einträge vor 2.68 behalten ihre alte Bedeutung (abgehakt = voll). */
const SCREEN_FULL = 60;
const screenDose = m => { const x = Math.min(1, Math.max(0, m) / SCREEN_FULL); return 1 - (1 - x) * (1 - x); };
/* 3.234: Nacht k = 12 bis 12 Uhr. Erst grob über die Zeit aussortieren (mit Reserve für die Zeitumstellung), denn nightKey und dayStart sind teuer */
const nearNight = (t, k) => t >= k + 10 * 3600e3 && t < k + 38 * 3600e3;
function screenNight(tid, k, now = Date.now()) {   // k = nightKey; liefert {off, bed, m, v} der Nacht
  const bz = S.nodes.ghBettZt?.src || []; let off = null; const beds = [];
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.k !== "task" || !nearNight(e.t, k) || !(+e.a > 0) || nightKey(e.t) !== k) continue; if (e.task === tid && (off == null || e.t > off)) off = e.t; else if (bz.includes(e.task)) beds.push(e.t); }
  if (off == null) return null;
  if (off < (S.screenStart || 0)) return { off, old: true, v: 1 };
  const after = beds.filter(t => t >= off), bed = after.length ? Math.max(...after) : null;
  if (bed != null) { const m = (bed - off) / 60000; return { off, bed, m, v: screenDose(m) }; }
  if (beds.length) return { off, bed: Math.max(...beds), inBed: true, m: 0, v: 0 };
  if (now - off < 6 * 3600e3) { const m = (now - off) / 60000; return { off, run: true, m, v: screenDose(m) }; }
  return { off, none: true, v: 0.5 };
}
function screenDays(tid, from, to, only) {   // only = nur dieser Tag wird gebraucht (3.234)
  const keys = new Set(), out = {};
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && +e.a > 0 && e.t >= from - DAY && e.t <= to && (only == null || (e.t >= only - 2 * 3600e3 && e.t < only + 38 * 3600e3))) keys.add(e.t < (S.screenStart || 0) ? dayStart(e.t) : nightKey(e.t));
  const d0 = dayStart(from); for (const k of keys) { if (k < d0 || k > to || (only != null && k !== only)) continue; const r = screenNight(tid, k, Math.min(Date.now(), to + DAY)); if (r) out[k] = r.v; else out[k] = 1; }   // alte Einträge (Tag statt Nacht) = voll
  return out;
}
/* 2.72 (Pauls Wunsch): Joggen nicht mehr als eigene Aufgabe, sondern in Zone 2 mit Icons. 🏃 Joggen (locker, zählt 1 : 1, nur Kennzeichnung)
   und 🔥 intensiv (zählt doppelt; WHO: 75–150 min intensiv ≈ 150–300 min moderat). Die Icons gelten für den nächsten Zone-2-Eintrag des Tages.
   Joggen-Einträge wurden mit 🏃 in Zone 2 übernommen (rulesV 58). */
const zoneMainTid = () => ((S.nodes.ghTraini?.srcParts || [])[1] || [])[0] || null;
function zoneMode() { const m = S.zoneMode; return m && m.d === dayStart(Date.now()) ? m : { d: dayStart(Date.now()), run: false, hi: false }; }
function zoneToggle(k) { const m = Object.assign({}, zoneMode()); m[k] = !m[k]; S.zoneMode = m; saveState(); }
function zoneTag(e) { if (e.k !== "task" || e.task !== zoneMainTid()) return; const m = zoneMode(); if (m.run) e.run = 1; if (m.hi) e.hi = 1; if (m.run || m.hi) S.zoneMode = { d: m.d, run: false, hi: false }; }
/* 3.43 (Pauls Wunsch): Harte Sätze nach Muskelgruppe. Gruppen nach Bewegungsmuster, passend zu den Kraft-Messwerten
   (Kniebeugen, Kreuzheben, Klimmzüge, Dips/Überkopfdrücken, Farmers Walk). Gewählt vor dem Abhaken, gilt für alle weiteren
   Sätze des Tages, bis du wechselst oder abwählst. 💪 Arme & Rumpf einzeln zählt ×0,5 (wie andere Übungen), die übrigen ×1.
   Ohne Wahl zählt ein Satz ×1 wie bisher. Eintrag: e.mg. */
const SET_GROUPS = [["beine", "🦵", "Beine", "Kniebeugen, Ausfallschritte, Beinpresse"], ["heben", "🏋️", "Hüfte & unterer Rücken", "Kreuzheben, Hip Thrust, Good Mornings"], ["ziehen", "🧗", "Ziehen: Rücken & Bizeps", "Klimmzüge, Rudern, Latzug"], ["druecken", "🤜", "Drücken: Brust, Schultern & Trizeps", "Bankdrücken, Dips, Überkopfdrücken"], ["tragen", "🧳", "Tragen & Ganzkörper", "Farmers Walk, Kettlebell"], ["iso", "💪", "Arme & Rumpf einzeln", "Bizeps, Trizeps, Bauch · zählt ×0,5"], ["seit", "🪽", "Schultern einzeln", "Seitheben · zählt ×0,5"]];   // 3.133: Seitheben (Pauls Wunsch) – eigene Gruppe, nicht Arme & Rumpf
const setGroup = g => SET_GROUPS.find(x => x[0] === g);
const setMainTid = () => ((S.nodes.ghTraini?.srcParts || [])[0] || [])[0] || null;
const setMgFactor = e => e && (e.mg === "iso" || e.mg === "seit") ? 0.5 : 1;
function setMode() { const m = S.setMode; return m && m.d === dayStart(Date.now()) ? m : { d: dayStart(Date.now()), g: null }; }
function setModeToggle(g) { const m = setMode(); S.setMode = { d: m.d, g: m.g === g ? null : g }; saveState(); }
function setTag(e) { if (e.k !== "task" || e.task !== setMainTid()) return; const m = setMode(); if (m.g && setGroup(m.g)) e.mg = m.g; }
/* 3.53: welche Kraft-Messwerte gerade verfallen (je Muskelgruppe, 7 Tage) */
function keepHoldLine(t = Date.now()) {
  if (S.settings.decay === false || typeof KEEP_MAP === "undefined") return "";
  const gl = keepGroupList(), ids = Object.keys(KEEP_MAP).filter(id => S.nodes[id] && S.nodes[id].decay && S.nodes[id].decay.rate > 0);
  if (!ids.length) return "";
  const open = ids.filter(id => keepNodeShare(gl, id, t) > 0);
  if (!open.length) return `Kraft gehalten ✓ (alle ${ids.length} Tests, 7 Tage)`;
  return `Kraft verfällt: ${open.map(id => { const g = setGroup(Object.keys(KEEP_MAP[id])[0]); return `${g ? g[1] + " " : ""}${KEEP_SHORT[id]} ${fmtAmt(Math.floor(keepNodeSetsAt(gl, id, t) * 10) / 10)}/${KEEP_NODE_SETS}`; }).join(" · ")}`;
}
/* 3.202 (Pauls Wunsch): Training zählt die letzten 7 Tage (heute + 6 Tage davor) statt der Kalenderwoche – kein Sprung auf 0 am Montag.
   Endet das Fenster an einem Sonntagabend, ist es genau die Kalenderwoche (Tore, Wochen-Zählungen und Rückblick bleiben so gleich). */
const rollFrom = t => dayStart(t) - 6 * DAY;
function setWeekSplit(t = Date.now()) { const z = setMainTid(), w0 = rollFrom(t), out = {}; if (z) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === z && e.t >= w0 && e.t <= t && e.mg) out[e.mg] = (out[e.mg] || 0) + (+e.a || 0);
  if (typeof kraftSetList === "function") for (const [tt, v, g] of kraftSetList()) if (tt >= w0 && tt <= t && g) out[g] = (out[g] || 0) + v;   // 3.134: Kraft-Messungen zählen in der Aufteilung mit (Pauls Hinweis: Überkopfdrücken fehlte dort)
  return out; }
function zoneWeekSplit(t = Date.now()) { const z = zoneMainTid(), w0 = rollFrom(t); let run = 0, hi = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === z && e.t >= w0 && e.t <= t) { if (e.run) run += +e.a || 0; if (e.hi) hi += +e.a || 0; } return { run, hi }; }
function mergeJogTasks() {
  const T = S.nodes.ghTraini, z = zoneMainTid(); if (!T || !z) return;
  const lymph = new Set((S.nodes.ghLymph1?.srcParts || []).flat());
  const jogs = Object.values(S.tasks).filter(t => t.id !== z && JOG_RX.test(t.name || "") && !lymph.has(t.id));
  if (!jogs.length) return;
  for (const mk in LOGS) { let ch = false; for (const e of LOGS[mk]) if (e.k === "task" && jogs.some(j => j.id === e.task)) { const sc = unitScale(S.tasks[e.task]) / unitScale(S.tasks[z]); e.task = z; e.name = S.tasks[z].name; e.a = (+e.a || 0) * sc; e.run = 1; S.tasks[z].count = (S.tasks[z].count || 0) + e.a; ch = true; } if (ch) saveLog(mk); }
  const ids = new Set(jogs.map(j => j.id));
  for (const id of ids) delete S.tasks[id];
  for (const n of Object.values(S.nodes)) { if (n.src) n.src = n.src.filter(x => !ids.has(x)); if (n.srcParts) n.srcParts = n.srcParts.map(p => p.filter(x => !ids.has(x))); }
}
const lightDose = m => { const x = Math.min(1, m / LIGHT_DOSE); return 1 - (1 - x) * (1 - x); };
/* gewertete Minuten je Tag (Haupt-Aufgabe + bewölkt + Fenster) */
function lightMinutes(tid, from, to) { const ids = new Set([tid, ...lightExtraTids()]), out = {}; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && ids.has(e.task) && +e.a > 0 && e.t >= from && e.t <= to) { const d = dayStart(e.t); out[d] = (out[d] || 0) + (+e.a) * unitScale(S.tasks[e.task]) * entryLightW(e) * curveAt(LIGHT_CURVE, hourOf(e.t)) / 100; } return out; }
function ensureLightTasks() {
  if (false) for (const [rx, w, nm, id] of LIGHT_EXTRA) if (!Object.values(S.tasks).some(t => /tageslicht/i.test(t.name || "") && rx.test(t.name || ""))) S.tasks[id] = { id, name: nm, unit: "Min", step: 15, tag: "ohne", links: [], count: 0, since: Date.now(), desc: w === 0.5 ? "Direkt am Fenster mit Blick nach draußen, am besten offen. Zählt halb." : "Draußen bei grauem, stark bewölktem Himmel. Zählt ¾." };
  const main = (S.nodes.ghLicht1?.src || []).find(t => /tageslicht/i.test(S.tasks[t]?.name || "") && !isLightExtra(t)); if (main && (S.tasks[main].step || 1) < 15) S.tasks[main].step = 15;
}
const HEALTH = [
  /* ab 1.34: Lymphe & Bewegung ist EIN Messwert. Jede Aktivität kann den Tagesbedarf allein decken, braucht dafür aber
     unterschiedlich viel. Tagesabdeckung = Summe (Menge ÷ Tagesdosis), höchstens 100 %. Wert = Ø Abdeckung pro Tag. */
  { id: "ghLymph1", name: "Lymphe & Bewegung", w: 25, desc: "Die Lymphe hat keine eigene Pumpe: Muskelarbeit und tiefe Atmung bewegen sie. Jede Aktivität allein kann den Tagesbedarf decken (20.000 Schritte, 30 min Trampolin, 60 min Atmung & Mobility, 10× Lymph-Routine oder 15 harte Sätze; Verbundübungen ×1, andere ×0,5), Kombinationen addieren sich, mehr als 100 % am Tag zählt nicht. Schnitt der letzten 90 Tage.",
    dose: { unit: "% Tagesnutzen", ref: 0, goal: 100, curve: "linear", window: 90, parts: [
      { name: "Schritte", dose: 20000, unit: "Schritte", find: /schritt/i, make: ["Schritte", "Schritte"] },
      { name: "Trampolin", dose: 30, unit: "min", find: /trampolin|rebound/i, make: ["Trampolin", "min"] },
      { name: "Atmung & Mobility", dose: 60, unit: "min", find: /mobility|dehnen|atem|atmung/i, multi: true, make: ["Atmung & Mobility", "min"] },
      { name: "Lymph-Routine", dose: 10, unit: "Mal", find: /gua ?sha|trockenb(ü|ue)rst|trocken b(ü|ue)rst|lymph|selbstmassage/i, multi: true, make: ["Lymph-Routine (Trockenbürsten, Massage)", "Mal"] },
      /* ab 1.68: Krafttraining pumpt die Lymphe aus dem arbeitenden Muskel (Szintigrafie: 3- bis 6-fach schnellerer Abtransport
         bei Muskelarbeit, Havas 1997). 15 harte Sätze = 100 % (ab 1.72, vorher 20). Ein Eintrag zählt hier UND bei Training. */
      { name: "Harte Sätze", dose: 15, unit: "Sätze", find: /^harte s(ä|ae)tze/i, alsoSets: true, note: "Verbundübungen ×1, andere ×0,5 · Kraft-Messungen zählen automatisch · zählt auch für Training" } ] } },
  { id: "ghSchlaf", name: "Schlaf", w: 25, desc: "Genug, regelmäßig und gut vorbereitet schlafen.", items: [
    { id: "ghSchDau", name: "Schlafdauer", unit: "h/Nacht", agg: "day", ref: 5, goal: 9, curve: "sleep", w: 30, find: /^schlaf(en)?\b(?!enszeit)/i, make: ["Schlafen", "h"] },
    /* ab 1.39: Einschlafzeit und Regelmäßigkeit aus der Uhrzeit des Eintrags „Ins Bett“ (Nacht = 12 Uhr bis 12 Uhr) */
    { id: "ghBettZt", name: "Einschlafzeit", unit: "% (21–23 Uhr = 100)", agg: "bed", ref: 0, goal: 100, curve: "linear", w: 20, find: /ins bett|zu bett|eingeschlafen/i, make: ["Ins Bett", "Mal"], makeId: "ghBettZt" },
    { id: "ghRegel1", name: "Regelmäßigkeit", unit: "min Streuung", agg: "bedsd", ref: 90, goal: 30, curve: "linear", w: 20, find: /ins bett|zu bett|eingeschlafen/i, make: ["Ins Bett", "Mal"], makeId: "ghBettZt" },
    { id: "ghLicht1", name: "Licht & Bildschirm", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, curve: "linear", w: 9, find: /tageslicht|bildschirm/i, not: /fenster|bew[öo]lkt|grau/i, multi: true, avgTasks: true, make: ["Tageslicht", "Mal"], timed: [[/tageslicht/i, LIGHT_CURVE], [/bildschirm/i, "screen"]] },
    /* 3.82 (Pauls Wunsch, Bryan Johnson „Blueprint“): Abstand der letzten Mahlzeit zum Schlafen. Ab 6 h = 100. Schlafenszeit aus „Ins Bett“,
       sonst So–Do 22 Uhr, Fr/Sa 23 Uhr. Tag ohne Eintrag zählt nicht (neutral), Fastentag = 100. Licht und Koffein geben je 6 Gewicht ab. */
    { id: "ghMahlz1", name: "Letzte Mahlzeit", unit: "% (ab 6 h vor dem Schlaf = 100)", agg: "meal", ref: 0, goal: 100, curve: "linear", w: 12, find: /^letzte mahlzeit|k(ü|ue)che zu/i, make: ["Letzte Mahlzeit", "Mal"], neutral: true },
    /* ab 1.43: Koffein-Grenze 14 Uhr (≈ 8,8 h vor 22:30–23 Uhr; Gardiner et al., Sleep Med Rev 2023). Eintrag „Koffein“ beim Trinken. */
    { id: "ghKoffe1", name: "Koffein-Grenze", unit: "% Tage (bis 13:30)", agg: "caf", ref: 0, goal: 100, curve: "linear", w: 9, find: /^(koffein|kaffee|espresso)/i, multi: true, make: ["Koffein", "Mal"] } ] },
  { id: "ghErnaeh", name: "Ernährung", w: 25, desc: "Viel Obst & Gemüse, genug Eiweiß und Ballaststoffe, kein Junk Food und Alkohol, dazu Nahrungsergänzung (D3, Zink, Omega-3, Bor, Magnesium, Probiotikum) sowie Wasser.", items: [
    { id: "ghEiweis", fastNeutral: true, name: "Eiweiß", unit: "g/Tag", agg: "day", ref: 40, goal: 120, curve: "concave", w: 20, find: /eiwei|protein/i, make: ["Eiweiß", "g"] },
    { id: "ghBallas", fastNeutral: true, name: "Ballaststoffe", unit: "g/Tag", agg: "day", ref: 5, goal: 30, curve: "concave", w: 15, find: /ballast/i, make: ["Ballaststoffe", "g"] },
    { id: "ghObstGe", fastNeutral: true, name: "Obst & Gemüse", unit: "Portionen/Tag", agg: "day", ref: 0, goal: 5, curve: "concave", w: 25, find: /obst|gemüse(?!saft)/i, make: ["Obst/Gemüse-Portion", "Portionen"] },
    { id: "ghWasser", name: "Wasser", unit: "L/Tag", agg: "day", ref: 0.5, goal: 3, curve: "concave", w: 5, find: /^wasser\b|^trinken/i, make: ["Wasser", "L"] },
    /* ab 1.61: Mengen statt Ja/Nein. Tageswert Essen = Süßes-Kurve × Junk-Kurve, Alkohol über die Wochensumme. Wert = ½ Essen + ½ Alkohol. */
    { id: "ghClean1", name: "Süßes, Junk Food & Alkohol", unit: "Punkte", agg: "junk", ref: 0, goal: 100, curve: "linear", w: 25, parts: [
      { name: "Süßigkeiten", unit: "g", find: /^(süßigkeiten|süßes|schokolade)\b/i, make: ["Süßigkeiten", "g", 25], hint: "Gewicht des Produkts · Getränke: Zucker × 2",
        desc: "Gewicht der Süßigkeit selbst, z. B. 1 Riegel Schokolade (1 Rippe) ≈ 5 g, 1 Tafel 100 g, 1 Keks ≈ 10 g, 1 Stück Kuchen ≈ 100 g, 1 Kugel Eis ≈ 50 g, Gummibärchen-Handvoll ≈ 25 g. Zuckergetränke: Zuckermenge × 2, also 0,33 l Cola (35 g Zucker) ≈ 70 g, 0,2 l Saft (20 g) ≈ 40 g." },
      { name: "Junk Food", unit: "Portionen", find: /^(junk ?food|fast ?food)\b/i, make: ["Junk Food", "Portionen", 0.5], step: 0.5, hint: "½ Portion ≈ 300 kcal",
        desc: "Stark verarbeitetes Essen in halben Portionen à etwa 300 kcal (1 Portion ≈ 600 kcal). ½: kleine Pommes, 6 Nuggets, 1 Currywurst ohne Pommes, ½ Pizza, 1 kleine Tüte Chips (50 g), 1 Stück Fertig-Lasagne klein, 1 Croissant mit Nutella. 1: Burger, Döner, Currywurst mit Pommes, 1 Fertiggericht, 1 große Tüte Chips (175 g). 1½: Burger-Menü mit Pommes, ganze Pizza groß. 2: Burger-Menü groß mit Nachtisch." },
      { name: "Alkohol", unit: "Gläser", find: /^alkohol\b/i, make: ["Alkohol", "Gläser", 1], hint: "1 Glas = 0,25 l Bier · 0,1 l Wein · 3 cl Schnaps",
        desc: "1 Glas = 10 g reiner Alkohol (ml × Vol-% × 0,8 ÷ 100). Bier 5 %: 0,25 l = 1, 0,33 l = 1,3, 0,5 l = 2. Wein 12 %: 0,1 l = 1, 0,2 l = 2, Flasche 0,75 l = 7. Sekt 11 %: 0,1 l = 1. Schnaps 40 %: 2 cl = 0,6, 3 cl = 1, 4 cl = 1,3. Cocktail meist 1,5–2. Radler 0,5 l ≈ 1." } ] },
    { id: "ghVitami", fastNeutral: true, name: "Nahrungsergänzung", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, curve: "linear", w: 10, find: /vitamin|zink|omega|fisch[öo]l|algen[öo]l|^bor\b|probiot|magnes|[ck]reatin/i, not: /^vitamine (morgens|abends)/i, multi: true, avgTasks: true, every: [[/vitamin ?d/i, 5]],   /* ab 1.56: D3 reicht alle 5 Tage */
      ensure: [[/omega|fisch[öo]l|algen[öo]l/i, "Omega-3", "Mal"], [/^bor\b/i, "Bor", "Mal"], [/probiot/i, "Probiotikum", "Mal"], [/magnes/i, "Magnesium", "Mal"]],   /* ab 1.55: einzelne Präparate statt „Vitamine morgens/abends“ */ make: ["Vitamine", "Mal"] } ] },
  /* ab 1.48: Haut & Haare – Wochenziele (Dermaroller 1× pro Woche Gesicht, 1× Haare). Wert = Ø Erfüllung der letzten 4 Wochen. */
  { id: "ghHautHa", name: "Haut & Haare", w: 5, desc: "Pflege mit festem Wochenrhythmus, z. B. Dermaroller einmal pro Woche. Zeilen, die du nicht mehr brauchst, entfernst du, indem du ihre Aufgabe löschst.", items: [
    { id: "ghDermGe", name: "Dermaroller Gesicht", unit: "% der Wochen", agg: "wk", per: 1, ref: 0, goal: 100, curve: "linear", w: 50, find: /dermaroller.*gesicht|gesicht.*dermaroller/i, make: ["Dermaroller Gesicht", "Mal"] },
    { id: "ghDermHa", name: "Dermaroller Haare", unit: "% der Wochen", agg: "wk", per: 1, ref: 0, goal: 100, curve: "linear", w: 50, find: /dermaroller.*(haar|kopf)|(haar|kopf).*dermaroller/i, make: ["Dermaroller Haare", "Mal"] } ] },
  /* ab 1.44: Training additiv wie Lymphe, aber pro WOCHE: harte Sätze und Zone 2 können den Wochenbedarf jeweils allein decken.
     Wochenabdeckung = Sätze ÷ 40 + Zone-2-Minuten ÷ 300 (Sätze ab 1.72 auf 40, Verbundübungen ×1, andere ×0,5), höchstens 100 %. Nutzen = 1 − (1 − Abdeckung)². Wert = Ø der letzten 4 Wochen. */
  { id: "ghTraini", name: "Training", w: 15, desc: "Der Einsatz im Training. Harte Sätze (40/Woche, Verbundübungen ×1, andere ×0,5) und Zone 2 (300 min/Woche) ergänzen sich. 100 % heißt zum Beispiel 20 Sätze und 150 min, oder 30 Sätze und 75 min – nur eines von beiden reicht nur für 50 %. Sauna oder heißes Bad zählt bis 100 min pro Woche als Zone 2 (Puls und Blutdruck wie moderates Training, aber ohne Fitnessgewinn). Was daraus an Kraft und Ausdauer wird, zeigen die Attribute Kraft und Ausdauer.",
    dose: { agg: "tdose", unit: "% Wochenbedarf", ref: 0, goal: 100, curve: "linear", parts: [
      /* ab 1.46: allgemeine Aufgabe „Harte Sätze“ statt Trainingsreiz je Muskel. 40 harte Sätze/Woche ≈ 2–3 Ganzkörper-Einheiten.
         Alte Übungs-Aufgaben mit Einheit „Sätze“ zählen mit. */
      { name: "Harte Sätze", dose: 40, unit: "Sätze", find: /^harte s(ä|ae)tze/i, make: ["Harte Sätze", "Sätze"], alsoSets: true },
      { name: "Zone 2", dose: 300, unit: "min", find: /zone ?2/i, make: ["Zone 2", "min"], also: /trampolin|rebound|jogg|dauerlauf|^laufen\b|running/i } ] } }   /* ab 1.51: Trampolin-Minuten zählen zusätzlich als Zone 2; ab 2.29 auch Joggen (eigene Aufgabe, 1 min = 1 min Zone 2) */
];
/* Talente mit „dose“ sind selbst der Messwert (hängen direkt unter Gesundheit) */
/* Form-Kurven (ab 1.37): In Gesundheit ist „ref“ der Nullpunkt (Form 0), „goal“ = Form 100.
   concave: Form = 100 × (1 − (1 − x)²), x = Anteil zwischen Null und Ziel – die ersten Schritte bringen am meisten
            (Studien: Schritte und Bewegung haben eine steile, dann flache Dosis-Wirkungs-Kurve)
   linear:  Tage pro Woche, jeder Tag zählt gleich viel
   sleep:   umgedrehtes U – unter 5 h 0, 6 h 40, 7 h 70, 7,5 h 85, 9 h 100 (Ideal), darüber fallend */
const SLEEP_CURVE = [[5, 0], [6, 40], [7, 70], [7.5, 85], [9, 100], [10, 85], [11, 70]];
/* 3.132 (Pauls Wunsch): Eiweiß nach Körpergewicht. Voll ab 1,6 g/kg (Morton 2018: darüber kein weiterer Zuwachs an Muskelmasse,
   obere Grenze des Vertrauensbereichs ≈ 2,2 g/kg; Nunes 2022 ebenso ab 1,6 g/kg). Darunter steil fallend, weil der größte Effekt zwischen 1 und 1,6 g/kg liegt.
   0,4 g/kg 0 · 0,8 g/kg 35 (Bedarf ohne Sport) · 1,0 g/kg 55 · 1,2 g/kg 72 · 1,4 g/kg 87 · 1,6 g/kg 100. Bei 80 kg: 64 g 35 · 70 g 43 · 90 g 66 · 128 g 100. */
const PROT = { kg: [[0.4, 0], [0.8, 35], [1, 55], [1.2, 72], [1.4, 87], [1.6, 100]], opt: 1.6, max: 2.2 };
const bodyW = () => (typeof S !== "undefined" && S && S.settings && +S.settings.weight > 30) ? +S.settings.weight : 80;
const protPts = gkg => { const c = PROT.kg; if (gkg <= c[0][0]) return 0; for (let k = 1; k < c.length; k++) if (gkg <= c[k][0]) return c[k - 1][1] + (c[k][1] - c[k - 1][1]) * (gkg - c[k - 1][0]) / (c[k][0] - c[k - 1][0]); return 100; };
const protGkg = L => { const c = PROT.kg; if (L <= 0) return c[0][0]; for (let k = 1; k < c.length; k++) if (L <= c[k][1]) return c[k - 1][0] + (c[k][0] - c[k - 1][0]) * (L - c[k - 1][1]) / (c[k][1] - c[k - 1][1]); return PROT.opt; };
function healthForm(it, v) {
  if (v == null || v === "" || !isFinite(+v)) return it.agg === "bedsd" ? 50 : 0; v = +v;   // Regelmäßigkeit braucht 3 Nächte, bis dahin 50 (1.58)
  if (it.curve === "pkg") return protPts(v / bodyW());   // 3.132 Eiweiß nach g/kg
  if (it.curve === "sleep") { const c = SLEEP_CURVE; if (v <= c[0][0]) return 0; for (let k = 1; k < c.length; k++) if (v <= c[k][0]) return c[k - 1][1] + (c[k][1] - c[k - 1][1]) * (v - c[k - 1][0]) / (c[k][0] - c[k - 1][0]); return c[c.length - 1][1]; }
  const x = clamp((v - it.ref) / (it.goal - it.ref), 0, 1);
  return 100 * (it.curve === "concave" ? 1 - (1 - x) * (1 - x) : x);
}
const HEALTH_ITEMS = HEALTH.flatMap(t => t.dose ? [Object.assign({ id: t.id, name: t.name, talent: HEALTH_ATTR, agg: "dose" }, t.dose)] : t.items.map(i => Object.assign({ talent: t.id }, i)));
const HEALTH_OBSOLETE = ["ghSchrit", "ghTrampo", "ghAtemMo", "ghLymRou", "ghKopfPf", "ghKopf01", "ghZaehne", "ghSchZei", "ghReiz01", "ghZone21"];   // Lymph-Einzelwerte bis 1.33, Kopf & Pflege bis 1.37
const healthItem = id => HEALTH_ITEMS.find(i => i.id === id);
{ const pit = healthItem("ghEiweis"); if (pit) { pit.curve = "pkg"; Object.defineProperty(pit, "goal", { get: () => Math.round(PROT.opt * bodyW()) }); Object.defineProperty(pit, "ref", { get: () => Math.round(PROT.kg[0][0] * bodyW()) }); } }   // 3.132
/* 2.63: Gesundheits-Zeile und Aufgabe sind gekoppelt. Wird die letzte Aufgabe einer Zeile gelöscht, ist die Zeile aus (S.hoff):
   Knoten weg, zählt nicht mehr zur Form, wird bei Updates nicht neu angelegt. „Wieder aufnehmen“ legt Zeile und Aufgabe neu an. */
const hOff = id => !!(S && S.hoff && S.hoff[id]);
/* 2.64: Creatin (Pauls Wunsch, einfach gewichtet wie jedes andere Mittel). Evidenz: mit Krafttraining mehr Kraft in Grundübungen
   (Meta-Analyse Nutrients 2025: Kniebeuge +5,6 kg, Bankdrücken +1,4 kg gegenüber Placebo), Gedächtnis leicht (Front Nutr 2024, mittlere Sicherheit),
   sicher und gut verträglich (ISSN 2017), 3–5 g täglich. Die Kraftwirkung zeigt sich über die Krafttests, darum hier keine Extra-Gewichtung. */
function ensureCreatin() {
  if (hOff("ghVitami") || !S.nodes.ghVitami) return null;
  let t = Object.values(S.tasks).find(x => /[ck]reatin/i.test(x.name || ""));
  if (!t) { t = S.tasks.tghCreatin = { id: "tghCreatin", name: "Creatin", unit: "Mal", tag: "ohne", links: [], count: 0, since: Date.now(), desc: "5 g täglich, auch an trainingsfreien Tagen. Mit Wasser, Zeitpunkt egal." }; }
  const src = S.nodes.ghVitami.src = S.nodes.ghVitami.src || [];
  if (!t.since && !t.count) t.since = Date.now();
  if (!src.includes(t.id)) src.push(t.id);
  return t.id;
}
const hRowItem = id => { const i = healthItem(id); return i && i.talent !== HEALTH_ATTR ? i : null; };   // Zeilen in Talenten, nicht die Dosis-Talente selbst
function healthRowsOfTask(tid) { return HEALTH_ITEMS.filter(i => hRowItem(i.id) && !hOff(i.id) && (S.nodes[i.id]?.src || []).includes(tid) && !(S.nodes[i.id].src || []).some(x => x !== tid && S.tasks[x])); }
function healthOffRow(id) { (S.hoff = S.hoff || {})[id] = 1; delete S.nodes[id]; if (S.best) delete S.best[id]; }
const hOffLineHtml = tid => HEALTH_ITEMS.filter(x => x.talent === tid && hOff(x.id)).map(x => `<div class="small muted">Entfernt: ${esc(x.name)} · <button class="link small" data-act="hon" data-id="${esc(x.id)}">wieder aufnehmen</button></div>`).join("");
function healthOnRow(id) { if (S.hoff) delete S.hoff[id]; ensureHealthNodes(); touch(); saveState(); }
LOCKS[HEALTH_ATTR] = Object.fromEntries(HEALTH.map(t => [t.id, t.w]));
for (const t of HEALTH) if (!t.dose) LOCKS[t.id] = Object.fromEntries(t.items.map(i => [i.id, i.w]));
FROZEN.push(HEALTH_ATTR);

/* Betrachteter Zeitraum in Tagen: 28, bei jüngerem Verlauf seit dem ersten Eintrag, mindestens 7 */
/* Kalendertage inkl. heute: 28 (Lymphe & Bewegung 90, ab 1.34), bei jüngerem Verlauf seit dem ersten Eintrag, mindestens 7. Zeitraum beginnt um 0 Uhr. */
/* ========== Süßes, Junk Food & Alkohol (ab 1.61) ==========
   Süßigkeiten in g (Produktgewicht, Schokolade ≈ 50 % Zucker). WHO: freier Zucker < 10 % der Energie, besser < 5 % (≈ 25 g/Tag).
   Keine Schwelle (Karies log-linear auch unter 5 %): 5 g 98 · 10 g 95 · 25 g 88 · 50 g (≈ 25 g Zucker) 70 · 100 g 35 · 150 g 10 · ab 200 g 0.
   Junk Food in Portionen (Fast-Food-Mahlzeit, Pizza, Chips-Tüte, Fertiggericht). Hoch verarbeitete Lebensmittel: linearer Zusammenhang
   mit der Sterblichkeit (≈ +10 % je 10 % Anteil an der Energie) → ab 1.65 pro kcal etwas milder als Süßes (das meist zusätzlich gegessen wird): ½ 78 · 1 50 · 1½ 30 · 2 15 · ab 3 0.
   Alkohol in Standardgläsern à 10 g (0,25 l Bier, 0,1 l Wein, 3 cl Schnaps) pro WOCHE (Kanada 2023: 0 kein Risiko, ≤ 2 Drinks à 13,5 g
   gering, 3–6 mittel, ab 7 steigend): 0 = 100 · 1 = 85 · 3 = 65 · 5 = 45 · 8 = 25 · 10 = 10 · ab 14 = 0.
   Tag ganz ohne Eintrag in der App = 50 (wie bei Koffein). Laufende Woche zählt beim Alkohol sofort mit. */
const SWEET_CURVE = [[0, 100], [5, 98], [10, 95], [25, 88], [50, 70], [100, 35], [150, 10], [200, 0]]   /* ab 1.62: kein Freibetrag mehr, sanfter Abfall ab dem ersten Gramm */, JUNK_CURVE = [[0, 100], [0.5, 78], [1, 50], [1.5, 30], [2, 15], [3, 0]], ALC_CURVE = [[0, 100], [1, 85], [3, 65], [5, 45], [8, 25], [10, 10], [14, 0]];
const curveAt = (c, x) => { if (x <= c[0][0]) return c[0][1]; for (let k = 1; k < c.length; k++) if (x <= c[k][0]) return c[k - 1][1] + (c[k][1] - c[k - 1][1]) * (x - c[k - 1][0]) / (c[k][0] - c[k - 1][0]); return c[c.length - 1][1]; };
const junkPart = (n, k) => ((n && n.srcParts) || [])[k] || [];
const junkDay = (n, d0, end) => curveAt(SWEET_CURVE, todaySumUntil(junkPart(n, 0), d0, end)) * curveAt(JUNK_CURVE, todaySumUntil(junkPart(n, 1), d0, end)) / 100;
function todaySumUntil(tids, d0, end = d0 + DAY - 1) { let s = 0; if (!tids.length) return s; const es = logsIn(d0, end); for (const tid of tids) { const f = unitScale(S.tasks[tid]); for (const e of es) if (e.k === "task" && e.task === tid) s += (+e.a || 0) * f; } return s; }
const alcWeek = (n, k, now) => { const ws = weekStart(now) - k * 7 * DAY; return todaySumUntil(junkPart(n, 2), ws, k === 0 ? now : ws + 7 * DAY - 1); };
function junkStats(n, now = Date.now()) {
  const N = healthDays(now), from = healthFrom(now, N), act = new Set(); for (const mk in LOGS) for (const e of LOGS[mk]) if (!e.his && !e.tilg && !(e.eq && e.eq.auto) && !e.energy) act.add(dayStart(e.t));
  let fs = 0; for (let j = 0; j < N; j++) { const d = from + j * DAY + 3 * 3600e3, d0 = dayStart(d); fs += act.has(d0) ? junkDay(n, d0, Math.min(now, d0 + DAY - 1)) : 50; }
  const food = fs / N, f = firstEntry(healthSrc()), ws = weekStart(now), wk = [0, 1, 2, 3].filter(k => k === 0 || ws - k * 7 * DAY + 7 * DAY - 1 >= f);
  const alc = wk.reduce((a, k) => a + curveAt(ALC_CURVE, alcWeek(n, k, now)), 0) / wk.length;
  return { food, alc, value: (food + alc) / 2, today: junkDay(n, dayStart(now), now), week: alcWeek(n, 0, now) };
}
/* Wochen-Schnitt über 4 Wochen, aber nur Wochen seit dem ersten Gesundheits-Eintrag (ab 1.60).
   Die laufende Woche zählt, sobald sie besser ist als die 5. Woche zurück. */
function weekAvg(now, val) { const ws = weekStart(now), end = k => ws - k * 7 * DAY + 7 * DAY - 1, f = firstEntry(healthSrc()); if (f === Infinity) return 0;
  const past = [1, 2, 3].filter(k => end(k) >= f).map(val), cur = end(4) >= f ? Math.max(val(0), val(4)) : val(0);
  return (past.reduce((a, b) => a + b, 0) + cur) / (past.length + 1); }
/* Zeitraum ab dem ersten Gesundheits-Eintrag (ab 1.60, vorher ab dem ältesten Eintrag überhaupt, min. 7 Tage).
   Der heutige Tag zählt erst mit, sobald heute etwas für Gesundheit eingetragen ist. */
function healthToday(now) { const t0 = dayStart(now), src = new Set(healthSrc()); for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && !e.his && src.has(e.task) && e.t >= t0 && e.t <= now) return true; return false; }
function healthDays(now, max = 28) { const f = firstEntry(healthSrc()); if (f === Infinity) return 1; const past = Math.max(0, Math.round((dayStart(now) - dayStart(f)) / DAY)); return Math.max(1, Math.min(max, past + (healthToday(now) ? 1 : 0))); }
/* Fehlende Einträge bei Schlaf und Koffein (ab 1.57): nicht 0, sondern eine mittelmäßige Annahme mit Form 50 –
   Nacht ohne Schlafeintrag ≈ 6,3 h, ohne „Ins Bett“ = 0 Uhr, Tag ohne jeden Eintrag in der App ≈ Koffein 15:40 Uhr.
   Der Zeitraum beginnt erst mit dem ersten eigenen Eintrag. */
const MISS = { sleep: 6 + 1 / 3, bed: 24, caf: 15.7 };
function firstEntry(src) { let f = Infinity; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && !e.his && (!src || src.includes(e.task)) && e.t < f) f = e.t; return f; }
const healthSrc = () => [...new Set(HEALTH_ITEMS.flatMap(i => S.nodes[i.id]?.src || []))];   // Koffein-Zeitraum ab erstem Gesundheits-Eintrag (1.58)
const sinceDays = (first, now, max = 28) => first === Infinity ? 0 : Math.max(1, Math.min(max, Math.round((dayStart(now) - dayStart(first)) / DAY) + 1));
const healthFrom = (now, days) => (healthToday(now) ? dayStart(now) : dayStart(now) - DAY) - (days - 1) * DAY;
/* Sätze (ab 1.72): Verbundübungen zählen ×1, Isolationsübungen ×0,5. Die allgemeine Aufgabe „Harte Sätze“ zählt ×1
   (dort rechnest du selbst: Isolationssätze halb). */
const COMPOUND_RX = /kniebeug|squat|kreuzheb|deadlift|beinpresse|bankdr|brustpresse|schulterdr|\bohp\b|overhead|rudern|\brow|klimmzug|latzug|pull ?-?up|chin ?-?up|dips|liegest(ü|ue)tz|push ?-?up|ausfallschritt|lunge|hip ?thrust|split squat|springen|sprung|clean|snatch|thruster|burpee/i;
const setFactor = t => !t || !SET_UNIT_RX.test(t.unit || "") || /^harte s(ä|ae)tze/i.test(t.name || "") || COMPOUND_RX.test(t.name || "") ? 1 : 0.5;
const unitScale = t => (/tsd|1\.?000|\bk\b/i.test(t?.unit || "") ? 1000 : 1) * setFactor(t);   // z. B. Schritte in „Tsd.“
/* Menge je Tag (Tagesbeginn → Summe) für eine Aufgabe im Zeitraum */
/* Einnahme-Intervall einer Aufgabe in Tagen (ab 1.56), z. B. Vitamin D3 alle 5 Tage */
/* Aufgaben, die nach Uhrzeit zählen (Tageslicht): je Tag der beste Eintrag, Anteil 0–1 */
function timedOf(it, tid) { const nm = S.tasks[tid]?.name || ""; for (const [rx, c] of (it && it.timed) || []) if (rx.test(nm)) return c; return null; }
const hourOf = t => (t - dayStart(t)) / 3600e3;
function timedDays(it, tid, from, to, only) { if (it && it.id === "ghLicht1" && timedOf(it, tid) === "screen") return screenDays(tid, from, to, only);   // Bildschirm aus (2.68)
  if (it && it.id === "ghLicht1") { const m = lightMinutes(tid, from, to), o = {}; for (const d in m) o[d] = lightDose(m[d]); return o; }   // Tageslicht als Dosis (2.66)
  const c = timedOf(it, tid), out = {}; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && +e.a > 0 && e.t >= from && e.t <= to) { const d = dayStart(e.t), v = curveAt(c, hourOf(e.t)) / 100; if (!(out[d] >= v)) out[d] = v; } return out; }
const timedSum = (it, tid, from, to) => Object.values(timedDays(it, tid, from, to)).reduce((a, b) => a + b, 0);
function everyOf(it, tid) { const nm = S.tasks[tid]?.name || ""; for (const [rx, k] of (it && it.every) || []) if (rx.test(nm)) return k; return 1; }
/* noch gedeckte Tage ab heute (0 = heute fällig) */
function coverLeft(it, tid, t0) { const k = everyOf(it, tid); if (k <= 1) return 0; let last = null; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && +e.a > 0 && e.t < t0 + DAY && e.t >= t0 - (k - 1) * DAY && (last == null || e.t > last)) last = e.t; return last == null ? 0 : k - Math.round((t0 - dayStart(last)) / DAY); }
function taskDays(tid, from, to) { const out = {}, t = S.tasks[tid], f = unitScale(t); for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && e.t >= from && e.t <= to) { const d = dayStart(e.t); out[d] = (out[d] || 0) + (+e.a || 0) * f; } return out; }
/* Schlaf in Minuten erfasst → Stunden */
const sleepFix = (it, t, v) => it.id === "ghSchDau" && /^min/i.test(t?.unit || "") ? v / 60 : v;
function healthValue(id, now = Date.now()) {
  const it = healthItem(id), n = S.nodes[id]; if (!it) return null;
  if (it.agg === "train") return trainAvg(now) * 100;
  if (it.agg === "bed" || it.agg === "bedsd") { const b = bedStats(n, now); return it.agg === "bed" ? b.score : b.sd; }
  if (it.agg === "junk") return junkStats(n, now).value;
  if (it.agg === "meal") return mealValue(now);
  if (it.agg === "caf") { const N = sinceDays(firstEntry(healthSrc()), now); if (!N) return null; const act = new Set(); for (const mk in LOGS) for (const e of LOGS[mk]) if (!e.his && !e.tilg && !(e.eq && e.eq.auto) && !e.energy) act.add(dayStart(e.t));
    let s = 0, c = 0; for (let j = 0; j < N; j++) { const d = dayStart(now) - j * DAY; if (j === 0 && !act.has(d)) continue; s += act.has(d) ? cafScore(cafEff(n, d)) : cafScore(MISS.caf); c++; } return c ? s / c : null; }   // Tag ohne Eintrag in der App = etwas Koffein am Nachmittag
  const days = healthDays(now, it.window || 28), from = healthFrom(now, days), src = (n && n.src) || [];
  if (it.agg === "tdose") return trainDoseAvg(n, now) * 100;
  if (it.id === "ghSchDau") { const N = sinceDays(firstEntry(src), now); if (!N) return null; let s = 0, c = 0;
    const m = {}; for (const tid of src) { const t = S.tasks[tid], x = taskDays(tid, dayStart(now) - (N - 1) * DAY, now); for (const d in x) m[d] = (m[d] || 0) + sleepFix(it, t, x[d]); }
    for (let j = 1; j < N; j++) { const d = dayStart(now) - j * DAY; s += m[d] || MISS.sleep; c++; }   // Nacht ohne Eintrag ≈ 6,3 h (Form 50)
    /* Letzte Nacht (heute eingetragen, ab 1.97): zählt erst, wenn sie über dem Schnitt der anderen Nächte liegt.
       So zieht der erste 1,5-h-Eintrag keine XP ab; jeder weitere Eintrag darüber bringt XP. Ab Mitternacht zählt der echte Wert. */
    const d0 = dayStart(now); if (m[d0]) { const avg = c ? s / c : MISS.sleep; s += Math.max(m[d0], avg); c++; }
    return c ? s / c : null; }
  if (it.agg === "wk") return careAvg(src, it.per, now) * 100;
  if (it.agg === "dose") { const cov = doseDays(it, n, from, now); let s = 0; for (const d in cov) s += doseUse(cov[d]); return s / days * 100; }   // 3.84: Tagesnutzen linear bis 200 %   // Tagesnutzen: halbe Dosis = 75 %
  if (it.agg === "day" || it.agg === "week") {
    const fz = it.fastNeutral && typeof fastDaySet === "function" ? fastDaySet(from, Math.min(now, from + days * DAY - 1)) : null;   // Fastentage ruhen (2.45)
    const pz = it.fastNeutral && typeof fastPartSet === "function" ? fastPartSet(from, Math.min(now, from + days * DAY - 1)) : null;   // Teil-Fastentage (3.05): nur wenn das Ziel nicht erreicht ist
    const dv = {}; for (const tid of src) { const t = S.tasks[tid], m = taskDays(tid, from, now); for (const d in m) { if (fz && fz.has(+d)) continue; dv[d] = (dv[d] || 0) + sleepFix(it, t, m[d]); } }
    let sum = 0, px = 0; if (pz) for (const d of pz) if (!(fz && fz.has(d)) && (dv[d] || 0) < (it.agg === "day" ? it.goal : 0) - 1e-9) { px++; delete dv[d]; }
    for (const d in dv) sum += dv[d];
    const dd = Math.max(1, days - (fz ? fz.size : 0) - px);
    return it.agg === "day" ? sum / dd : sum / (dd / 7);
  }
  /* Tage pro Woche: bei avgTasks Schnitt der Aufgaben, sonst Tage mit irgendeiner der Aufgaben. Mit Intervall (every) deckt eine Einnahme k Tage */
  const hit = tid => { const t = S.tasks[tid], k = everyOf(it, tid), m = taskDays(tid, from - (k - 1) * DAY, now), set = new Set(); for (const d in m) { const g = dailyTarget(t, +d); if (m[d] >= (g != null ? g : 1e-9) - 1e-9 && m[d] > 0) for (let i = 0; i < k; i++) { const x = dayStart(+d + i * DAY + 3 * 3600e3); if (x >= dayStart(from) && x <= now) set.add(String(x)); } } return set; };
  /* Schnitt der Aufgaben. Fastentage ruhen, wenn nichts genommen (2.45). Neue Aufgaben (t.since, 2.64) zählen erst ab dem Tag, an dem sie dazukamen,
     sonst drückt z. B. ein neu aufgenommenes Mittel die Zeile rückwirkend für Wochen. */
  if (it.avgTasks && src.length) {
    const f0 = dayStart(from), fz0 = it.fastNeutral && typeof fastDaySet === "function" ? fastDaySet(from, Math.min(now, from + days * DAY - 1)) : null;
    const fz = fz0 && typeof fastPartSet === "function" ? new Set([...fz0, ...fastPartSet(from, Math.min(now, from + days * DAY - 1))]) : fz0;   // 3.05: an Teil-Fastentagen ruht nicht Genommenes ebenso
    let s = 0, n = 0;
    for (const tid of src) {
      const sc = S.tasks[tid]?.since, d0 = sc ? Math.max(f0, dayStart(sc)) : f0, dd = days - Math.max(0, Math.round((d0 - f0) / DAY));
      if (dd <= 0) continue;
      if (timedOf(it, tid)) { s += timedSum(it, tid, Math.max(from, d0), now) / (dd / 7); n++; continue; }
      const h = hit(tid); let cnt = 0, miss = 0; for (const d of h) if (+d >= d0) cnt++;
      if (fz) for (const d of fz) if (+d >= d0 && !h.has(String(d))) miss++;
      s += cnt / (Math.max(1, dd - miss) / 7); n++;
    }
    return n ? s / n : 0;
  }
  const all = new Set(); for (const tid of src) for (const d of hit(tid)) all.add(d);
  return all.size / (days / 7);
}
/* Tagesabdeckung je Tag: Summe (Menge ÷ Tagesdosis) über alle Teile. „skip“ = Eintrag, der nicht mitzählt.
   3.59 (Pauls Wunsch: Tage mit 125 % bei Lymphe & Bewegung sollen zählen): bis 125 % (DOSE_MAX); der Teil über 100 % zählt halb (doseEff) –
   für Gold (125 % = 11,25 statt 10 Gold) und den Messwert (Tagesnutzen bis 112,5 %). Tagesziele (Perfekter Tag, Turnier-Tageswertung) bleiben bei 100 %. */
/* 3.84 (Pauls Wunsch: Lymphe soll noch langsamer wachsen): Tagesabdeckung bis 200 %. Tagesnutzen = Abdeckung ÷ 2 (linear) – das Level,
   das bisher mit 100 % erreichbar war, gibt es jetzt erst mit 200 % (100 % = 50, 150 % = 75, 200 % = 100; vorher 50 % = 75, 100 % = 100).
   Gold und XP wie bisher: bis 100 % voll, darüber halb (200 % = 30 statt 20 Gold). Tagesziele bleiben bei 100 % erfüllt. */
const DOSE_MAX = 2, doseEff = c => Math.min(1, c) + 0.5 * Math.max(0, Math.min(DOSE_MAX, c) - 1), doseUse = c => Math.min(DOSE_MAX, Math.max(0, c)) / DOSE_MAX;
/* 3.234: Einträge eines Zeitraums einmal heraussuchen (gleiche Reihenfolge), statt für jede Aufgabe den ganzen Verlauf zu lesen */
function logsIn(from, to) { const out = []; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.t >= from && e.t <= to) out.push(e); return out; }
function doseDays(it, n, from, to, skip) {
  const raw = {}, parts = (n && n.srcParts) || [], es = logsIn(from, to);
  it.parts.forEach((p, k) => { for (const tid of parts[k] || []) { const t = S.tasks[tid], f = unitScale(t);
    for (const e of es) if (e !== skip && e.k === "task" && e.task === tid) { const d = dayStart(e.t); raw[d] = (raw[d] || 0) + (+e.a || 0) * f / p.dose; } } });
  it.parts.forEach(p => { if (p.alsoSets && typeof kraftSetList === "function") for (const [t, v] of kraftSetList()) if (t >= from && t <= to) { const d = dayStart(t); raw[d] = (raw[d] || 0) + v / p.dose; } });   // 3.87: Kraft-Messungen = harte Sätze
  for (const d in raw) raw[d] = Math.min(DOSE_MAX, raw[d]); return raw;
}
/* Einschlafzeit (ab 1.39). Studie UK Biobank (Nikbakhtian 2021, 88.026 Personen): geringstes Herz-Kreislauf-Risiko bei Einschlafen
   22–23 Uhr; 23–24 Uhr +12 %, ab Mitternacht +25 %, vor 22 Uhr +24 % (bei frühem Einschlafen sind Vorerkrankungen als Ursache
   wahrscheinlicher, darum hier milder). Regelmäßigkeit sagt Sterblichkeit sogar besser voraus als Schlafdauer (Windred 2024).
   2.30 (Pauls Einwand, 11.12.2026): früh ist kaum schlechter. SHHS/MrOS (J Clin Sleep Med 2024): ≤ 22 Uhr nur in einer von zwei
   Kohorten erhöht (1,23 vs. 1,08 n. s.), nach Mitternacht in beiden; Lok et al. (Eur J Intern Med 2025, UK Biobank 73.888): später
   Schlaf schadet bei jedem Chronotyp, früh schlafen wird empfohlen. Darum 21–23 Uhr = 100, davor nur sanft fallend. */
const BED_CURVE = [[19, 40], [20, 70], [20.5, 85], [21, 100], [23, 100], [23.5, 75], [24, 50], [25, 20], [26, 0]];
const BED_OK = [21, 23];   // volles Fenster (Abzeichen, Texte)
const nightKey = t => dayStart(t - 12 * 3600e3);                       // Nacht von 12 bis 12 Uhr
const bedHours = t => (t - nightKey(t)) / 3600e3;                         // 22:30 → 22,5; 0:30 → 24,5
function bedScore(h) { const c = BED_CURVE; if (h <= c[0][0]) return c[0][1]; for (let k = 1; k < c.length; k++) if (h <= c[k][0]) return c[k - 1][1] + (c[k][1] - c[k - 1][1]) * (h - c[k - 1][0]) / (c[k][0] - c[k - 1][0]); return 0; }
const fmtClock = h => { const m = Math.round((h % 24) * 60); return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
function bedStats(n, now) {
  const src = (n && n.src) || [], N = Math.max(1, sinceDays(firstEntry(src), now)), last = {};   // ab 1.57: Zeitraum ab erstem Eintrag
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && src.includes(e.task)) { const k = nightKey(e.t); if (!last[k] || e.t > last[k]) last[k] = e.t; }
  const tonight = nightKey(now), keys = [];
  for (let j = 1; j <= N; j++) keys.push(tonight - j * DAY);
  if (last[tonight]) { keys.pop(); keys.unshift(tonight); }          // heute schon eingetragen: zählt statt der ältesten Nacht
  const hs = keys.filter(k => last[k]).map(k => bedHours(last[k]));
  const score = keys.reduce((s, k) => s + (last[k] ? bedScore(bedHours(last[k])) : bedScore(MISS.bed)), 0) / N;   // Nacht ohne Eintrag = 0 Uhr (50)
  const avg = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : null;
  const sd = hs.length >= 3 ? Math.sqrt(hs.reduce((a, h) => a + (h - avg) * (h - avg), 0) / hs.length) * 60 : null;
  return { score, sd, avg, nights: N, logged: hs.length };
}
/* Koffein (ab 1.43): Tageswert nach dem letzten Koffein des Tages. Kein Koffein = 100.
   bis 14 Uhr 100 · 15 Uhr 70 · 16 Uhr 40 · 17 Uhr 15 · ab 18 Uhr 0 */
/* ab 1.67: Grenze 13:30 (8,8 h vor 22:30), danach sanfter Abfall. Die Menge verschiebt die Uhrzeit: je Verdopplung der Dosis 4,4 h
   früher nötig (Kaffee ≈ 100 mg 8,8 h, Pre-Workout ≈ 200 mg 13,2 h; Gardiner 2023). Menge 1 = Tasse Kaffee. Gewertet wird die
   „wirksame Uhrzeit“ = Uhrzeit + 4,4 × log2(Menge), der späteste Eintrag des Tages zählt.
   bis 13:30 100 · 14:30 80 · 15:30 55 · 16:30 30 · 17:30 10 · ab 18:30 0 */
const CAF_CURVE = [[13.5, 100], [14.5, 80], [15.5, 55], [16.5, 30], [17.5, 10], [18.5, 0]];
/* 2.69 (Pauls Wunsch: Schnellauswahl mit Icons Cola, kleiner Kaffee, Energy Drink). Mengen nach BfR, 1 = Tasse Filterkaffee (200 ml ≈ 90 mg):
   Cola-Dose 330 ml ≈ 35 mg → 0,35 · kleiner Kaffee ≈ 55–60 mg → 0,6 · Energy-Dose 250 ml ≈ 80 mg und Espresso 60 ml ≈ 80 mg → 0,8 · schwarzer Tee ≈ 45 mg → 0,5.
   Volle Punkte bis: Cola 20:10 · kleiner Kaffee 16:45 · Espresso/Energy 250 ml 14:55 · Kaffee 13:30 · Pauls Energy Drink 150 mg und großer Kaffee 10:55 · Pre-Workout 9:05. */
const CAF_DOSES = [[0.35, "Cola"], [0.5, "Schwarzer Tee"], [0.6, "Kleiner Kaffee"], [0.8, "Espresso, Energy 250 ml"], [1, "Kaffee"], [1.5, "Energy Drink 150 mg, großer Kaffee"], [2, "Pre-Workout"]];
const CAF_QUICK = [["🥤", 0.35, "Cola"], ["☕", 0.6, "Kleiner Kaffee"], ["⚡", 1.5, "Energy Drink (150 mg)"]];   // 2.70: Pauls Energy Drink hat 150 mg
const cafLabel = a => { let best = null; for (const [v, l] of CAF_DOSES) if (best == null || Math.abs(v - a) < Math.abs(best[0] - a)) best = [v, l]; return best && Math.abs(best[0] - a) < 0.06 ? best[1] : null; };
const cafUntil = a => { const h = Math.round((CAF_CURVE[0][0] - cafShift(a)) * 12) / 12, hh = Math.floor(h), mm = Math.round((h - hh) * 60); return `${hh}:${String(mm).padStart(2, "0")}`; };
const cafShift = a => 4.4 * Math.log2(Math.max(0.25, +a || 1));
/* 3.11 (Pauls Meldung: mehrere Kaffees hintereinander blieben bei 100): Koffein wird jetzt aufsummiert. Bis 3.10 zählte nur der späteste
   Eintrag für sich (6 kleine Kaffees um 14:29 = einer). Jetzt mit derselben Halbwertszeit (4,4 h), die schon in der Mengen-Regel steckt:
   Restkoffein am Abend = Σ Menge × 2^(−(Abend − Uhrzeit)/4,4) → „wirksame Uhrzeit“ = 4,4 × log2(Σ Menge × 2^(Uhrzeit/4,4)).
   Für einen einzelnen Eintrag genau wie bisher (Uhrzeit + 4,4 × log2 Menge). extra = [Stunde, Menge] für eine Vorschau. */
const CAF_HL = 4.4;
function cafSum(n, d0, extra) { let s = 0; for (const e of LOGS[monthKey(d0)] || []) if (e.k === "task" && (n?.src || []).includes(e.task) && e.t >= d0 && e.t < d0 + DAY) s += (+e.a > 0 ? +e.a : 1) * Math.pow(2, (e.t - d0) / 3600e3 / CAF_HL); if (extra) s += (+extra[1] > 0 ? +extra[1] : 1) * Math.pow(2, extra[0] / CAF_HL); return s; }
function cafEff(n, d0, extra) { const s = cafSum(n, d0, extra); return s > 0 ? CAF_HL * Math.log2(s) : null; }
/* Späteste Uhrzeit heute, zu der Menge a noch volle Punkte lässt (mit dem, was heute schon getrunken wurde); null = schon über der Grenze */
function cafUntilToday(n, d0, a) { const L = Math.pow(2, CAF_CURVE[0][0] / CAF_HL) - cafSum(n, d0); if (L <= 0) return null; const h = CAF_HL * Math.log2(L / (+a > 0 ? +a : 1)); return h; }
const cafHm = h => { if (h == null) return "–"; if (h < 0) return "nicht mehr"; const x = Math.round(h * 12) / 12, hh = Math.floor(x), mm = Math.round((x - hh) * 60); return `${hh}:${String(mm).padStart(2, "0")}`; };
function cafScore(h) { if (h == null) return 100; const c = CAF_CURVE; if (h <= c[0][0]) return 100; for (let k = 1; k < c.length; k++) if (h <= c[k][0]) return c[k - 1][1] + (c[k][1] - c[k - 1][1]) * (h - c[k - 1][0]) / (c[k][0] - c[k - 1][0]); return 0; }
/* ---------- Letzte Mahlzeit (3.82) ---------- */
const MEAL_CURVE = [[1, 0], [2, 40], [3, 60], [4, 75], [5, 88], [6, 100]];
const mealScore = g => { const c = MEAL_CURVE; if (g == null) return null; if (g <= c[0][0]) return 0; for (let k = 1; k < c.length; k++) if (g <= c[k][0]) return c[k - 1][1] + (c[k][1] - c[k - 1][1]) * (g - c[k - 1][0]) / (c[k][0] - c[k - 1][0]); return 100; };
const mealDefBed = d0 => { const w = new Date(d0).getDay(); return w === 5 || w === 6 ? 23 : 22; };   // Pauls Zeiten: Woche 22 Uhr, Fr/Sa 23 Uhr
function mealBed(d0) { const bz = S.nodes.ghBettZt; let last = null; if (bz) for (const mk of [monthKey(d0), monthKey(d0 + DAY)]) for (const e of LOGS[mk] || []) if (e.k === "task" && (bz.src || []).includes(e.task) && nightKey(e.t) === d0 && (!last || e.t > last)) last = e.t; return last ? { h: bedHours(last), real: true } : { h: mealDefBed(d0), real: false }; }
function mealLast(d0) { const n = S.nodes.ghMahlz1; let last = null; if (n) for (const mk of [monthKey(d0), monthKey(d0 + DAY)]) for (const e of LOGS[mk] || []) if (e.k === "task" && (n.src || []).includes(e.task) && e.t >= d0 + 5 * 3600e3 && e.t < d0 + 29 * 3600e3 && (!last || e.t > last)) last = e.t; return last == null ? null : (last - d0) / 3600e3; }
/* Tageswert 0–100 für den Abend d0, null = kein Eintrag (neutral); Fastentag = 100 */
function mealDay(d0) { if (typeof isFastDay === "function" && isFastDay(d0)) return 100; const m = mealLast(d0); if (m == null) return null; const b = mealBed(d0); return mealScore(Math.max(0, b.h - m)); }
/* 3.83 (Pauls Wunsch): Die Schlaf-Form soll durch den neuen Wert nicht steigen – Tage vor dem ersten Eintrag gelten als „Regel nicht
   eingehalten“ (Wert 30 ≈ 1¾ h vor dem Schlaf). Schlaf-Form bei Paul: vorher 69,8 → jetzt 69,0. Danach: Tag ohne Eintrag neutral. */
const MEAL_MISS = 30;
function mealValue(now) {
  const n = S.nodes.ghMahlz1; if (!n) return null;
  const f = firstEntry(n.src || []), d1 = f === Infinity ? Infinity : dayStart(f - 5 * 3600e3), h0 = firstEntry(healthSrc()), dh = h0 === Infinity ? dayStart(now) : dayStart(h0);
  let s = 0, c = 0; const t0 = dayStart(now);
  for (let j = 0; j < 28; j++) { const d = t0 - j * DAY; if (d < dh) break;
    if (d < d1) { if (j === 0) continue; s += MEAL_MISS; c++; continue; }
    const v = mealDay(d); if (v != null) { s += v; c++; } }
  return c ? s / c : null;
}
function lastCaf(n, d0) { let last = null; for (const e of LOGS[monthKey(d0)] || []) if (e.k === "task" && (n?.src || []).includes(e.task) && e.t >= d0 && e.t < d0 + DAY && (last == null || e.t > last)) last = e.t; return last == null ? null : (last - d0) / 3600e3; }
function partCount(tids, from, to) { let c = 0; for (const tid of tids || []) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && e.t >= from && e.t <= to) c += +e.a || 0; return c; }
/* 3.249 (Pauls Wunsch): Haut & Haare wie das Training über die letzten 7 Tage statt Mo–So. Wert = Ø der letzten vier 7-Tage-Fenster (ab dem ersten Gesundheits-Eintrag) */
function careAvg(src, per, now) { const f = firstEntry(healthSrc()); if (f === Infinity) return 0;
  const ts = [0, 1, 2, 3].map(k => k ? dayStart(now - k * 7 * DAY) + DAY - 1 : now).filter((t, k) => k === 0 || t >= f);
  return ts.reduce((a, t) => a + Math.min(1, partCount(src, rollFrom(t), t) / per), 0) / ts.length; }
/* Ab diesem Tag ist die Pflege wieder offen (null = jetzt schon) */
function careDue(src, per, now) { const es = logsIn(rollFrom(now), now).filter(e => e.k === "task" && (src || []).includes(e.task)).sort((a, b) => b.t - a.t); let c = 0;
  for (const e of es) { c += +e.a || 0; if (c >= per) return dayStart(dayStart(e.t) + 7 * DAY + DAY / 2); } return null; }
/* 3.250 (Pauls Wunsch): auch vor Ablauf der 7 Tage lohnt sich die Pflege – Gold anteilig nach den Tagen seit dem letzten Mal (6 Tage = 6/7), am selben Tag nichts.
   So kommt nie mehr zusammen als einmal volles Gold je 7 Tage. */
function careShare(src, per, t, skip) { let last = -Infinity; for (const mk in LOGS) for (const e of LOGS[mk]) if (e !== skip && e.k === "task" && +e.a > 0 && (src || []).includes(e.task) && e.t <= t && e.t > last) last = e.t;
  return last === -Infinity ? 1 : Math.min(1, Math.round((dayStart(t) - dayStart(last)) / DAY) * per / 7); }
const careDueTxt = d => `${WD[(new Date(d).getDay() + 6) % 7]} ${fmtDate(d).slice(0, 6)}`;
function partWeek(n, k, t, w0 = rollFrom(t)) { let m = 0; const es = logsIn(w0, t); for (const tid of ((n && n.srcParts) || [])[k] || []) for (const e of es) if (e.k === "task" && e.task === tid) m += (+e.a || 0) * unitScale(S.tasks[tid]) * (e.hi ? 2 : 1) * setMgFactor(e); return m; }   // 🔥 intensiv zählt doppelt (2.72), 💪 Arme & Rumpf ×0,5 (3.43)
function trainCov(n, t, w0 = rollFrom(t)) { const it = healthItem("ghTraini"), sets = partWeek(n, 0, t, w0) + (typeof kraftSetsIn === "function" ? kraftSetsIn(w0, t) : 0), heat = typeof heatZone === "function" ? heatZone(t, w0) : 0, zone = partWeek(n, 1, t, w0) + heat; return { sets, zone, heat, cov: Math.min(1, sets / it.parts[0].dose + zone / it.parts[1].dose) }; }   // 2.57: Sauna/Bad bis 100 min als Zone 2
function trainDoseAvg(n, now = Date.now()) {   // 3.202: vier aufeinanderfolgende 7-Tage-Fenster (die letzten 28 Tage), nur ab dem ersten Gesundheits-Eintrag
  const ben = c => 1 - (1 - c) * (1 - c), f = firstEntry(healthSrc()); if (f === Infinity) return 0;
  const ks = [0, 1, 2, 3].filter(k => k === 0 || now - k * 7 * DAY >= dayStart(f));
  return ks.reduce((s, k) => s + ben(trainCov(n, now - k * 7 * DAY).cov), 0) / ks.length;
}
/* Trainingsreiz: Schnitt aller Muskel-Skills über 4 Wochen */
function trainAvg(now = Date.now()) {
  const par = new Set(Object.values(S.nodes).map(n => n.parent));   // ohne model(): wird während model() aufgerufen
  const nodes = Object.values(S.nodes).filter(n => n.train && (n.kind || "xp") === "xp" && !par.has(n.id)); if (!nodes.length) return 0;
  const ws = weekStart(now), wk = k => ws - k * 7 * DAY + 6 * DAY + DAY - 1;   // Ende der Woche k zurück
  const g = (nid, k) => trainWeekState(nid, k === 0 ? now : wk(k)).g;
  let sum = 0;
  for (const n of nodes) { const cur = g(n.id, 0), w4 = g(n.id, 4); sum += (g(n.id, 1) + g(n.id, 2) + g(n.id, 3) + Math.max(cur, w4)) / 4; }
  return sum / nodes.length;
}
for (const it of HEALTH_ITEMS) AUTO_WERT[it.id] = () => healthValue(it.id);

/* Gold für Gesundheit: 10 Gold je erreichtem Tagesziel (anteilig). Tagesziel = Ziel pro Tag bzw. 1× bei Tage-Werten. */
const HEALTH_GOLD = 10;
/* 3.60 (Pauls Gold-Prüfung 21.12.): Nahrungsergänzung und Licht & Bildschirm sind ein Tagesziel – 10 Gold am Tag insgesamt, aufgeteilt auf ihre Aufgaben
   (vorher 10 Gold je Präparat: ≈ 66 Gold/Tag, mehr als eine Stunde Bewegung). Lymphe & Bewegung (30–60 min echte Aktivität) gibt 20 Gold für 100 %, bis 22,5 bei 125 %. */
const SHARED_GOLD = ["ghVitami", "ghLicht1"];
function healthGold(e) {
  if (!e || e.k !== "task") return 0;
  let g = 0; const d0 = dayStart(e.t), t = S.tasks[e.task];
  for (const it of HEALTH_ITEMS) {
    const n = S.nodes[it.id]; if (!n || !(n.src || []).includes(e.task) || it.agg === "train" || it.agg === "bedsd" || it.agg === "caf" || it.agg === "junk" || it.agg === "meal") continue;   // Koffein, Süßes/Junk/Alkohol geben kein Gold
    if (it.agg === "bed") { const k = nightKey(e.t), first = !Object.values(LOGS).some(a => a.some(x => x !== e && x.k === "task" && (n.src || []).includes(x.task) && nightKey(x.t) === k)); if (first) g += HEALTH_GOLD * bedScore(bedHours(e.t)) / 100; continue; }
    if (it.agg === "wk") { g += HEALTH_GOLD * careShare(n.src, it.per, e.t, e); continue; }
    if (it.agg === "tdose") { const k = ((n.srcParts || [])[0] || []).includes(e.task) ? 0 : ((n.srcParts || [])[1] || []).includes(e.task) ? 1 : -1; if (k < 0) continue; const tgt = it.parts[k].dose / 7, fs = unitScale(S.tasks[e.task]); let before = 0; for (const mk in LOGS) for (const x of LOGS[mk]) if (x !== e && x.k === "task" && x.task === e.task && dayStart(x.t) === d0 && x.t <= e.t) before += (+x.a || 0) * fs; g += HEALTH_GOLD * (Math.min(1, (before + (+e.a || 0) * fs) / tgt) - Math.min(1, before / tgt)); continue; }
    if (it.agg === "dose") { const a = d0, z = e.t; g += 2 * HEALTH_GOLD * (doseEff(doseDays(it, n, a, z)[d0] || 0) - doseEff(doseDays(it, n, a, z, e)[d0] || 0)); continue; }
    const tgt = it.agg === "day" ? it.goal : it.agg === "week" ? it.goal / 7 : (dailyTarget(t, d0) ?? 1);
    if (!(tgt > 0)) continue;
    if (everyOf(it, e.task) > 1 && LOGS && Object.values(LOGS).some(a => a.some(x => x !== e && x.k === "task" && x.task === e.task && +x.a > 0 && x.t < e.t && x.t >= d0 - (everyOf(it, e.task) - 1) * DAY))) continue;   // noch gedeckt: kein Gold
    let before = 0; for (const mk in LOGS) for (const x of LOGS[mk]) if (x !== e && x.k === "task" && x.task === e.task && dayStart(x.t) === d0 && x.t <= e.t) before += +x.a || 0;
    const sc = unitScale(t) * (it.id === "ghSchDau" && /^min/i.test(t?.unit || "") ? 1 / 60 : 1);
    const share = SHARED_GOLD.includes(it.id) ? 1 / Math.max(1, (n.src || []).filter(tid => S.tasks[tid]).length) : 1;   // 3.60: ein Tagesziel = 10 Gold, geteilt durch die Aufgaben
    g += HEALTH_GOLD * share * (Math.min(1, (before + (+e.a || 0)) * sc / tgt) - Math.min(1, before * sc / tgt));
  }
  return Math.round(g);
}

/* Quelle eines Messwerts auf seiner Seite */
function healthSourceHtml(id) {
  const it = healthItem(id), n = S.nodes[id]; if (!it) return "";
  const days = Math.round(healthDays(Date.now(), it.window || 28));
  if (it.agg === "wk") { const c = partCount(n.src, rollFrom(Date.now()), Date.now()); return `<div class="erk small muted">Wochenziel: ${it.per}× in 7 Tagen (heute und die 6 Tage davor) mit „${esc(S.tasks[(n.src || [])[0]]?.name || it.name)}“. Wert = Ø der letzten vier 7-Tage-Zeiträume. Letzte 7 Tage: ${fmtAmt(c)}×. ${HEALTH_GOLD} Gold nach 7 Tagen Abstand, früher anteilig (nach 6 Tagen 6/7, am selben Tag nichts).</div>`; }
  if (it.agg === "tdose") { const c = trainCov(n, Date.now()), nm = k => ((n.srcParts || [])[k] || []).map(t => S.tasks[t]?.name).filter(Boolean).join(", ") || "keine Aufgabe";
    return `<div class="erk small muted">Harte Sätze und Zone 2 ergänzen sich, gezählt über die letzten 7 Tage (heute und die 6 Tage davor). Zusammen ergeben sie die Wochendosis, zum Beispiel 20 Sätze und 150 min Zone 2 für 100 %. Verbundübungen zählen ×1, andere ×0,5. Wochenabdeckung = Sätze ÷ 40 + Minuten ÷ 300, höchstens 100 %; eines allein bringt höchstens 50 %. Nutzen = 1 − (1 − Abdeckung)², halbe Dosis = 75 %. Wert = Ø der letzten 4 × 7 Tage. Sauna oder heißes Bad zählt bis 100 min in 7 Tagen als Zone 2.</div>
    <div class="small num">Letzte 7 Tage: ${fmtAmt(c.sets)} Sätze (${esc(nm(0))}) · Zone 2 ${fmtAmt(c.zone)} min (${esc(nm(1))}${c.heat ? `, davon ${fmtAmt(c.heat)} aus Sauna/Bad` : ""}) · Abdeckung ${fmt(c.cov * 100)} %</div>`; }
  if (it.agg === "dose") return `<div class="erk small muted">Jede Aktivität deckt den Tagesbedarf allein, wenn du genug davon machst. Tagesabdeckung = Summe der Anteile; bis 200 % pro Tag. Tagesnutzen = Abdeckung ÷ 2: 100 % = 50, 150 % = 75, 200 % = 100 (volles Level nur mit doppelter Dosis). Gold: bis 100 % voll, darüber halb. Wert = Ø Tagesnutzen der letzten ${days} Tage, Tage ohne Eintrag zählen 0 %.</div>
    <div class="small" style="display:grid;gap:4px">${it.parts.map((p, k) => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${esc(p.name)} <span class="muted">(${((n.srcParts || [])[k] || []).map(tid => S.tasks[tid] ? esc(S.tasks[tid].name) : "").filter(Boolean).join(", ") || "keine Aufgabe"})</span></span><b class="num" style="flex:none">${fmtAmt(p.dose)} ${esc(p.unit)} = 100 %</b></div>`).join("")}</div>
    <div class="erk small muted">Ein voll gedeckter Tag = ${HEALTH_GOLD} Gold.</div>`;
  if (it.agg === "bed" || it.agg === "bedsd") { const b = bedStats(n, Date.now()), names = (n.src || []).map(tid => S.tasks[tid] ? `„${esc(S.tasks[tid].name)}“` : "").filter(Boolean).join(", ") || "keine Aufgabe";
    return `<div class="erk small muted">Aus der Uhrzeit deines Eintrags ${names}: Trag ihn ein, wenn du ins Bett gehst (oder nachträglich mit Uhrzeit). Eine Nacht geht von 12 bis 12 Uhr. Letzte ${b.nights} Nächte, davon ${b.logged} eingetragen${b.logged ? `, Ø ${fmtClock(b.avg)} Uhr, Streuung ${fmt(b.sd ?? 0)} min` : ""}.</div>
    <div class="erk small muted">${it.agg === "bed" ? `Nachtwert: 21–23 Uhr = 100 · 20:30 = 85 · 20 Uhr = 70 · 23:30 = 75 · 0 Uhr = 50 · 1 Uhr = 20 · ab 2 Uhr = 0 · Nacht ohne Eintrag zählt wie 0 Uhr (50). ${HEALTH_GOLD} Gold × Nachtwert.` : "Streuung = Standardabweichung der Einschlafzeiten. 30 min oder weniger = Form 100, 90 min oder mehr = 0. Ab 3 eingetragenen Nächten."}</div>`; }
  if (it.agg === "junk") { const st = junkStats(n);
    return `<div class="erk small muted">Nicht Ja/Nein, sondern die Menge zählt. Süßigkeiten in Gramm pro Tag: 5 g 98 · 10 g 95 · 25 g 88 · 50 g 70 · 100 g 35 · 150 g 10 · ab 200 g 0. Junk Food in Portionen à 600 kcal pro Tag: ½ = 78 · 1 = 50 · 1½ = 30 · 2 = 15 · ab 3 = 0; beides wird pro Tag multipliziert. Alkohol in Gläsern à 10 g (0,25 l Bier, 0,1 l Wein, 3 cl Schnaps) pro Woche: 1 = 85 · 3 = 65 · 5 = 45 · 8 = 25 · 10 = 10 · ab 14 = 0. Wert = ½ Essen + ½ Alkohol. Tage ganz ohne Eintrag in der App zählen 50.</div>
    <div class="small num">Essen ${fmt1(st.food)} · Alkohol ${fmt1(st.alc)} (diese Woche ${fmtAmt(st.week)} Gläser) · heute ${fmt(st.today)}</div>`; }
  if (it.agg === "meal") return `<div class="erk small muted">Nach Bryan Johnson („Blueprint“): Je mehr Zeit zwischen letzter Mahlzeit und Schlaf, desto niedriger der Ruhepuls in der Nacht und desto besser der Schlaf. Trag „Letzte Mahlzeit“ ein, wenn die Küche zu ist (oder nachträglich mit Uhrzeit). Tageswert nach dem Abstand zum Schlafen: 1 h 0 · 2 h 40 · 3 h 60 · 4 h 75 · 5 h 88 · ab 6 h 100. Schlafenszeit aus „Ins Bett“, sonst So–Do 22 Uhr, Fr/Sa 23 Uhr. Tag ohne Eintrag zählt nicht, Fastentag = 100. Die Tage vor deinem ersten Eintrag zählen mit 30 (Regel noch nicht eingehalten), bis sie aus den 28 Tagen herausfallen. Ab 3 h ist das Tagesziel erfüllt. Schnitt der letzten 28 Tage.</div>
    <div class="erk small muted">Schrittweise: erst 2 h, dann 3, dann 4 – jeder Schritt zeigt sich am nächsten Morgen im Schlaf.</div>`;
  if (it.agg === "caf") { const l = lastCaf(n, dayStart(Date.now())); return `<div class="erk small muted">Trag „Koffein“ ein, wenn du Kaffee, Energy Drink oder Pre-Workout trinkst. Tageswert nach dem letzten Koffein: bis 13:30 100 · 14:30 80 · 15:30 55 · 16:30 30 · 17:30 10 · ab 18:30 0; Tag ohne Koffein = 100. Die Menge zählt mit: Kaffee = 1, Espresso/Tee/Cola = ½, großer Kaffee/Energy = 1½, Pre-Workout = 2. Doppelte Menge wirkt wie 4,4 h später getrunken. Ein Tag ganz ohne Eintrag in der App zählt 50. Schnitt seit deinem ersten Eintrag, höchstens 28 Tage.${l != null ? ` Heute zuletzt ${fmtClock(l)} Uhr.` : ""}</div>
    <div class="erk small muted">Warum 13:30: Eine Tasse Kaffee sollte laut einer Meta-Analyse mindestens 8,8 h vor dem Schlafen getrunken werden, ein Pre-Workout 13,2 h (also morgens).</div>`; }
  if (it.agg === "train") return `<div class="erk small muted">Aus deinen harten Sätzen: Trainingsreiz aller Muskeln, Schnitt der letzten 4 Wochen. Sätze trägst du wie bisher ein.</div>`;
  const names = (n.src || []).map(tid => S.tasks[tid] ? `„${esc(S.tasks[tid].name)}“` : null).filter(Boolean).join(", ") || "keine Aufgabe gefunden";
  const how = it.agg === "day" ? "Summe ÷ Tage" : it.agg === "week" ? "Summe ÷ Wochen" : it.avgTasks ? "Tage mit erledigter Aufgabe pro Woche, Schnitt der Aufgaben" : "Tage pro Woche mit mindestens einer der Aufgaben (bei Dailies: Tagesziel erreicht)";
  return `<div class="erk small muted">Automatisch aus ${names}. ${how}, letzte ${days} Tage. Du trägst nur die Aufgaben ein, 1 Tagesziel = ${HEALTH_GOLD} Gold.</div>`;
}

/* Migration (rulesV 10): Gesundheit neu. Alte Talente → „Gesundheit (alt)“, Muskel-Skills mit Trainingsreiz → „Muskeln (Trainingsreiz)“.
   Vorher wird der komplette Stand unter grind.backup.pre-gesundheit gesichert. */
function migrateHealth() {
  try { store.set("grind.backup.pre-gesundheit", JSON.stringify(S)); } catch (e) {}
  const roots = Object.values(S.nodes).filter(n => !n.parent || !S.nodes[n.parent]);
  let ga = S.nodes[HEALTH_ATTR] || roots.find(r => r.name.trim().toLowerCase() === "gesundheit");
  if (!ga) ga = S.nodes[HEALTH_ATTR] = { id: HEALTH_ATTR, name: "Gesundheit", parent: null, weight: 30, kind: "container", xp: 0, order: 0 };
  else if (ga.id !== HEALTH_ATTR) { const old = ga.id; delete S.nodes[old]; ga.id = HEALTH_ATTR; S.nodes[HEALTH_ATTR] = ga; for (const n of Object.values(S.nodes)) if (n.parent === old) n.parent = HEALTH_ATTR; }
  const NEW = new Set([...HEALTH.map(t => t.id), ...HEALTH_ITEMS.map(i => i.id)]);
  const desc = id => { const out = []; const walk = p => { for (const n of Object.values(S.nodes)) if (n.parent === p) { out.push(n.id); walk(n.id); } }; walk(id); return out; };
  const oldIds = desc(HEALTH_ATTR).filter(id => !NEW.has(id));
  const trainIds = oldIds.filter(id => isTrainNode(S.nodes[id]));
  if (trainIds.length) {
    S.nodes["ghMuskel"] = S.nodes["ghMuskel"] || { id: "ghMuskel", name: "Muskeln (Trainingsreiz)", parent: null, weight: 0, kind: "container", xp: 0, order: 98, desc: "Liefert den Trainingsreiz für Gesundheit › Training. Zählt nicht direkt zum Level. Bitte nicht löschen." };
    if (ga.color) S.nodes["ghMuskel"].color = ga.color;
    for (const id of trainIds) S.nodes[id].parent = "ghMuskel";
  }
  const restTop = Object.values(S.nodes).filter(n => n.parent === HEALTH_ATTR && !NEW.has(n.id));
  if (restTop.length) {
    S.nodes["ghAlt001"] = S.nodes["ghAlt001"] || { id: "ghAlt001", name: "Gesundheit (alt)", parent: null, weight: 0, kind: "container", xp: 0, order: 99, desc: "Talente von Gesundheit vor 1.33. Zählen nicht zum Level. Du kannst sie löschen." };
    for (const n of restTop) n.parent = "ghAlt001";
  }
  /* Aufgaben: XP-Verknüpfungen zu alten Gesundheits-Knoten lösen (Gold kommt jetzt aus den Tageszielen), Trainingsreiz bleibt */
  /* auch die alten Grundlagen-Verknüpfungen (Schlaf, Eiweiß → Muskeln): Muskeln wachsen nur noch über harte Sätze */
  const oldSet = new Set(oldIds);
  for (const t of Object.values(S.tasks)) t.links = (t.links || []).filter(l => !(oldSet.has(l.node) && !(l.sf > 0)));
  ensureHealthNodes();
}
/* Talente und Messwerte anlegen bzw. auf den aktuellen Stand bringen, Aufgaben zuordnen (wiederholbar) */
function ensureHealthNodes() {
  const ga = S.nodes[HEALTH_ATTR]; if (!ga) return;
  for (const id of HEALTH_OBSOLETE) { delete S.nodes[id]; if (S.hprog?.t) delete S.hprog.t[id];
    const tid = "t" + id; if (S.tasks[tid] && !Object.values(LOGS || {}).some(a => a.some(e => e.task === tid))) delete S.tasks[tid]; }   // nie benutzte, automatisch angelegte Aufgaben
  ga.kind = "container"; ga.desc = "Verhalten im Alltag, Schnitt der letzten 28 Tage: Lymphe & Bewegung, Schlaf, Ernährung, Training. Ergebnisse stehen bei Kraft, Ausdauer, Status und Freiheit. Wasserfasten gibt bis zu +5 Level Bonus (freiwillig, kein Abzug).";
  HEALTH.forEach((t, k) => { S.nodes[t.id] = Object.assign(S.nodes[t.id] || {}, { id: t.id, name: t.name, parent: HEALTH_ATTR, weight: 0, order: k, kind: "container", xp: 0, desc: t.desc }); });
  /* Aufgaben zuordnen: passende vorhandene Aufgaben (Dailies zuerst), sonst neu anlegen */
  const tasks = Object.values(S.tasks);
  const findTasks = (x, key) => { if (!x.find) return []; const hits = Object.values(S.tasks).filter(t => x.find.test(t.name || "") && !(x.not && x.not.test(t.name || ""))).sort((a, b) => (isDaily(b) ? 1 : 0) - (isDaily(a) ? 1 : 0));
    let src = (x.multi ? hits : hits.slice(0, 1)).map(t => t.id);
    if (!src.length && x.make) { const tid = "t" + key; S.tasks[tid] = S.tasks[tid] || Object.assign({ id: tid, name: x.make[0], unit: x.make[1], tag: "ohne", links: [], count: 0 }, x.make[2] ? { step: x.make[2] } : {}); src = [tid]; }
    if (x.also) for (const t of Object.values(S.tasks)) if (x.also.test(t.name || "") && !src.includes(t.id)) src.push(t.id);   // zusätzliche Aufgaben, die ebenfalls zählen
    if (x.ensure) x.ensure.forEach(([rx, nm, un], j) => { if (!src.some(id => rx.test(S.tasks[id]?.name || ""))) { const tid = "t" + key + "e" + j; S.tasks[tid] = S.tasks[tid] || { id: tid, name: nm, unit: un, tag: "ohne", links: [], count: 0 }; src.push(tid); } });   // ab 1.54: feste Zusatz-Aufgaben (Omega-3)
    return src; };
  const legacy = { 0: "ghSchrit", 1: "ghTrampo", 2: "ghAtemMo", 3: "ghLymRou" };   // in 1.33 angelegte Aufgaben weiter nutzen
  for (const it of HEALTH_ITEMS) {
    if (hOff(it.id)) { delete S.nodes[it.id]; continue; }   // vom Nutzer entfernt (2.63)
    let src = [], extra = {};
    if (it.parts) { const sp = it.parts.map((p, k) => { const f = findTasks(p, legacy[k] && it.id === "ghLymph1" ? legacy[k] : it.id + k); return p.alsoSets ? [...new Set(f.concat(Object.values(S.tasks).filter(t => SET_UNIT_RX.test(t.unit || "")).map(t => t.id)))] : f; }); extra = { srcParts: sp }; src = [...new Set(sp.flat())]; }
    else src = findTasks(it, it.makeId || it.id);
    S.nodes[it.id] = Object.assign(S.nodes[it.id] || {}, { id: it.id, name: it.name, parent: it.talent, weight: 0, order: it.talent === HEALTH_ATTR ? HEALTH.findIndex(t => t.id === it.id) : HEALTH_ITEMS.filter(x => x.talent === it.talent).indexOf(it), kind: "wert", ref: it.ref, goal: it.goal, unit: it.unit, src, xp: 0 }, extra);
    if (it.parts) it.parts.forEach((p, k) => { for (const tid of extra.srcParts[k] || []) { const t = S.tasks[tid]; if (!t) continue;
      if (p.desc && (!t.desc || t.autoDesc)) { t.desc = p.desc; t.autoDesc = true; }
      if (p.step && !t.stepSet) { t.step = p.step; t.stepSet = true; } } });   // ab 1.64: Erklärungen und Schrittweite (Junk Food ½ Portion)
    if (it.talent === HEALTH_ATTR) S.nodes[it.id].desc = HEALTH.find(t => t.id === it.id).desc;
    const v = healthValue(it.id); S.nodes[it.id].cur = v == null ? null : Math.round(v * 10) / 10; S.nodes[it.id].hist = v == null ? [] : [[Date.now(), S.nodes[it.id].cur]];
  }
}

/* ========== Entwicklung in Zyklen (ab 1.35) ==========
   Die Messwerte zeigen deine FORM (wie gut du gerade lebst). Das LEVEL jedes Gesundheits-Talents folgt der Form nur
   Schritt für Schritt: Am Ende jedes 28-Tage-Zyklus steigt es um höchstens eine Stufe, die oben kleiner wird.
   Start Level 20. Mit voller Form: 20 → 100 in 14 Zyklen (≈ 13 Monate).
     Level unter 50: +8 · 50–75: +6 · 75–90: +5 · ab 90: +4 pro Zyklus (nie über die Form hinaus)
   Liegt die Form unter dem Level, sinkt es um die Hälfte des Abstands, höchstens 4 pro Zyklus. */
const HPROG = { start: 20, cycle: 28, down: 4, cycles: 12 };
/* ab 1.59: Level bewegt sich TÄGLICH. Mit voller Form steigt es um (100 − 20) ÷ (12 × 28) ≈ 0,24 pro Tag, also 6,7 pro Zyklus
   und 20 → 100 in genau 12 Zyklen. Nie über die Form hinaus. Liegt die Form darunter, sinkt es pro Tag um 1/56 des Abstands
   (≈ halber Abstand pro Zyklus), höchstens 4 pro Zyklus. */
const fmt2 = v => (v || 0).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/* Ausgangswerte je Talent (ab 1.73, eigene Einschätzung): Level 20 → 100 dauert mit voller Form 12 Zyklen, das Tempo bleibt gleich. */
const HP_BASE = { ghLymph1: 10, ghSchlaf: 65, ghErnaeh: 25, ghTraini: 35, ghHautHa: 20 };
const HP_RATE = (100 - HPROG.start) / (HPROG.cycles * HPROG.cycle);
const hpCap = () => HP_RATE * HPROG.cycle;   // höchstens pro Zyklus
/* 3.85 (Pauls Wunsch): Lymphe & Bewegung – schwer aufzubauen, leicht zu halten. Steigt mit 60 % des Tempos (+0,14/Tag, +4 pro Zyklus).
   Fällt erst, wenn die Form unter 62,5 % des Levels liegt (Level 60 hält sich mit 75-%-Tagen = Form 37,5), und dann nur halb so schnell
   (höchstens 2 pro Zyklus). Mit 80–100-%-Tagen (Form 40–50) führt es Richtung Level 40–50, darüber braucht es Tage über 100 %. */
const HP_SLOW = { ghLymph1: { up: 0.6, hold: 0.625, down: 0.5 } };
const hpCapT = tid => hpCap() * (HP_SLOW[tid]?.up ?? 1);
const hpStep = (L, form, tid) => { const q = HP_SLOW[tid];
  if (form > L) return Math.min(HP_RATE * (q ? q.up : 1), form - L);
  const ref = q ? L * q.hold : L; if (form >= ref) return 0;
  return -Math.min(HPROG.down * (q ? q.down : 1) / HPROG.cycle, (ref - form) / (2 * HPROG.cycle)); };
const isHealthTalent = id => HEALTH.some(t => t.id === id);
/* Form eines Talents zum Zeitpunkt t (ohne model()) */
function talentForm(tid, t) {
  const T = HEALTH.find(x => x.id === tid); if (!T) return 0;
  const lv = it => S.nodes[it.id] ? healthForm(it, healthValue(it.id, t)) : 0;
  if (T.dose) return lv(HEALTH_ITEMS.find(i => i.id === T.id));
  const items = HEALTH_ITEMS.filter(i => i.talent === tid && !hOff(i.id) && !(i.neutral && S.nodes[i.id] && healthValue(i.id, t) == null)), tw = items.reduce((s, i) => s + i.w, 0);   // entfernte Zeilen zählen nicht (2.63); ohne Eintrag neutral (3.82)
  return tw ? items.reduce((s, i) => s + lv(i) * i.w, 0) / tw : 0;
}
const hpLevel = tid => S.hprog?.t?.[tid]?.L ?? HPROG.start;
const hpCycleEnd = k => S.hprog.start + k * HPROG.cycle * DAY;   // Ende von Zyklus k (1, 2, …)
/* Abgeschlossene Tage auswerten (auch nachträglich, wenn die App länger zu war); am Zyklusende Rückblick + Truhe */
function healthTick(now = Date.now()) {
  if (!S || !S.hprog) return null;
  const news = [], P = S.hprog; let ch = false;
  if (P.day == null) P.day = P.start + P.done * HPROG.cycle * DAY;   // 1.59: tägliche Auswertung ab Beginn des laufenden Zyklus
  for (const T of HEALTH) { const st = P.t[T.id] = P.t[T.id] || { L: HPROG.start, hist: [] }; if (st.c0 == null) { st.c0 = st.L; ch = true; } }
  while (P.day + DAY <= dayStart(now)) {
    const end = P.day + DAY - 1;
    for (const T of HEALTH) { const st = P.t[T.id]; st.L = Math.round(clamp(st.L + hpStep(st.L, talentForm(T.id, end), T.id), st.floor ?? HPROG.start, 100) * 1e6) / 1e6; }   // Untergrenze: 20 bzw. ein niedrigerer Ausgangswert
    P.day += DAY; ch = true;
    if (P.day >= hpCycleEnd(P.done + 1)) {
      const k = P.done + 1, row = [];
      for (const T of HEALTH) { const st = P.t[T.id], form = Math.round(talentForm(T.id, end) * 10) / 10;
        row.push([T.id, st.c0, st.L, form, st.L - st.c0 >= hpCapT(T.id) - 0.05]);
        st.hist = (st.hist || []).concat([[end, form, Math.round(st.L * 10) / 10]]).slice(-40); st.c0 = st.L; }
      P.done = k; news.push({ k, row });
      const nf = row.filter(r => r[4]).length; P.full = (P.full || 0) + nf; if (nf === HEALTH.length) P.fullAll = (P.fullAll || 0) + 1;   // Abzeichen (2.29)
    }
  }
  if (P.full == null) { const r = (P.news && P.news.row) || []; P.full = r.filter(x => x[4]).length; P.fullAll = r.length && r.every(x => x[4]) ? 1 : 0; ch = true; }   // 2.29: Startwert aus dem letzten Zyklus
  if (ch) { touch(); store.set(KEY_STATE, JSON.stringify(S)); }
  if (!news.length) return null;
  /* Truhe für den letzten Zyklus: Aufstieg gewöhnlich, ab 3 vollen Stufen selten, alle 5 voll episch */
  const last = news[news.length - 1], up = last.row.filter(r => r[2] > r[1]).length, full = last.row.filter(r => r[4]).length;
  if (up && goldCfg().chests) addChest(S, full === HEALTH.length ? 3 : full >= 3 ? 2 : 1, `Gesundheit: Zyklus ${last.k} abgeschlossen`);
  S.hprog.news = last; touch();
  if (S.best) { const m = model(); for (const T of HEALTH) { const L = Math.floor(m.info[T.id]?.level || 0); if (L > (S.best[T.id] ?? -1)) S.best[T.id] = L; } const C = Math.floor(m.level); if (C > (S.best.__char ?? -1)) S.best.__char = C; const G = Math.floor(m.info[HEALTH_ATTR]?.level || 0); if (G > (S.best[HEALTH_ATTR] ?? -1)) S.best[HEALTH_ATTR] = G; }
  store.set(KEY_STATE, JSON.stringify(S));
  return news;
}
/* ========== Abzeichen für Gesundheit (2.29) ==========
   Nächte mit Einschlafen 21–23 Uhr (bis 2.29: 22–23), Tage mit Koffein nur bis zur Grenze (Tageswert 100, nur Tage mit Einträgen, ab dem ersten
   Gesundheits-Eintrag, heute erst ab morgen), volle Stufen in Gesundheits-Zyklen (S.hprog.full / fullAll) und Wochen mit voller Trainingsdosis. */
let hbCache = {};
function healthBadgeStats() {
  if (hbCache.ver === ver && hbCache.S === S) return hbCache;
  const st = { ver, S, bed: 0, caf: 0, full: S.hprog?.full || 0, fullAll: S.hprog?.fullAll || 0, train: 0 }, today = dayStart(Date.now());
  const bz = S.nodes.ghBettZt, last = {};
  if (bz) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && !e.his && (bz.src || []).includes(e.task)) { const k = nightKey(e.t); if (!last[k] || e.t > last[k]) last[k] = e.t; }
  for (const k in last) { const h = bedHours(last[k]); if (h >= BED_OK[0] - 1e-9 && h <= BED_OK[1] + 1e-9) st.bed++; }
  const kf = S.nodes.ghKoffe1, first = firstEntry(healthSrc());
  if (kf && first !== Infinity) { const act = new Set(); for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && !e.his && e.t >= dayStart(first)) act.add(dayStart(e.t));
    for (const d of act) if (d < today && cafScore(cafEff(kf, d)) >= 100 - 1e-9) st.caf++; }
  if (S.nodes.ghMahlz1) { let run = 0; st.meal3 = 0; st.meal4 = 0; const f = firstEntry(S.nodes.ghMahlz1.src || []);   // 3.82: Tage am Stück ≥ 3 h, Tage ≥ 4 h
    if (f !== Infinity) for (let d = dayStart(f); d < today; d += DAY) { const v = mealDay(d); if (v == null) continue; if (v >= 60 - 1e-9) { run++; st.meal3 = Math.max(st.meal3, run); } else run = 0; if (v >= 75 - 1e-9) st.meal4++; } }
  const T = S.nodes.ghTraini;
  if (T) { const tf = firstEntry([...new Set((T.srcParts || []).flat())]);
    if (tf !== Infinity) for (let w = weekStart(tf); w <= Date.now(); w += 7 * DAY) { if (trainCov(T, Math.min(Date.now(), w + 7 * DAY - 1), w).cov >= 1 - 1e-9) st.train++; } }
  return hbCache = st;
}
BADGES.push(
  { id: "bed7", icon: "☾", name: "Pünktlich im Bett", desc: "7 Nächte zwischen 21 und 23 Uhr eingeschlafen", tier: 1, val: () => healthBadgeStats().bed, goal: 7 },
  { id: "bed30", icon: "☾", name: "Schlafrhythmus", desc: "30 Nächte zwischen 21 und 23 Uhr", tier: 2, val: () => healthBadgeStats().bed, goal: 30 },
  { id: "bed100", icon: "☾", name: "Hüter der Nacht", desc: "100 Nächte zwischen 21 und 23 Uhr", tier: 3, val: () => healthBadgeStats().bed, goal: 100 },
  { id: "meal7", icon: "🍽", name: "Küche zu", desc: "7 Tage am Stück: letzte Mahlzeit mindestens 3 h vor dem Schlafen", tier: 1, val: () => healthBadgeStats().meal3 || 0, goal: 7 },
  { id: "meal30", icon: "🍽", name: "Blueprint", desc: "30 Tage: letzte Mahlzeit mindestens 4 h vor dem Schlafen", tier: 2, val: () => healthBadgeStats().meal4 || 0, goal: 30 },
  { id: "caf7", icon: "☕", name: "Koffein im Griff", desc: "7 Tage, Koffein nur bis zur Grenze", tier: 1, val: () => healthBadgeStats().caf, goal: 7 },
  { id: "caf30", icon: "☕", name: "Klarer Abend", desc: "30 Tage, Koffein nur bis zur Grenze", tier: 2, val: () => healthBadgeStats().caf, goal: 30 },
  { id: "caf100", icon: "☕", name: "Koffein-Meister", desc: "100 Tage, Koffein nur bis zur Grenze", tier: 3, val: () => healthBadgeStats().caf, goal: 100 },
  { id: "cyc1", icon: "◎", name: "Volle Stufe", desc: "Ein Gesundheits-Talent steigt in einem Zyklus um das Maximum", tier: 1, val: () => healthBadgeStats().full, goal: 1 },
  { id: "cyc10", icon: "◎", name: "Stufe um Stufe", desc: "10 volle Stufen in Gesundheits-Zyklen", tier: 2, val: () => healthBadgeStats().full, goal: 10 },
  { id: "cycall", icon: "◎", name: "Perfekter Zyklus", desc: "Alle Gesundheits-Talente steigen in einem Zyklus voll", tier: 3, val: () => healthBadgeStats().fullAll, goal: 1 },
  { id: "tw1", icon: "⚑", name: "Volle Woche", desc: "Eine Woche mit voller Trainingsdosis", tier: 1, val: () => healthBadgeStats().train, goal: 1 },
  { id: "tw12", icon: "⚑", name: "Trainingsroutine", desc: "12 Wochen mit voller Trainingsdosis", tier: 2, val: () => healthBadgeStats().train, goal: 12 },
  { id: "tw52", icon: "⚑", name: "Ein Jahr eisern", desc: "52 Wochen mit voller Trainingsdosis", tier: 3, val: () => healthBadgeStats().train, goal: 52 }
);

/* Prognose für den laufenden Zyklus (2.29): jedes Talent täglich mit seiner heutigen Form weitergerechnet bis zum Zyklusende.
   Ergebnis in Level des Attributs Gesundheit (Talente nach Anteil gewichtet) und die zu erwartende Truhe. */
function hpForecast() {
  if (!S.hprog || !S.nodes[HEALTH_ATTR]) return null;
  const m = model(), P = S.hprog, k = P.done + 1, end = hpCycleEnd(k), steps = Math.max(0, Math.round((end - (P.day ?? dayStart(Date.now()))) / DAY));
  const kids = (m.kids[HEALTH_ATTR] || []).filter(c => isHealthTalent(c.id)), tw = kids.reduce((a, c) => a + (m.info[c.id].share || 0), 0);
  if (!tw) return null;
  let sofar = 0, proj = 0, full = 0, up = 0;
  for (const c of kids) {
    const st = P.t[c.id] || {}, L = st.L ?? HPROG.start, c0 = st.c0 ?? L, form = m.info[c.id].form ?? 0, w = (m.info[c.id].share || 0) / tw;
    let X = L; for (let d = 0; d < steps; d++) X = clamp(X + hpStep(X, form, c.id), st.floor ?? HPROG.start, 100);
    sofar += (L - c0) * w; proj += (X - c0) * w; if (X > c0) up++; if (X - c0 >= hpCapT(c.id) - 0.05) full++;
  }
  const tier = !up ? 0 : full === HEALTH.length ? 3 : full >= 3 ? 2 : 1;
  return { k, end, steps, sofar, proj, full, up, n: kids.length, tier };
}
/* Kachel im Profil (2.29) */
function cycleTileHtml() {
  const f = hpForecast(); if (!f) return "";
  const sg = v => (v >= 0 ? "+" : "−") + fmt1(Math.abs(v)), m = model();
  const chest = f.tier ? `${CHEST_TIERS[f.tier].name}${f.full ? ` (${f.full} von ${f.n} Talenten voll)` : ""}` : "keine Truhe (kein Talent steigt)";
  return `<button class="insight" data-act="open" data-id="${esc(HEALTH_ATTR)}" style="--pc:${colorOf(HEALTH_ATTR)}"><span class="ins-ico" aria-hidden="true">◎</span><span class="ins-main"><span class="eyebrow">Nächster Zyklus</span><span class="ins-name">${esc(S.nodes[HEALTH_ATTR].name)}</span><span class="small muted">Noch ${f.steps} ${f.steps === 1 ? "Tag" : "Tage"} bis zum Ende von Zyklus ${f.k} (${fmtDate(f.end)}). Bisher ${sg(f.sofar)} Level, bei gleicher Form ${sg(f.proj)} · ${chest}.</span></span><b class="num ins-big"${lvStyle(m.info[HEALTH_ATTR]?.level || 0)}>${sg(f.proj)}</b></button>`;
}
/* Kasten auf der Talent-Seite: Zyklus, Form, Prognose */
function hpBoxHtml(tid) {
  const m = model(), i = m.info[tid], L = hpLevel(tid), form = i.form ?? 0, k = S.hprog.done + 1;
  const end = hpCycleEnd(k), day = Math.min(HPROG.cycle, Math.floor((Date.now() - hpCycleEnd(k - 1)) / DAY) + 1), d = hpStep(L, form, tid);
  const c0 = S.hprog.t[tid]?.c0 ?? L, hist = (S.hprog.t[tid]?.hist || []).slice(-6);
  return `<div class="sheetcard small" style="gap:8px"><div class="eyebrow">Entwicklung · Zyklus ${k} · Tag ${day}/${HPROG.cycle} · endet ${fmtDate(end)}</div>
    <div class="kv"><div class="stat"><b class="num">${fmt1(L)}</b><span>Level</span></div><div class="stat"><b class="num">${fmt1(form)}</b><span>Form jetzt</span></div><div class="stat"><b class="num"${d >= 0 ? ' style="color:var(--good, #5BD66F)"' : ' style="color:var(--warn)"'}>${d >= 0 ? "+" : "−"}${fmt2(Math.abs(d))}</b><span>heute Nacht</span></div><div class="stat"><b class="num">${L - c0 >= 0 ? "+" : "−"}${fmt1(Math.abs(L - c0))}</b><span>dieser Zyklus</span></div></div>
    ${HP_SLOW[tid] ? `<div class="erk muted">Schwer aufzubauen, leicht zu halten: Das Level steigt höchstens +${fmt2(HP_RATE * HP_SLOW[tid].up)} pro Tag (+${fmt1(hpCapT(tid))} pro Zyklus). Es sinkt erst, wenn die Form unter ${fmt1(HP_SLOW[tid].hold * 100)} % des Levels fällt${L > 0 ? ` (bei dir jetzt Form ${fmt1(L * HP_SLOW[tid].hold)})` : ""}, und dann höchstens ${fmt1(HPROG.down * HP_SLOW[tid].down)} pro Zyklus. Tagesnutzen = Abdeckung ÷ 2: Tage mit 80–100 % führen Richtung Level 40–50, darüber braucht es Tage über 100 %.</div>` : `<div class="erk muted">Das Level folgt deiner Form jeden Tag, höchstens +${fmt2(HP_RATE)} pro Tag (+${fmt1(hpCap())} pro Zyklus). Mit voller Form steigt es pro 12 Zyklen (≈ 11 Monate) um 80 Level. Liegt die Form darunter, sinkt es langsam, höchstens ${HPROG.down} pro Zyklus, aber nie unter ${fmt(S.hprog.t[tid]?.floor ?? HPROG.start)}. Die Form ist der Schnitt der letzten 28 Tage.</div>`}
    ${hist.length ? `<div class="muted num">Bisher: ${hist.map(h => `${fmtDate(h[0]).slice(0, 6)} Form ${fmt1(h[1])} → ${fmt1(h[2])}`).join(" · ")}</div>` : ""}</div>`;
}

/* ========== Erledigen = Tagesplan nach Gesundheit (ab 1.41) ==========
   Karten je Talent mit heutigem Fortschritt, Schnellknöpfen (1 Tipp = 1 Eintrag) und „…“ für eigene Menge/Uhrzeit.
   Die Tagesziele kommen aus Gesundheit (Dailies entfallen). Perfekter Tag = alle Tagesziele erfüllt → seltene Truhe. */
/* Schnellknöpfe (ab 1.42): Standardmenge der Aufgabe („step“); Eiweiß 15 g nur, wenn die Aufgabe keine eigene Standardmenge hat (ab 1.86) */
const QUICK_FIX = { ghEiweis: 15, ghSchDau: 1.5 };   // Schlaf in 1,5-h-Schritten (1.50, Schlafzyklus), in Stunden
const fixAmt = (id, tid) => {
  if (id === "ghEiweis" && +S.tasks[tid]?.step > 1) return +S.tasks[tid].step;   // ab 1.86: eigene Standardmenge der Aufgabe gilt, 15 g nur ohne eigene Angabe
  return id === "ghSchDau" && /^min/i.test(S.tasks[tid]?.unit || "") ? QUICK_FIX[id] * 60 : QUICK_FIX[id];   // Schlaf in Minuten erfasst → 90
};
const stepOf = (tid, id) => (QUICK_FIX[id] && fixAmt(id, tid)) || +S.tasks[tid]?.step || 1;
const stepOfTask = tid => { for (const id in QUICK_FIX) if ((S.nodes[id]?.src || []).includes(tid)) return fixAmt(id, tid); return +S.tasks[tid]?.step || 1; };   // auch Vorauswahl im Eintragen-Blatt
const firstSrc = id => (S.nodes[id]?.src || []).find(t => S.tasks[t]) || null;
function todaySum(tids, t0 = dayStart(Date.now())) { let s = 0; for (const tid of tids || []) { const t = S.tasks[tid], f = unitScale(t); for (const e of LOGS[monthKey(t0)] || []) if (e.k === "task" && e.task === tid && e.t >= t0 && e.t < t0 + DAY) s += (+e.a || 0) * f; } return s; }
/* Tagesziele: [id, Anteil erreicht 0–1]; "fast" (2.76) nur an Fastentagen und am Endtag eines gezählten Fastens, immer erfüllt, kein Gold */
function dayGoals(t0 = dayStart(Date.now())) {
  const out = [], n = id => S.nodes[id];
  const L = n("ghLymph1"), it = healthItem("ghLymph1");
  if (L && it) out.push(["ghLymph1", Math.min(1, doseDays(it, L, t0, t0 + DAY - 1)[t0] || 0)]);
  const sl = n("ghSchDau"); if (sl) { const h = todaySum(sl.src, t0) / (/^min/i.test(S.tasks[sl.src?.[0]]?.unit || "") ? 60 : 1); out.push(["ghSchDau", h >= 9 && h <= 10 ? 1 : h > 10 ? clamp(1 - (h - 10) / 4, 0, 1) : clamp(h / 9, 0, 1)]); }
  const bz = n("ghBettZt"); if (bz) { let last = null; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && nearNight(e.t, t0) && (bz.src || []).includes(e.task) && nightKey(e.t) === t0 && (!last || e.t > last)) last = e.t; out.push(["ghBettZt", last ? bedScore(bedHours(last)) / 100 : 0]); }
  if (n("ghLicht1")) { const li = healthItem("ghLicht1"), src = n("ghLicht1").src || []; out.push(["ghLicht1", src.length ? src.reduce((a, tid) => a + (timedOf(li, tid) ? (timedDays(li, tid, t0, Date.now(), t0)[t0] || 0) : todaySum([tid], t0) > 0 ? 1 : 0), 0) / src.length : 0]); }
  if (n("ghClean1")) out.push(["ghClean1", junkDay(n("ghClean1"), t0, Date.now()) / 100]);   // ab 1.61: Tageswert Süßes × Junk
  if (n("ghVitami")) { const src = n("ghVitami").src || []; const vi = healthItem("ghVitami"); out.push(["ghVitami", src.length ? src.filter(tid => todaySum([tid], t0) > 0 || coverLeft(vi, tid, t0) > 0).length / src.length : 0]); }   // ab 1.54: Anteil der erledigten Einnahmen
  if (n("ghKoffe1")) out.push(["ghKoffe1", cafScore(cafEff(n("ghKoffe1"), t0)) / 100]);
  if (n("ghMahlz1") && firstEntry(n("ghMahlz1").src || []) < t0 + DAY) { const v = mealDay(t0); if (v != null) out.push(["ghMahlz1", clamp(v / 60, 0, 1)]); }   // 3.82: Tagesziel ab 3 h voll, ohne Eintrag neutral
  for (const id of ["ghEiweis", "ghBallas", "ghObstGe", "ghWasser"]) { const x = n(id), i = healthItem(id); if (x && i) out.push([id, clamp(todaySum(x.src, t0) / i.goal, 0, 1)]); }
  if (typeof fastGoalDay === "function" && fastGoalDay(t0)) out.push(["fast", 1]);   // 2.76: Fasten zählt am Fastentag und am Tag, an dem ein gezähltes Fasten endet, als erfülltes Tagesziel
  if (typeof isFastDay === "function" && isFastDay(t0)) return out.filter(([id, v]) => !FAST_NEUTRAL.includes(id) || (id === "ghVitami" && v >= 1 - 1e-9));   // Fastentag: Essensziele ruhen (2.45)
  if (typeof isFastPart === "function" && isFastPart(t0)) return out.filter(([id, v]) => !FAST_NEUTRAL.includes(id) || v >= 1 - 1e-9);   // Teil-Fastentag (3.05): offene Essensziele ruhen, erfüllte zählen
  return out;
}
const isPerfect = (t0 = dayStart(Date.now())) => { const g = dayGoals(t0); return g.length > 0 && g.every(x => x[1] >= 1 - 1e-9); };
/* nach jedem Eintrag: perfekten Tag prüfen (einmal pro Tag, hängt am Eintrag → Rückgängig nimmt ihn mit) */
function checkPerfect(e) {
  if (!e || e.his) return null; const d0 = dayStart(e.t);
  if (Object.values(LOGS).some(a => a.some(x => x.perf === d0 && x !== e))) return null;
  if (!isPerfect(d0)) return null;
  e.perf = d0; return goldCfg().chests ? addChest(e, 2, "Perfekter Tag") : null;
}
/* Aufgaben einteilen: Gesundheit, Training (harte Sätze), Weitere (zählt woanders), Archiv (zählt nirgends) */
function taskGroups() {
  const health = new Set(HEALTH_ITEMS.flatMap(i => S.nodes[i.id]?.src || []));
  const m = model(), live = id => { const i = m.info[id]; if (!i) return false; const root = i.path[0] || id; return (m.info[root]?.share || 0) > 0 || root === "ghMuskel"; };
  const sets = [], more = [], archive = [];
  for (const t of Object.values(S.tasks)) {
    if (typeof DEV !== "undefined" && t.id === DEV.task) continue;   // 3.69: Softwareanalyse steht in der Arbeit-Karte, nicht im Archiv
    if (t.ba || health.has(t.id) || isLightExtra(t.id) || t.ord || (typeof fastTid === "function" && t.id === fastTid()) || (typeof heatTid === "function" && t.id === heatTid())) continue;   // 2.57: Sauna/Bad steht in der Training-Karte   // Ordnung hat eine eigene Karte (1.76), Wasserfasten eine eigene Zeile (2.45)
    const sf = (t.links || []).some(l => l.sf > 0 && S.nodes[l.node]);
    if (sf) sets.push(t);
    else if (t.id === WORK_TASK || (t.links || []).some(l => S.nodes[l.node] && live(l.node))) more.push(t);
    else archive.push(t);
  }
  return { sets, more, archive };
}
function qBtn(tid, a, label) { return tid ? `<button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="hq" data-id="${esc(tid)}" data-a="${a}">${esc(label)}</button>` : ""; }
const moreBtn = tid => tid ? `<button class="iconbtn" style="flex:none" data-act="${TIME_KIND(tid) ? "timesheet" : "logsheet"}" data-id="${esc(tid)}" aria-label="Eigene Menge oder Uhrzeit">…</button>` : "";
function goalRow(name, sub, frac, btns) {
  return `<div style="display:grid;gap:6px"><div style="display:flex;align-items:center;gap:8px"><div style="flex:1;min-width:0"><div style="font-weight:600;overflow-wrap:anywhere">${name}</div><div class="small muted num">${sub}</div></div>${btns}</div>${frac == null ? "" : bar(frac, "thin")}</div>`;
}
function viewTasks() {
  let h = topbar(`<h2>Erledigen</h2>`) + dqCardHtml() + (typeof arenaTodayHtml === "function" ? arenaTodayHtml() : "");   /* 3.221: Turnier, Wochenduell und Raid liegen im Tab „Arena“, hier nur eine Kurzübersicht */   // 3.203 Wochenduell, 3.204 Raid   // Tägliche Quest (2.23), Turnier (2.46)
  h += weekReviewCardHtml() + nextStepHtml();   // 2.40: Wochenrückblick (Mo–Mi), Nächster Schritt
  const ms = measureHtml();
  const t0 = dayStart(Date.now()), goals = dayGoals(t0), gmap = Object.fromEntries(goals), m = model();
  const done = goals.filter(g => g[1] >= 1 - 1e-9).length, left = Math.round(goals.filter(g => g[0] !== "ghKoffe1" && g[0] !== "fast").reduce((s, g) => s + HEALTH_GOLD * (1 - g[1]), 0));   // Koffein gibt kein Gold
  h += `<div class="sheetcard" style="gap:8px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><h3 style="margin:0">Heute · ${esc(WD[wdOf(Date.now())])}</h3><span class="small muted num">${done} / ${goals.length} Tagesziele</span></div>${bar(goals.length ? done / goals.length : 0)}
    <div class="small muted">${done === goals.length && goals.length ? "Perfekter Tag geschafft!" : `Noch bis zu ${coin}${left} Gold heute. Alle Tagesziele = perfekter Tag mit Truhe.`}</div>${serieLineHtml()}${ms.line}</div>` + ms.card + (typeof devCardHtml === "function" ? devCardHtml() : "");   // 2.40: Serie, Messungen
  const card = (tid, body) => { const i = m.info[tid]; return `<section class="sheetcard" style="gap:14px;--pc:${colorOf(tid)}"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><h3 style="margin:0">${esc(S.nodes[tid]?.name || "")}</h3><button class="link small" data-act="open" data-id="${esc(tid)}" data-tab="held">Level ${Math.floor(i?.level || 0)} · Form ${Math.floor(i?.form ?? 0)}</button></div>${body}</section>`; };   // 2.71: Hinweis auf entfernte Zeilen nicht mehr in Erledigen, nur noch auf der Talentseite
  /* Lymphe & Bewegung */
  const L = S.nodes.ghLymph1, Li = healthItem("ghLymph1");
  if (L && Li) {
    const cov = doseDays(Li, L, t0, t0 + DAY - 1)[t0] || 0;
    let b = goalRow("Tagesdosis", `${fmt(cov * 100)} % von 100 %${cov >= 1.995 ? " 🔥 Maximum" : cov > 1 ? " 🔥" : ""} · Tagesnutzen ${fmt(doseUse(cov) * 100)} · volles Level erst mit 200 %`, Math.min(1, cov), "");
    Li.parts.forEach((p, k) => { if (p.noRow) return; const tids = (L.srcParts || [])[k] || [], tid = tids[0], v = todaySum(tids, t0) + (p.alsoSets && typeof kraftSetsIn === "function" ? kraftSetsIn(t0, t0 + DAY - 1) : 0); /* 3.87: inkl. Kraft-Messungen */ b += goalRow(esc(p.name), `heute ${fmtAmt(v)} ${esc(p.unit)} · allein ${fmtAmt(p.dose)} = 100 %` + (p.note ? `<span class="erk"><br>${esc(p.note)}</span>` : ""), null, qBtn(tid, stepOf(tid), `+${fmtAmt(stepOf(tid))}`) + moreBtn(tid)); });
    h += card("ghLymph1", b);
  }
  /* Schlaf */
  if (S.nodes.ghSchlaf) {
    let b = "";
    const bz = S.nodes.ghBettZt; if (bz) { const tid = firstSrc("ghBettZt"); let last = null; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && (bz.src || []).includes(e.task) && nightKey(e.t) === nightKey(Date.now()) && (!last || e.t > last)) last = e.t;
      b += goalRow("Ins Bett", last ? `heute ${fmtClock(bedHours(last))} Uhr · Nachtwert ${fmt(bedScore(bedHours(last)))}` : "ideal 21–23 Uhr · tippe beim Hinlegen", last ? bedScore(bedHours(last)) / 100 : 0, last ? moreBtn(tid) : qBtn(tid, 1, "Jetzt") + moreBtn(tid)); }
    const wk = wakeCalc(wakeNow()); if (wk && wk.h >= 2) b += goalRow("Aufgewacht", wk.add >= 0.25 ? `Ins Bett ${fmtClock(bedHours(wk.bed))} Uhr · jetzt ${fmtAmt(wk.h)} h Schlaf${wk.have ? ` (${fmtAmt(wk.have)} h schon eingetragen)` : ""}` : `Ins Bett ${fmtClock(bedHours(wk.bed))} Uhr · Schlafdauer eingetragen`, null, (wk.add >= 0.25 ? `<button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="wake">Jetzt</button>` : "") + `<button class="iconbtn" style="flex:none" data-act="wakesheet" aria-label="Aufwachzeit wählen">…</button>`);   // 2.29: Schlafdauer automatisch
    const sl = S.nodes.ghSchDau; if (sl) { const tid = firstSrc("ghSchDau"), v = todaySum(sl.src, t0); b += goalRow("Schlafdauer letzte Nacht", v ? `${fmtAmt(v)} ${esc(S.tasks[tid]?.unit || "h")} · ideal 9 h` : `morgens eintragen${wk && wk.h >= 2 ? " oder „Aufgewacht“" : ""} · ideal 9 h`, gmap.ghSchDau ?? 0, qBtn(tid, stepOf(tid, "ghSchDau"), `+${fmtAmt(stepOf(tid, "ghSchDau"))}`) + moreBtn(tid)); }
    const mz = S.nodes.ghMahlz1; if (mz) { const tid = firstSrc("ghMahlz1"), m = mealLast(t0), bd = mealBed(t0), v = mealDay(t0), bt = fmtClock(bd.h), fast = typeof isFastDay === "function" && isFastDay(t0);
      const sub = fast ? "Fastentag · zählt 100" : m != null ? `heute ${fmtClock(m)} Uhr · <b class="num">${fmtAmt(Math.round(Math.max(0, bd.h - m) * 10) / 10)} h</b> vor ${bt} Uhr${bd.real ? "" : " (geplant)"} · Tageswert ${fmt(v)}`
        : `Küche zu bis <b class="num">${fmtClock(bd.h - 6)}</b> → 100 · bis ${fmtClock(bd.h - 3)} → 60 (Schlaf ${bt} Uhr)`;
      b += goalRow("Letzte Mahlzeit", sub, v == null ? 0 : clamp(v / 60, 0, 1), qBtn(tid, 1, "Jetzt") + moreBtn(tid)); }
    const kf = S.nodes.ghKoffe1; if (kf) { const tid = firstSrc("ghKoffe1"), l = lastCaf(kf, t0), ef = cafEff(kf, t0); b += goalRow("Koffein", (l != null ? `heute zuletzt ${fmtClock(l)} Uhr · heute ${(() => { const a = todaySum([tid], t0); return `<b class="num">≈ ${fmt(a * 100)} mg</b> (${fmtAmt(Math.round(a * 100) / 100)} ${Math.abs(a - 1) < 0.005 ? "Tasse" : "Tassen"} Kaffee)`; })()}` : "heute noch keins") + `<br>${l != null ? "heute noch volle Punkte bis" : "volle Punkte bis"}: ${CAF_QUICK.map(([ic, v]) => { const h = cafUntilToday(kf, t0, v), past = h != null && h < (Date.now() - t0) / 3600e3; return `${ic} ${h == null || past ? "nicht mehr" : cafHm(h)}`; }).join(" · ")} · Kaffee ${(() => { const h = cafUntilToday(kf, t0, 1); return h == null || h < (Date.now() - t0) / 3600e3 ? "nicht mehr" : cafHm(h); })()}${l != null ? '<span class="erk"> · Koffein zählt zusammen</span>' : ` · Pre-Workout ${cafUntil(2)}`}<span class="lchips">${CAF_QUICK.map(([ic, v, nm]) => `<button type="button" class="lchip cchip" data-act="hq" data-id="${esc(tid)}" data-a="${v}" aria-label="${nm} jetzt eintragen" title="${nm}">${ic}</button>`).join("")}</span>`, cafScore(ef) / 100, moreBtn(tid)); }
    for (const id of ["ghLicht1"]) if (S.nodes[id]) { const li = healthItem(id); for (const tid of S.nodes[id].src || []) { const v = todaySum([tid], t0), c = timedOf(li, tid);
      if (c === "screen") { const r = screenNight(tid, nightKey(Date.now())), hm = t => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
        const sub = !r || r.old ? `heute offen · tippe „Jetzt“, wenn Handy, TV und PC weg sind. Kurz „Ins Bett“ oder Aufgaben eintragen zählt nicht.<br>bis „Ins Bett“: 60 min = 100 % · 45 = 94 · 30 = 75 · 15 = 44 %`
          : r.inBed ? `aus ab ${hm(r.off)} · erst nach „Ins Bett“ (${hm(r.bed)}) · zählt 0 %. Wieder am Handy? Erneut tippen.`
          : r.none ? `aus ab ${hm(r.off)} · kein „Ins Bett“ eingetragen · zählt 50 %`
          : r.run ? `aus seit ${hm(r.off)} · bisher ${Math.floor(r.m)} min · zählt jetzt ${fmt(r.v * 100)} %<br>Wieder am Handy? Einfach erneut tippen.`
          : `aus ab ${hm(r.off)} · ${Math.floor(r.m)} min bis „Ins Bett“ · ${fmt(r.v * 100)} %`;
        b += goalRow(esc(S.tasks[tid].name), sub, r && !r.old ? r.v : 0, qBtn(tid, 1, "Jetzt") + moreBtn(tid)); continue; }
      if (c) { const mins = lightMinutes(tid, t0, Date.now())[t0] || 0, got = lightDose(mins), now = Math.round(curveAt(c, hourOf(Date.now())));
        const lm = lightMode(), chip = (k, ic, lbl) => `<button type="button" class="lchip" data-act="lightmode" data-k="${k}" aria-pressed="${!!lm[k]}" aria-label="${lbl}" title="${lbl}">${ic}</button>`;
        b += goalRow(esc(S.tasks[tid].name), `${mins > 0 ? `heute ${fmt(got * 100)} % · ${fmtAmt(Math.round(mins * 10) / 10)} von ${LIGHT_DOSE} min gewertet` : "heute offen · 30 min draußen = 100 %"}<br>jetzt zählt eine Minute ${now} %<span class="erk"> · bis 9 Uhr 100 · 10 Uhr 90 · 11 Uhr 75 · 12 Uhr 60 · 14 Uhr 40 · 16 Uhr 25</span><span class="lchips">${chip("cl", "☁️", "Bewölkt")}${chip("win", "🪟", "Am Fenster")}<span>${lightFactorTxt(lm)}</span></span>`, got, (got < 1 ? qBtn(tid, stepOf(tid), `+${fmtAmt(stepOf(tid))}`) : "") + moreBtn(tid)); }
      else b += goalRow(esc(S.tasks[tid].name), v ? "heute erledigt" : "heute offen", v ? 1 : 0, v ? "" : qBtn(tid, stepOf(tid), "✓")); } }
    h += card("ghSchlaf", b);
  }
  /* Ernährung */
  if (S.nodes.ghErnaeh) {
    const fday = typeof isFastDay === "function" && isFastDay(t0), pday = !fday && typeof isFastPart === "function" && isFastPart(t0);   // Wasserfasten (2.45), Teil-Fastentag (3.05)
    let b = typeof fastRowHtml === "function" ? fastRowHtml() : "";
    if (fday) b += `<div class="small muted">Fastentag: Eiweiß, Ballaststoffe, Obst & Gemüse und Nahrungsergänzung ruhen heute – kein Abzug. Wasser zählt weiter.</div>`;
    if (pday) b += `<div class="small muted">Fasten heute (mindestens 8 h des Tages): offene Essensziele ruhen – kein Abzug; was schon erfüllt ist, zählt weiter. Wasser zählt weiter.</div>`;
    for (const id of ["ghEiweis", "ghBallas", "ghObstGe", "ghWasser"]) { const x = S.nodes[id], i = healthItem(id); if (!x || !i) continue; const tid = firstSrc(id), v = todaySum(x.src, t0), rest = FAST_NEUTRAL.includes(id) && (fday || (pday && v < i.goal - 1e-9));
      b += goalRow(esc(i.name), `${fmtAmt(v)} / ${fmtAmt(i.goal)} ${esc(i.unit.replace("/Tag", ""))}${id === "ghEiweis" ? ` · 1,6 g/kg bei ${fmtAmt(bodyW())} kg` : ""}${rest ? " · ruht (Fastentag)" : ""}`, rest ? null : gmap[id] ?? 0, qBtn(tid, stepOf(tid, id), `+${fmtAmt(stepOf(tid, id))}`) + moreBtn(tid)); }
    const J = S.nodes.ghClean1, Ji = healthItem("ghClean1"); if (J && Ji) { const st = junkStats(J);
      Ji.parts.forEach((p, k) => { const tid = junkPart(J, k)[0]; if (!tid) return; const v = k === 2 ? st.week : todaySum([tid], t0), sc = k === 0 ? curveAt(SWEET_CURVE, v) : k === 1 ? curveAt(JUNK_CURVE, v) : curveAt(ALC_CURVE, v);
        b += goalRow(esc(p.name), k === 2 ? `diese Woche ${fmtAmt(v)} ${v === 1 ? "Glas" : "Gläser"} · Wochenwert ${fmt(sc)}` + (p.hint ? `<br>${esc(p.hint)}` : "") : `heute ${fmtAmt(v)} ${esc(p.unit)} · Tageswert ${fmt(sc)}` + (p.hint ? `<br>${esc(p.hint)}` : ""), sc / 100, qBtn(tid, stepOf(tid), `+${fmtAmt(stepOf(tid))}`) + moreBtn(tid)); }); }
    for (const id of ["ghVitami"]) { const x = S.nodes[id]; if (!x) continue; const xi = healthItem(id); for (const tid of x.src || []) { const v = todaySum([tid], t0), k = everyOf(xi, tid), cl = coverLeft(xi, tid, t0), ok = v || cl > 0;
      const rest = !ok && typeof isFastDay === "function" && (isFastDay(t0) || (typeof isFastPart === "function" && isFastPart(t0)));
      b += goalRow(esc(S.tasks[tid].name), v ? "heute erledigt" + (k > 1 ? ` · reicht ${k} Tage` : "") : cl > 0 ? `gedeckt, noch ${cl} ${cl === 1 ? "Tag" : "Tage"}` : rest ? "ruht (Fastentag)" : k > 1 ? `fällig · alle ${k} Tage` : "heute offen", rest ? null : ok ? 1 : 0, v ? "" : qBtn(tid, stepOf(tid), "✓")); } }
    h += card("ghErnaeh", b);
  }
  /* Haut & Haare (1.48) */
  if (S.nodes.ghHautHa) {
    let b = "";
    for (const id of ["ghDermGe", "ghDermHa"]) { const x = S.nodes[id], i = healthItem(id); if (!x || !i) continue; const tid = firstSrc(id), c = partCount(x.src, rollFrom(Date.now()), Date.now()), due = careDue(x.src, i.per, Date.now()), gv = goldCfg().on ? Math.round(HEALTH_GOLD * careShare(x.src, i.per, Date.now())) : 0;
      b += goalRow(esc(i.name), due ? `erledigt · ${gv ? `jetzt +${gv} Gold, voll` : "wieder offen"} ab ${careDueTxt(due)}` : `offen · ${i.per}× in 7 Tagen`, Math.min(1, c / i.per), (due && !gv ? "" : qBtn(tid, stepOf(tid), "✓")) + moreBtn(tid)); }
    h += card("ghHautHa", b);
  }
  /* Training */
  const G = taskGroups();
  if (S.nodes.ghTraini) {
    let b = "";
    const T = S.nodes.ghTraini, Ti = healthItem("ghTraini");
    if (T && Ti) { const c = trainCov(T, Date.now()), ztid = ((T.srcParts || [])[1] || [])[0];
      b += goalRow("Wochendosis", `${fmt(c.cov * 100)} % · Sätze und Zone 2 ergänzen sich`, c.cov, "");
      const stid = ((T.srcParts || [])[0] || [])[0];
      { const sm = setMode(), sp = setWeekSplit(), spl = SET_GROUPS.filter(g => sp[g[0]]).map(g => `${g[1]} ${fmtAmt(sp[g[0]])}`).join(" · "), sg = setGroup(sm.g);
        const chips = SET_GROUPS.map(([k, ic, nm, ex]) => `<button type="button" class="lchip" data-act="setgroup" data-k="${k}" aria-pressed="${sm.g === k}" aria-label="${esc(nm)}: ${esc(ex)}" title="${esc(nm)}">${ic}</button>`).join("");
        const kh = keepHoldLine();
        b += goalRow("Harte Sätze", `letzte 7 Tage ${fmtAmt(c.sets)}${spl ? ` (${spl})` : ""} · Ziel 40<span class="erk">, zusammen mit Zone 2 = 100 %</span>${kh ? `<br>${kh}` : ""}<span class="lchips">${chips}<span>${sg ? `nächste Sätze: ${sg[1]} ${esc(sg[2])} · ${esc(sg[3])}` : '<span class="erk">Muskelgruppe wählen, dann abhaken · 💪 Arme & Rumpf und 🪽 Seitheben zählen ×0,5</span>'}</span></span>`, null, stid ? qBtn(stid, stepOf(stid), `+${fmtAmt(stepOf(stid))}`) + moreBtn(stid) : ""); }
      if (ztid) { const zm = zoneMode(), zs = zoneWeekSplit(), chip = (k, ic, lbl) => `<button type="button" class="lchip" data-act="zonemode" data-k="${k}" aria-pressed="${!!zm[k]}" aria-label="${lbl}" title="${lbl}">${ic}</button>`;
        const nx = zm.run || zm.hi ? `nächster Eintrag: ${[zm.run ? "Joggen" : "", zm.hi ? "intensiv, zählt doppelt" : ""].filter(Boolean).join(" · ")}` : '<span class="erk">🏃 Joggen · 🔥 intensiv zählt doppelt</span>';
        const parts = [c.heat ? `${fmtAmt(c.heat)} aus Sauna/Bad` : "", zs.run ? `${fmtAmt(zs.run)} Joggen` : "", zs.hi ? `${fmtAmt(zs.hi)} intensiv ×2` : ""].filter(Boolean);
        b += goalRow("Zone 2", `letzte 7 Tage ${fmtAmt(c.zone)} min${parts.length ? ` (davon ${parts.join(", ")})` : ""} · Ziel 300<span class="erk">, zusammen mit Sätzen = 100 %</span><span class="lchips">${chip("run", "🏃", "Joggen")}${chip("hi", "🔥", "Intensiv, zählt doppelt")}<span>${nx}</span></span>`, null, qBtn(ztid, stepOf(ztid), `+${fmtAmt(stepOf(ztid))}`) + moreBtn(ztid)); }
      const lymph = new Set((S.nodes.ghLymph1?.srcParts || []).flat());   // Trampolin steht schon bei Lymphe
      for (const jt of ((T.srcParts || [])[1] || []).slice(1)) if (S.tasks[jt] && !lymph.has(jt)) { const w = partCount([jt], rollFrom(Date.now()), Date.now());
        b += goalRow(esc(S.tasks[jt].name), `letzte 7 Tage ${fmtAmt(w)} ${esc(S.tasks[jt].unit || "min")} · zählt als Zone 2`, null, qBtn(jt, stepOf(jt), `+${fmtAmt(stepOf(jt))}`) + moreBtn(jt)); } }
    if (typeof mbRowHtml === "function") b += mbRowHtml();   // Muskelaufbau-Score (3.171)
    if (typeof heatRowHtml === "function") b += heatRowHtml();   // Sauna / heißes Bad (2.57)
    h += card("ghTraini", b);
  }
  h += koerperCardHtml();   // Körperwerte (2.65)
  if (typeof baTasksHtml === "function") h += baTasksHtml();   // ★ Bonus-Attribut (3.15)
  /* Weitere und Archiv */
  const more = [...G.sets, ...G.more];   // Übungen mit Muskel-Verknüpfung, aber ohne Einheit „Sätze“, landen hier
  if (more.length) h += `<section><div class="sechead"><h3>Weitere</h3><button class="link" data-act="newtask">+ Aufgabe</button></div><div class="list">${more.map(t => taskRow(t)).join("")}</div></section>`;
  else h += `<div style="text-align:right"><button class="link" data-act="newtask">+ Aufgabe</button></div>`;
  h += `<div class="btnrow" style="justify-content:center;gap:18px;margin-top:6px"><button class="link small" data-act="remopen">🔔 Erinnerungen im Kalender</button><button class="link small" data-act="wropen">📜 Wochenrückblick</button></div>`;   // 2.40
  if (G.archive.length) h += `<section><details${UI.archOpen ? " open" : ""} data-ui="archOpen"><summary class="small muted" style="cursor:pointer">Archiv (${G.archive.length}) · zählt nirgends mehr, nur 1 Gold pro Eintrag. Antippen zum Bearbeiten oder Löschen.</summary><div class="list" style="margin-top:8px">${G.archive.sort((a, b) => a.name.localeCompare(b.name)).map(t => taskRow(t)).join("")}</div></details></section>`;
  return h;
}

/* ========== Eintragen-Blätter (ab 1.45) ========== */
/* Vorschau im normalen Eintragen-Blatt: wofür die Aufgabe zählt und wie viel Gold sie bringt */
function healthPreview(t, a, tv) {
  const its = HEALTH_ITEMS.filter(i => (S.nodes[i.id]?.src || []).includes(t.id)); if (!its.length) return "";
  const time = tv ? Math.min(new Date(tv).getTime(), Date.now()) : Date.now(), mk = monthKey(time);
  const e = { id: "preview", t: time, k: "task", task: t.id, a }; (LOGS[mk] = LOGS[mk] || []).push(e);
  let g = 0; try { g = healthGold(e); } finally { LOGS[mk].splice(LOGS[mk].indexOf(e), 1); if (!LOGS[mk].length) delete LOGS[mk]; }
  const where = its.map(i => { const T = HEALTH.find(x => x.id === i.talent) || HEALTH.find(x => x.id === i.id); return `${esc(i.name)}${T && T.id !== i.id ? ` <span class="muted">(${esc(T.name)})</span>` : ""}`; }).join(", ");
  return `<div><b>Zählt für</b><span>${where}</span></div><div class="muted"><span>Gold</span><span class="num">${noGold(t.id) ? "kostet Gold wie XP (1 je 1.000 XP)" : `≈ ${goldTxt(1 + g, true)}`}</span></div>`;
}
/* 3.128 (Pauls Wunsch): „Jetzt“ bei Aufgewacht trägt 10 Minuten früher ein – er geht morgens meist nicht direkt ans Handy. */
const WAKE_OFF = 10 * 60000;
const wakeNow = () => Date.now() - WAKE_OFF;
/* Aufgewacht (2.29): Schlafdauer = Aufwachzeit − letzter „Ins Bett“ in den 16 Stunden davor, auf ¼ Stunde gerundet.
   Stehen für diesen Tag schon Schlaf-Einträge, wird nur der Rest eingetragen (nie doppelt). */
function wakeCalc(t) {
  const bz = S.nodes.ghBettZt, sl = S.nodes.ghSchDau, tid = firstSrc("ghSchDau"); if (!bz || !sl || !tid) return null;
  let bed = null; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && (bz.src || []).includes(e.task) && e.t < t && e.t > t - 16 * 3600e3 && (!bed || e.t > bed)) bed = e.t;
  if (!bed) return null;
  const min = /^min/i.test(S.tasks[tid]?.unit || ""), h = Math.round((t - bed) / 3600e3 * 4) / 4, have = todaySum(sl.src, dayStart(t)) / (min ? 60 : 1);
  return { bed, h, have, add: Math.round(Math.max(0, h - have) * 4) / 4, tid, min };
}
function logWake(t) {
  const w = wakeCalc(t);
  if (!w) { toast("Letzte Nacht fehlt „Ins Bett“. Trag die Schlafdauer bitte selbst ein."); return null; }
  if (w.h < 2 || w.h > 14) { toast(`${fmtAmt(w.h)} h seit „Ins Bett“ – das passt nicht. Trag die Schlafdauer bitte selbst ein.`); return null; }
  if (w.add < 0.25) { toast(`Schon eingetragen: ${fmtAmt(w.have)} h Schlaf.`); return null; }
  return logTask(w.tid, w.min ? Math.round(w.add * 60) : w.add, t);
}
/* Uhrzeit-Blatt für „Ins Bett“, „Koffein“ und „Aufgewacht“ (2.29): nur Tag + Uhrzeit, mit Bewertung */
const TIME_KIND = id => (S.nodes.ghBettZt?.src || []).includes(id) ? "bed" : (S.nodes.ghKoffe1?.src || []).includes(id) ? "caf" : (S.nodes.ghMahlz1?.src || []).includes(id) ? "meal" : null;
function openTimeSheet(tid, force) {
  const t = S.tasks[tid], kind = force || TIME_KIND(tid); if (!t || !kind) return openLogSheet(tid);
  const now = new Date(), hm = d => String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  const def = kind === "bed" ? (now.getHours() >= 12 ? hm(now) : "22:30") : kind === "wake" ? hm(new Date(wakeNow())) : hm(now);
  const days = kind === "bed" ? [["0", now.getHours() >= 12 ? "Heute Nacht" : "Letzte Nacht"], ["1", now.getHours() >= 12 ? "Letzte Nacht" : "Vorletzte Nacht"]] : [["0", "Heute"], ["1", "Gestern"]];
  openSheet(`${sheetHead(kind === "bed" ? "Ins Bett" : kind === "wake" ? "Aufgewacht" : kind === "meal" ? "Letzte Mahlzeit" : "Koffein", kind === "wake" ? "Schlafdauer aus „Ins Bett“" : "Uhrzeit eintragen")}
    <form data-form="timelog" data-id="${esc(tid)}" data-kind="${kind}" style="display:grid;gap:14px">
      <div class="field"><span class="lbl">${kind === "bed" ? "Nacht" : "Tag"}</span><div class="chiprow" role="group">${days.map(([v, l], k) => `<button type="button" data-act="tlday" data-v="${v}" aria-pressed="${k === 0}">${l}</button>`).join("")}</div><input type="hidden" id="tl-day" value="0"></div>
      ${kind === "caf" ? `<div class="field"><span class="lbl">Was</span><div class="chiprow" role="group">${CAF_DOSES.map(([v, l]) => `<button type="button" data-act="tlamt" data-v="${v}" aria-pressed="${v === 1}">${l}</button>`).join("")}</div><input type="hidden" id="tl-amt" value="1"></div>` : ""}
      <div class="field"><label for="tl-time">${kind === "bed" ? "Eingeschlafen um" : kind === "wake" ? "Aufgewacht um" : kind === "meal" ? "Gegessen bis" : "Getrunken um"}</label><input class="input num" type="time" id="tl-time" value="${def}" step="60"></div>
      <div id="tl-prev" class="preview"></div>
      <button class="btn primary" type="submit">Eintragen</button>
    </form>`, { kind: "timelog", id: tid });
  updateTimePreview();
}
/* Zeitpunkt aus Tag-Auswahl + Uhrzeit. Nacht: Uhrzeit vor 12 Uhr gehört zum Folgetag. */
function timeSheetTs() {
  const f = document.querySelector('form[data-form="timelog"]'); if (!f) return null;
  const kind = f.dataset.kind, back = +$("#tl-day").value || 0, [hh, mm] = ($("#tl-time").value || "0:0").split(":").map(Number);
  const now = Date.now(); let base = kind === "bed" ? nightKey(now) : dayStart(now); base -= back * DAY;
  let t = base + (hh * 60 + mm) * 60000; if (kind === "bed" && hh < 12) t += DAY;
  return t;
}
function updateTimePreview() {
  const el = $("#tl-prev"), f = document.querySelector('form[data-form="timelog"]'); if (!el || !f) return;
  const t = timeSheetTs(), kind = f.dataset.kind;
  if (t > Date.now() + 60000) { el.innerHTML = `<div class="muted">Dieser Zeitpunkt liegt in der Zukunft.</div>`; return; }
  if (kind === "wake") { const w = wakeCalc(t); el.innerHTML = !w ? `<div class="muted">In den 16 Stunden davor fehlt „Ins Bett“.</div>` : `<div><span>Ins Bett ${fmtClock(bedHours(w.bed))} Uhr → ${fmtClock(hourOf(t))} Uhr</span><b class="num">${fmtAmt(w.h)} h</b></div><div class="muted"><span>${w.add >= 0.25 ? `wird eingetragen: ${fmtAmt(w.add)} h${w.have ? ` (${fmtAmt(w.have)} h schon da)` : ""}` : "schon eingetragen"}</span></div>`; return; }
  if (kind === "meal") { const d0 = dayStart(t - 5 * 3600e3), m = (t - d0) / 3600e3, bd = mealBed(d0), g = Math.max(0, bd.h - m), sc = mealScore(g);
    el.innerHTML = `<div><span>${fmtDate(t)}, ${fmtClock(hourOf(t))} Uhr · ${fmtAmt(Math.round(g * 10) / 10)} h vor ${fmtClock(bd.h)} Uhr</span><b class="num">Tageswert ${fmt(sc)}</b></div><div class="muted"><span>ab 6 h = 100 · 3 h = 60 (Tagesziel) · ${bd.real ? "Schlafenszeit aus „Ins Bett“" : "Schlafenszeit geplant (So–Do 22, Fr/Sa 23 Uhr)"}</span></div>`; return; }
  if (kind === "bed") { const sc = bedScore(bedHours(t)); el.innerHTML = `<div><span>${fmtDate(t)}, ${fmtClock(bedHours(t))} Uhr</span><b class="num">Nachtwert ${fmt(sc)}</b></div><div class="muted"><span>21–23 Uhr = 100</span><span class="num">≈ ${goldTxt(1 + Math.round(HEALTH_GOLD * sc / 100), true)}</span></div>`; }
  else { const h = (t - dayStart(t)) / 3600e3, kf = S.nodes.ghKoffe1, sc = cafScore(cafEff(kf, dayStart(t), [h, $("#tl-amt")?.value])), more = cafSum(kf, dayStart(t)) > 0;   // 3.11: mit dem, was an dem Tag schon eingetragen ist
    el.innerHTML = `<div><span>${fmtDate(t)}, ${fmtClock(h)} Uhr</span><b class="num">Tageswert ${fmt(sc)}</b></div><div class="muted"><span>${more ? "mit dem Koffein, das an dem Tag schon eingetragen ist" : "Kaffee bis 13:30"} · spät kostet Gold</span></div>`; }
}

/* ========== Aufräumen (1.47, Pauls Wunsch) ==========
   Einmalig: alte Wurzeln „Muskeln (Trainingsreiz)“, „Gesundheit (alt)“, „Status (alt)“ samt Unterpunkten löschen,
   Verknüpfungen auf gelöschte Knoten entfernen, danach alle Archiv-Aufgaben (zählen nirgends) löschen.
   Der Verlauf bleibt vollständig (Einträge tragen ihren Namen). Vorher Sicherung unter grind.backup.pre-aufraeumen. */
function cleanupOld() {
  try { store.set("grind.backup.pre-aufraeumen", JSON.stringify(S)); } catch (e) {}
  const kill = new Set(), walk = id => { kill.add(id); for (const n of Object.values(S.nodes)) if (n.parent === id) walk(n.id); };
  for (const r of ["ghMuskel", "ghAlt001", "stAlt001"]) if (S.nodes[r]) walk(r);
  for (const id of kill) { delete S.nodes[id]; if (S.best) delete S.best[id]; }
  for (const t of Object.values(S.tasks)) t.links = (t.links || []).filter(l => S.nodes[l.node]);
  touch();
  const arch = taskGroups().archive;
  for (const t of arch) delete S.tasks[t.id];
  touch();
  return { nodes: kill.size, tasks: arch.length };
}

/* ========== XP aus Level-Einfluss (ab 1.49) ==========
   Jeder Eintrag (Aufgabe oder Messwert) bekommt XP im Verhältnis zu seinem Einfluss auf das Ziel-Charakterlevel:
   XP = Δ Ziel-Charakterlevel × 10.000. Ziel-Level = Charakterlevel, bei dem die Gesundheits-Talente schon ihre Form
   erreicht hätten (das Level folgt der Form erst in Zyklen). So zählt auch eine Eiweiß-Portion sofort.
   Gespeichert: e.xl (gesamt, mit Zufallsfaktor) und e.xa = [[Attribut, XP], …]. Kann negativ sein (z. B. Koffein spät). */
const XP_PER_LEVEL = 10000;
function targetLevels() {
  const m = model(), out = { char: 0, attr: {} };
  for (const r of m.roots) {
    const i = m.info[r.id]; let L = i.level;
    if (r.id === HEALTH_ATTR && S.hprog) { const kids = m.kids[r.id] || [], tw = kids.reduce((a, c) => a + (m.info[c.id].share || 0), 0); L = tw ? kids.reduce((a, c) => a + (m.info[c.id].form ?? m.info[c.id].level) * (m.info[c.id].share || 0), 0) / tw : L; L = Math.min(100, L + (i.fast || 0) + (i.heat || 0)); }   // 2.45: Fasten-Bonus, 2.57: Wärme-Bonus
    if (r.id === "fdd59cf2" && typeof ordTargetDelta === "function") L = Math.max(0, L + ordTargetDelta(m));   // 2.25: Haus zählt im Ziel sofort, im Level als 7-Tage-Schnitt
    out.attr[r.id] = L; out.char += L * (i.share || 0);
  }
  return out;
}
function levelXp(before, mult = 1) {
  touch(); const after = targetLevels(), m = model(), xa = [];
  for (const id in after.attr) { const d = (after.attr[id] - (before.attr[id] ?? after.attr[id])) * (m.info[id]?.share || 0) * XP_PER_LEVEL * mult; if (Math.abs(d) >= 0.5) xa.push([id, Math.round(d)]); }
  return { xa, xl: xa.reduce((a, v) => a + v[1], 0) };
}
const xpOf = e => e.xl || 0;

/* ========== Körperwerte (2.65) ==========
   Pauls Wunsch: offensichtliche Gesundheitsmarker ergänzen und zyklisch messen. Grundlage: Life's Essential 8 der American Heart Association
   (Verhalten + Werte, je 0–100 Punkte, ungewichteter Schnitt); Taille ÷ Größe nach NICE statt BMI (Muskelmasse). Punkte gleitend zwischen den Stufen.
   Talent „Körperwerte“ = 25 % der Gesundheit, zählt sofort (ohne Zyklen). Gemessen wird per Verlaufseintrag k:"mark".
   Alterung: bis 14 Tage nach der fälligen Messung voll, danach verblassen gute Werte über einen Zyklus auf 50, schlechte bleiben.
   Nie gemessen: neutral, nach 4 Wochen (Blutdruck, Taille) bzw. 3 Monaten (Blutwerte) ab Einführung 50 Punkte.
   Blutzucker: HbA1c (Labor/Einsendetest) oder Nüchtern-Schnitt; Sensor-Schätzwert (GMI) zählt nur unter 5,7 % (überschätzt bei Gesunden, Pauls Regel). */
const KOERPER = "ghKoerpe", KOERPER_W = 95 / 3;   // die übrigen Gesundheits-Talente wiegen zusammen 95 → Körperwerte = 25 %
LOCKS[HEALTH_ATTR][KOERPER] = KOERPER_W;
const plin = (x, A) => { if (x <= A[0][0]) return A[0][1]; for (let k = 1; k < A.length; k++) if (x <= A[k][0]) { const [a, pa] = A[k - 1], [b, pb] = A[k]; return pa + (pb - pa) * (x - a) / (b - a); } return A[A.length - 1][1]; };
const MK_BP_S = [[119, 100], [124.5, 75], [134.5, 50], [149.5, 25], [160, 0]], MK_BP_D = [[79, 100], [84.5, 50], [94.5, 25], [100, 0]];
const MK_WHTR = [[0.5, 100], [0.55, 70], [0.6, 30], [0.65, 15], [0.7, 0]];
const MK_NHDL = [[129, 100], [144.5, 60], [174.5, 40], [204.5, 20], [220, 0]];
const MK_A1C = [[5.6, 100], [6.05, 60], [6.5, 40], [7.45, 30], [8.45, 20], [9.45, 10], [10, 0]], MK_FBG = [[99, 100], [112.5, 60], [126, 40], [200, 0]];
const MK_GRACE = 14;
/* 3.116 (Pauls Wunsch): Körperfett mit Punkten. Gesunde Bereiche für Männer nach Gallagher 2000 (Am J Clin Nutr, aus BMI-Grenzen abgeleitet):
   20–39 Jahre 8–19,9 % gesund, 20–24,9 % erhöht, ab 25 % adipös; 40–59 Jahre je +3; ab 60 je +5. Zu wenig Fett ist auch nicht gesund (unter 8 % fallend).
   Zählt halb (w 0,5), weil Taille ÷ Größe das Bauchfett schon abbildet und Körperfett bei Älteren laut Heart 2014 nichts mehr dazu sagt;
   bei 20–49-Jährigen sagt es Sterblichkeit besser voraus als der BMI (Ann Fam Med 2025). Caliper: Fehler etwa ±3 Prozentpunkte zur DEXA. */
const MK_KFA = [[4, 30], [6, 60], [8, 85], [10, 100], [15, 100], [20, 75], [25, 40], [30, 15], [35, 0]];
const kfaShift = (by) => { const y = by || (S.settings && S.settings.byear), a = y ? new Date().getFullYear() - y : 30; return a >= 60 ? 5 : a >= 40 ? 3 : 0; };
const KFA_SRC = { cal: "Caliper", foto: "Fotovergleich", calfoto: "Caliper + Fotos", bia: "Waage (BIA)", dexa: "DEXA" };
const MARKS = [
  { k: "bp", name: "Blutdruck", every: 30, wait: 28, w: 0.4, scale: "unter 120/80 = 100 · 120–129 = 75 · 130–139 oder 80–89 = 50 · 140–159 oder 90–99 = 25 · ab 160 oder 100 = 0 (der schlechtere Wert zählt)",
    how: "Zu Hause am Oberarm nach 5 Minuten Sitzen: an 3–7 Tagen morgens und abends je 2 Messungen, den Schnitt eintragen." },
  { k: "waist", name: "Taille ÷ Größe", every: 30, wait: 28, w: 0.35, scale: "bis 0,50 = 100 · 0,55 = 70 · 0,60 = 30 · 0,65 = 15 · ab 0,70 = 0",
    how: "Morgens, entspannt ausgeatmet: Maßband waagerecht in der Mitte zwischen unterster Rippe und oberem Beckenrand." },
  { k: "kfa", name: "Körperfett", unit: "%", every: 30, wait: 28, w: 0.25, since: new Date(2026, 11, 22).getTime(),
    scale: "Männer 20–39 Jahre: 10–15 % = 100 · 8 % oder 20 % = 85 bzw. 75 · 25 % = 40 · 30 % = 15 · ab 35 % = 0 · unter 8 % fallend (6 % = 60) · ab 40 Jahren alle Grenzen +3, ab 60 +5",
    how: "Immer gleich messen: morgens, nüchtern, vor dem Training. Caliper mit 3 oder 7 Falten (Jackson-Pollock), jede Falte zweimal, den Schnitt nehmen; zur Kontrolle mit Referenzfotos vergleichen. Caliper liegt etwa ±3 Prozentpunkte neben der DEXA, Waagen (BIA) deutlich ungenauer. Für den Verlauf zählt vor allem: gleiche Methode, gleiche Person, gleiche Uhrzeit." }
];
/* 3.117 (Pauls Wunsch): Blutfette und Blutzucker ohne Punkte – kaum regelmäßig messbar, und Süßes und Fast Food stecken schon in der Ernährung.
   Ihr Anteil geht an die drei Monatswerte: Blutdruck 40 %, Taille ÷ Größe 35 %, Körperfett 25 % (Fett zusammen 60 %, aber Taille vorn, weil sie das Bauchfett zeigt). */
const MARKS_INFO = [
  { k: "weight", name: "Körpergewicht", unit: "kg", how: "Am besten 2–3× pro Woche morgens nüchtern, nach der Toilette. Ein einzelner Wert schwankt um 1–2 kg, erst der Trend über 2–4 Wochen zählt. Er zeigt im Muskelaufbau-Score, ob du genug isst. Dein Eiweiß-Ziel folgt dem Schnitt der letzten 14 Tage (auf ganze kg gerundet)." },   // 3.171
  { k: "lipid", name: "Blutfette (Non-HDL)", unit: "mg/dl", how: "Non-HDL = Gesamtcholesterin minus HDL, z. B. aus einem Einsendetest mit Blutfetten und HbA1c. Werte in mmol/l werden umgerechnet. Nur für den Verlauf." },
  { k: "glu", name: "Blutzucker", unit: "%", how: "Am besten HbA1c aus einem Einsendetest. Ersatz: Schnitt aus mindestens 5 Nüchternmessungen. Ein Sensor-Schätzwert (GMI) liegt bei Gesunden meist etwas über dem HbA1c. Nur für den Verlauf." },
  { k: "rhr", name: "Ruhepuls", unit: "/min", how: "Morgens vor dem Aufstehen oder Wochenschnitt der Uhr. Nur für den Verlauf." },
  { k: "testo", name: "Testosteron", unit: "ng/dl", lab: true, how: "Aus dem Labor, morgens abgenommen. Normbereich steht auf dem Befund. Nur für den Verlauf." },
  { k: "vitd", name: "Vitamin D (25-OH)", unit: "ng/ml", lab: true, how: "Aus dem Labor oder Einsendetest. Normbereich steht auf dem Befund. Nur für den Verlauf." }
];
const markDef = k => MARKS.find(x => x.k === k) || MARKS_INFO.find(x => x.k === k) || null;
const mkWhen = (t, d) => d && d.every >= 365 ? new Date(t).toLocaleDateString("de-DE", { month: "short", year: "numeric" }) : fmtShort(t);   // jährliche Werte mit Jahr
const dec = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toFixed(d).replace(".", ",");
function markPts(e) {
  const v = e.v || [];
  if (e.m === "bp") return Math.min(plin(v[0], MK_BP_S), plin(v[1], MK_BP_D));
  if (e.m === "waist") return v[1] > 0 ? plin(v[0] / v[1], MK_WHTR) : null;
  if (e.m === "lipid") return plin(v[0], MK_NHDL);
  if (e.m === "kfa") return v[0] > 0 ? plin(v[0] - kfaShift(e.by), MK_KFA) : null;   // 3.116
  if (e.m === "glu") return e.src === "gmi" ? (v[0] < 5.7 ? 100 : null) : e.src === "fbg" ? plin(v[0], MK_FBG) : plin(v[0], MK_A1C);
  return null;
}
function markFmt(e) {
  const v = e.v || [], d = markDef(e.m);
  if (e.m === "bp") return `${v[0]}/${v[1]} mmHg`;
  if (e.m === "waist") return `${fmtAmt(v[0])} cm bei ${fmtAmt(v[1])} cm · ${dec(v[0] / v[1], 2)}`;
  if (e.m === "lipid") return `Non-HDL ${fmtAmt(v[0])} mg/dl`;
  if (e.m === "kfa") return `${dec(v[0])} %${e.src && KFA_SRC[e.src] ? ` · ${KFA_SRC[e.src]}` : ""}`;
  if (e.m === "glu") return e.src === "gmi" ? `Sensor (GMI) ${dec(v[0])} %` : e.src === "fbg" ? `nüchtern ${fmtAmt(v[0])} mg/dl` : `HbA1c ${dec(v[0])} %`;
  return `${fmtAmt(v[0])} ${d ? d.unit : ""}${e.inRange == null ? "" : e.inRange ? " · im Normbereich" : " · außerhalb des Normbereichs"}`;
}
let MARK_C = null;
function markEntries() { if (MARK_C && MARK_C.v === ver) return MARK_C.l; const l = []; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "mark") l.push(e); l.sort((a, b) => b.t - a.t); MARK_C = { v: ver, l }; return l; }
function markEval(k, now = Date.now()) {
  const d = markDef(k), all = markEntries().filter(e => e.m === k && e.t <= now), last = all[0] || null;
  if (!d || !d.every) return { d, last, cnt: null, pts: null };
  const cnt = all.find(e => markPts(e) != null) || null;
  if (!cnt) { const from = Math.max(S.markStart || now, d.since || 0) + d.wait * DAY; return { d, last, cnt: null, pts: now >= from ? 50 : null, from, due: true, state: now >= from ? "fehlt" : "neu" }; }
  const p0 = markPts(cnt), dueAt = cnt.t + d.every * DAY, fullTo = dueAt + MK_GRACE * DAY;
  let p = p0; if (now > fullTo && p0 > 50) p = p0 - (p0 - 50) * Math.min(1, (now - fullTo) / (d.every * DAY));
  return { d, last, cnt, p0, pts: p, dueAt, fullTo, due: now >= dueAt, state: now < dueAt ? "ok" : now < fullTo ? "fällig" : "alt" };
}
function markScore(now = Date.now()) { let s = 0, w = 0; for (const d of MARKS) { const p = markEval(d.k, now).pts; if (p == null) continue; s += p * (d.w ?? 1); w += d.w ?? 1; } return w ? s / w : null; }   // 3.116: gewichtet (Körperfett halb)
function markSub(ev) {
  const d = ev.d, gmiNote = ev.last && ev.last.nc && ev.last !== ev.cnt ? ` · neuer Sensorwert ${dec(ev.last.v[0])} % zählt nicht, Einsendetest empfohlen` : "";
  if (!ev.cnt) return (ev.state === "neu" ? `noch nie gemessen · bis ${fmtShort(ev.from)} neutral, danach 50 Punkte` : "noch nie gemessen · zählt mit 50 Punkten") + gmiNote;
  const age = ev.pts < ev.p0 - 0.5 ? ` (war ${Math.round(ev.p0)}, Messung veraltet)` : "";
  return `${markFmt(ev.cnt)} · <b>${Math.round(ev.pts)} Punkte</b>${age} · ${ev.due ? "<b>neue Messung fällig</b>" : `gemessen ${fmtShort(ev.cnt.t)}, nächste ab ${mkWhen(ev.dueAt, d)}`}${gmiNote}`;
}
const markBtn = (k, label = "Eintragen") => `<button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="markopen" data-id="${esc(k)}">${label}</button>`;
function koerperExtra() { const n = MARKS.filter(d => markEval(d.k).cnt).length; return n ? `${n} von ${MARKS.length} Werten gemessen` : "noch nicht gemessen"; }
function koerperCardHtml() {
  if (!S.nodes[KOERPER]) return "";
  const now = Date.now(), s = markScore(now), i = model().info[KOERPER];
  let b = "";
  for (const d of MARKS) { const ev = markEval(d.k, now); b += goalRow(esc(d.name), markSub(ev), ev.pts == null ? null : ev.pts / 100, markBtn(d.k)); }
  const info = MARKS_INFO.map(d => { const l = markEntries().find(e => e.m === d.k); return goalRow(esc(d.name), l ? `${markFmt(l)} · ${fmtShort(l.t)}` : "noch nichts eingetragen", null, markBtn(d.k)); }).join("");
  b += `<details${UI.mkInfo ? " open" : ""} data-ui="mkInfo"><summary class="small muted" style="cursor:pointer">Ohne Punkte, nur Verlauf: Körpergewicht, Blutfette, Blutzucker, Ruhepuls, Testosteron, Vitamin D</summary><div style="display:grid;gap:12px;margin-top:10px">${info}</div></details>`;
  b += `<div class="erk small muted">Punkte nach dem Life's Essential 8 der American Heart Association, Taille nach NICE, Körperfett nach Gallagher 2000, gleitend zwischen den Stufen. Anteile: Blutdruck 40 %, Taille 35 %, Körperfett 25 % (die Taille zeigt das Bauchfett schon mit). Zählt sofort, ohne Zyklen. Ohne neue Messung verblassen gute Werte langsam auf 50, schlechte bleiben bis zur nächsten Messung.</div>`;
  return `<section class="sheetcard" style="gap:14px;--pc:${colorOf(KOERPER)}"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><h3 style="margin:0">Körperwerte</h3><button class="link small" data-act="open" data-id="${KOERPER}" data-tab="held">${s == null ? "noch nicht gemessen" : `Level ${Math.floor(s)}`}${i && i.share ? ` · ${pct(i.share)} der Gesundheit` : ""}</button></div>${b}</section>`;
}
/* fällige Körperwerte für die Karte „Messung fällig“ */
function markDueRows(now = Date.now()) {
  return MARKS.map(d => markEval(d.k, now)).filter(ev => ev.due).map(ev => `<div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b>${esc(ev.d.name)}</b><div class="small muted">${ev.cnt ? `zuletzt ${fmtShort(ev.cnt.t)} · ${ev.d.every >= 365 ? "jährlich" : "monatlich"}` : `noch nie gemessen · ${ev.d.every >= 365 ? "jährlich" : "monatlich"}`}</div></div>${markBtn(ev.d.k)}</div>`).join("");
}
function openMarkSheet(k) {
  const d = markDef(k); if (!d) return;
  const f = (id, label, ph, val = "") => `<div class="field"><label for="${id}">${label}</label><input class="input num" id="${id}" inputmode="decimal" placeholder="${ph}" value="${esc(String(val))}" autocomplete="off"></div>`;
  let body = "";
  if (k === "bp") body = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${f("mk-a", "Oben (systolisch)", "z. B. 122")}${f("mk-b", "Unten (diastolisch)", "z. B. 78")}</div>`;
  else if (k === "waist") body = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${f("mk-a", "Taille (cm)", "z. B. 84")}${f("mk-b", "Körpergröße (cm)", "z. B. 182", S.settings.height || "")}</div>`;
  else if (k === "lipid") body = `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${f("mk-a", "Gesamtcholesterin", "mg/dl oder mmol/l")}${f("mk-b", "HDL", "mg/dl oder mmol/l")}</div>${f("mk-c", "oder Non-HDL direkt", "mg/dl oder mmol/l")}`;
  else if (k === "glu") body = `<div class="field"><label for="mk-src">Messart</label><select class="input" id="mk-src"><option value="hba1c">HbA1c (Labor oder Einsendetest)</option><option value="fbg">Nüchternzucker, Schnitt aus mindestens 5 Morgen</option><option value="gmi">Sensor-Schätzwert (GMI, %)</option></select></div>${f("mk-a", "Wert", "% bzw. mmol/mol · mg/dl bzw. mmol/l")}`;
  else if (k === "kfa") body = `<div class="field"><label for="mk-src">Methode</label><select class="input" id="mk-src">${Object.entries(KFA_SRC).map(([v, n]) => `<option value="${v}"${(S.settings.kfaSrc || "calfoto") === v ? " selected" : ""}>${n}</option>`).join("")}</select></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${f("mk-a", "Körperfett (%)", "z. B. 16,5")}${f("mk-b", "Geburtsjahr (für die Altersgrenzen)", "z. B. 1995", S.settings.byear || "")}</div>`;
  else if (k === "weight") body = f("mk-a", "Gewicht (kg)", "z. B. 80,4");   // 3.171
  else body = f("mk-a", `Wert (${d.unit})`, "") + (d.lab ? `<label class="switch"><span>Laut Befund im Normbereich</span><input type="checkbox" id="mk-norm" checked></label>` : "");
  openSheet(`${sheetHead(d.name, d.every ? "Körperwert eintragen" : "nur für den Verlauf")}
    <form data-form="mark" data-k="${esc(k)}" novalidate style="display:grid;gap:14px">${body}
      <div class="field"><label for="mk-date">Datum der Messung</label><input class="input num" type="date" id="mk-date" value="${new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10)}"></div>
      <div id="mk-prev" class="preview"></div>
      <button class="btn primary" type="submit">Eintragen</button>
      <div class="small muted">${esc(d.how)}${d.scale ? `<br><br><b>Punkte:</b> ${esc(d.scale)}` : ""}</div>
    </form>`, { kind: "mark" });
  updateMarkPreview();
}
/* Formular lesen → Eintrag (ohne id/Zeit) oder Fehlertext */
function readMarkForm(k) {
  const num = id => { const el = $("#" + id); return el && el.value.trim() !== "" ? parseNum(el.value) : null; }, a = num("mk-a"), b = num("mk-b"), c = num("mk-c");
  const e = { k: "mark", m: k, name: markDef(k).name };
  if (k === "bp") { if (!(a >= 70 && a <= 250 && b >= 40 && b <= 150 && a > b)) return "Bitte beide Werte eintragen, z. B. 122 und 78."; e.v = [Math.round(a), Math.round(b)]; }
  else if (k === "waist") { if (!(a >= 40 && a <= 200)) return "Bitte die Taille in cm eintragen."; if (!(b >= 120 && b <= 230)) return "Bitte die Körpergröße in cm eintragen."; e.v = [a, b]; }
  else if (k === "lipid") { const cv = x => x < 20 ? x * 38.67 : x; let nh = c != null ? cv(c) : (a != null && b != null && a > b ? cv(a) - cv(b) : null); if (!(nh >= 30 && nh <= 500)) return "Bitte Gesamtcholesterin und HDL oder Non-HDL eintragen."; e.v = [Math.round(nh)]; }
  else if (k === "glu") { const src = $("#mk-src")?.value || "hba1c"; let v = a; if (v == null || !(v > 0)) return "Bitte einen Wert eintragen."; if (src === "fbg") { if (v < 20) v *= 18.016; if (!(v >= 40 && v <= 400)) return "Nüchternzucker bitte in mg/dl oder mmol/l."; v = Math.round(v); } else { if (v > 20) v = v / 10.929 + 2.15; if (!(v >= 3.5 && v <= 15)) return "HbA1c bitte in % oder mmol/mol."; v = Math.round(v * 100) / 100; } e.src = src; e.v = [v]; if (src === "gmi" && v >= 5.7) e.nc = 1; }
  else if (k === "kfa") { if (!(a >= 3 && a <= 60)) return "Bitte den Körperfettanteil in % eintragen, z. B. 16,5."; if (b != null && !(b >= 1920 && b <= new Date().getFullYear() - 14)) return "Bitte ein gültiges Geburtsjahr eintragen."; e.v = [a]; e.src = $("#mk-src")?.value || "calfoto"; e.by = b; }
  else if (k === "weight") { if (!(a >= 30 && a <= 250)) return "Bitte dein Gewicht in kg eintragen, z. B. 80,4."; e.v = [Math.round(a * 10) / 10]; }   // 3.171
  else { if (!(a > 0)) return "Bitte einen Wert eintragen."; e.v = [a]; if (markDef(k).lab) e.inRange = $("#mk-norm")?.checked ? 1 : 0; }
  return e;
}
function updateMarkPreview() {
  const el = $("#mk-prev"), f = $('form[data-form="mark"]'); if (!el || !f) return;
  const e = readMarkForm(f.dataset.k), d = markDef(f.dataset.k);
  if (typeof e === "string") { el.innerHTML = `<div class="muted">${esc(e)}</div>`; return; }
  const p = markPts(e);
  el.innerHTML = `<div><span>Messung</span><b class="num">${esc(markFmt(e))}</b></div>${d.every ? `<div class="muted"><span>Punkte</span><span class="num">${p == null ? "zählt nicht (Sensorwert ab 5,7 % ist bei Gesunden nicht aussagekräftig, Einsendetest empfohlen)" : Math.round(p)}</span></div>` : ""}`;
}
document.addEventListener("input", ev => { if (ev.target && /^mk-/.test(ev.target.id || "")) updateMarkPreview(); });
document.addEventListener("change", ev => { if (ev.target && /^mk-/.test(ev.target.id || "")) updateMarkPreview(); });
function saveMarkForm(f) {
  const k = f.dataset.k, e = readMarkForm(k); if (typeof e === "string") { toast(e); return; }
  const dv = $("#mk-date")?.value, today = dayStart(Date.now()); let t = Date.now();
  if (dv) { const dd = new Date(dv + "T12:00").getTime(); if (!(dd > 0)) { toast("Bitte ein Datum wählen."); return; } if (dayStart(dd) > today) { toast("Dieses Datum liegt in der Zukunft."); return; } if (dayStart(dd) < today) t = dd; }
  if (k === "waist") S.settings.height = e.v[1];
  if (k === "kfa") { S.settings.kfaSrc = e.src; if (e.by) S.settings.byear = e.by; delete e.by; }
  touch(); const before = targetLevels();
  e.id = uid(); e.t = t; const mk = monthKey(t); (LOGS[mk] = LOGS[mk] || []).push(e);
  if (typeof setChestCause === "function") setChestCause(e);   // 3.08: Truhen, die danach vergeben werden (Rivale überholt …), hängen an dieser Messung
  const lx = levelXp(before); if (lx.xa.length) { e.xa = lx.xa; e.xl = lx.xl; }
  touch(); if (k === "weight") { e.w0 = S.settings.weight; weightSync(); touch(); }   // 3.171: Eiweiß-Ziel folgt dem Gewicht, erst nach der XP-Rechnung
  saveLog(mk); saveState(); closeSheet(); render();
  const p = markPts(e), d = markDef(k), s = markScore();
  toast(`${d.name}: ${markFmt(e)}${d.every ? ` · ${p == null ? "zählt nicht, Einsendetest empfohlen" : `${Math.round(p)} Punkte`}${s != null ? ` · Körperwerte ${Math.floor(s)}` : ""}` : ""}`);
}
