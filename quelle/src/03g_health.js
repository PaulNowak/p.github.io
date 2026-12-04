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
const HEALTH = [
  /* ab 1.34: Lymphe & Bewegung ist EIN Messwert. Jede Aktivität kann den Tagesbedarf allein decken, braucht dafür aber
     unterschiedlich viel. Tagesabdeckung = Summe (Menge ÷ Tagesdosis), höchstens 100 %. Wert = Ø Abdeckung pro Tag. */
  { id: "ghLymph1", name: "Lymphe & Bewegung", w: 25, desc: "Die Lymphe hat keine eigene Pumpe: Muskelbewegung und tiefe Atmung bewegen sie. Jede Aktivität allein kann den Tagesbedarf decken, mehr als 100 % am Tag zählt nicht. Schnitt der letzten 90 Tage.",
    dose: { unit: "% Tagesnutzen", ref: 0, goal: 100, curve: "linear", window: 90, parts: [
      { name: "Schritte", dose: 8000, unit: "Schritte", find: /schritt/i, make: ["Schritte", "Schritte"] },
      { name: "Trampolin", dose: 10, unit: "min", find: /trampolin|rebound/i, make: ["Trampolin", "min"] },
      { name: "Atmung & Mobility", dose: 20, unit: "min", find: /mobility|dehnen|atem|atmung/i, multi: true, make: ["Atmung & Mobility", "min"] },
      { name: "Lymph-Routine", dose: 2, unit: "Mal", find: /gua ?sha|trockenb|lymph|selbstmassage/i, multi: true, make: ["Lymph-Routine (Trockenbürsten, Massage)", "Mal"] } ] } },
  { id: "ghSchlaf", name: "Schlaf", w: 25, desc: "Genug, regelmäßig und gut vorbereitet schlafen.", items: [
    { id: "ghSchDau", name: "Schlafdauer", unit: "h/Nacht", agg: "day", ref: 5, goal: 8, curve: "sleep", w: 35, find: /^schlaf(en)?\b(?!enszeit)/i, make: ["Schlafen", "h"] },
    /* ab 1.39: Einschlafzeit und Regelmäßigkeit aus der Uhrzeit des Eintrags „Ins Bett“ (Nacht = 12 Uhr bis 12 Uhr) */
    { id: "ghBettZt", name: "Einschlafzeit", unit: "% (22–23 Uhr = 100)", agg: "bed", ref: 0, goal: 100, curve: "linear", w: 25, find: /ins bett|zu bett|eingeschlafen/i, make: ["Ins Bett", "Mal"], makeId: "ghBettZt" },
    { id: "ghRegel1", name: "Regelmäßigkeit", unit: "min Streuung", agg: "bedsd", ref: 90, goal: 30, curve: "linear", w: 25, find: /ins bett|zu bett|eingeschlafen/i, make: ["Ins Bett", "Mal"], makeId: "ghBettZt" },
    { id: "ghLicht1", name: "Licht & Bildschirm", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, curve: "linear", w: 15, find: /tageslicht|bildschirm/i, multi: true, avgTasks: true, make: ["Tageslicht am Morgen", "Mal"] } ] },
  { id: "ghErnaeh", name: "Ernährung", w: 25, desc: "Genug Eiweiß, Ballaststoffe, Pflanzen und Wasser, wenig Junk Food und Alkohol, dazu Vitamine und Zink.", items: [
    { id: "ghEiweis", name: "Eiweiß", unit: "g/Tag", agg: "day", ref: 40, goal: 150, curve: "concave", w: 30, find: /eiwei|protein/i, make: ["Eiweiß", "g"] },
    { id: "ghBallas", name: "Ballaststoffe", unit: "g/Tag", agg: "day", ref: 5, goal: 30, curve: "concave", w: 20, find: /ballast/i, make: ["Ballaststoffe", "g"] },
    { id: "ghObstGe", name: "Obst & Gemüse", unit: "Portionen/Tag", agg: "day", ref: 0, goal: 5, curve: "concave", w: 15, find: /obst|gemüse(?!saft)/i, make: ["Obst/Gemüse-Portion", "Portionen"] },
    { id: "ghWasser", name: "Wasser", unit: "L/Tag", agg: "day", ref: 0.5, goal: 3, curve: "concave", w: 15, find: /^wasser\b|^trinken/i, make: ["Wasser", "L"] },
    { id: "ghClean1", name: "Ohne Junk Food & Alkohol", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, curve: "linear", w: 10, find: /kein(e)?\s*(junk|alkohol|süß)/i, multi: true, avgTasks: true, make: ["Kein Junk Food", "Mal"] },
    { id: "ghVitami", name: "Vitamine & Zink", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, curve: "linear", w: 10, find: /vitamin|zink/i, multi: true, make: ["Vitamine", "Mal"] } ] },
  { id: "ghTraini", name: "Training", w: 15, desc: "Der Einsatz im Training. Was daraus an Kraft und Ausdauer wird, zeigen die Attribute Kraft und Ausdauer.", items: [
    { id: "ghReiz01", name: "Trainingsreiz", unit: "%", agg: "train", ref: 0, goal: 95, curve: "linear", w: 70 },
    { id: "ghZone21", name: "Zone 2", unit: "min/Woche", agg: "week", ref: 0, goal: 150, curve: "concave", w: 30, find: /zone ?2/i, make: ["Zone 2", "min"] } ] }
];
/* Talente mit „dose“ sind selbst der Messwert (hängen direkt unter Gesundheit) */
/* Form-Kurven (ab 1.37): In Gesundheit ist „ref“ der Nullpunkt (Form 0), „goal“ = Form 100.
   concave: Form = 100 × (1 − (1 − x)²), x = Anteil zwischen Null und Ziel – die ersten Schritte bringen am meisten
            (Studien: Schritte und Bewegung haben eine steile, dann flache Dosis-Wirkungs-Kurve)
   linear:  Tage pro Woche, jeder Tag zählt gleich viel
   sleep:   umgedrehtes U – unter 5 h 0, 6 h 40, 7 h 75, 7,5–9 h 100, darüber leicht fallend */
const SLEEP_CURVE = [[5, 0], [6, 40], [7, 75], [7.5, 100], [9, 100], [10, 85], [11, 70]];
function healthForm(it, v) {
  if (v == null || v === "" || !isFinite(+v)) return 0; v = +v;
  if (it.curve === "sleep") { const c = SLEEP_CURVE; if (v <= c[0][0]) return 0; for (let k = 1; k < c.length; k++) if (v <= c[k][0]) return c[k - 1][1] + (c[k][1] - c[k - 1][1]) * (v - c[k - 1][0]) / (c[k][0] - c[k - 1][0]); return c[c.length - 1][1]; }
  const x = clamp((v - it.ref) / (it.goal - it.ref), 0, 1);
  return 100 * (it.curve === "concave" ? 1 - (1 - x) * (1 - x) : x);
}
const HEALTH_ITEMS = HEALTH.flatMap(t => t.dose ? [Object.assign({ id: t.id, name: t.name, talent: HEALTH_ATTR, agg: "dose" }, t.dose)] : t.items.map(i => Object.assign({ talent: t.id }, i)));
const HEALTH_OBSOLETE = ["ghSchrit", "ghTrampo", "ghAtemMo", "ghLymRou", "ghKopfPf", "ghKopf01", "ghZaehne", "ghSchZei"];   // Lymph-Einzelwerte bis 1.33, Kopf & Pflege bis 1.37
const healthItem = id => HEALTH_ITEMS.find(i => i.id === id);
LOCKS[HEALTH_ATTR] = Object.fromEntries(HEALTH.map(t => [t.id, t.w]));
for (const t of HEALTH) if (!t.dose) LOCKS[t.id] = Object.fromEntries(t.items.map(i => [i.id, i.w]));
FROZEN.push(HEALTH_ATTR);

/* Betrachteter Zeitraum in Tagen: 28, bei jüngerem Verlauf seit dem ersten Eintrag, mindestens 7 */
/* Kalendertage inkl. heute: 28 (Lymphe & Bewegung 90, ab 1.34), bei jüngerem Verlauf seit dem ersten Eintrag, mindestens 7. Zeitraum beginnt um 0 Uhr. */
function healthDays(now, max = 28) { let first = Infinity; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.t < first) first = e.t; return Math.max(7, Math.min(max, first === Infinity ? 7 : Math.round((dayStart(now) - dayStart(first)) / DAY) + 1)); }
const healthFrom = (now, days) => dayStart(now) - (days - 1) * DAY;
const unitScale = t => /tsd|1\.?000|\bk\b/i.test(t?.unit || "") ? 1000 : 1;   // z. B. Schritte in „Tsd.“
/* Menge je Tag (Tagesbeginn → Summe) für eine Aufgabe im Zeitraum */
function taskDays(tid, from, to) { const out = {}, t = S.tasks[tid], f = unitScale(t); for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && e.t >= from && e.t <= to) { const d = dayStart(e.t); out[d] = (out[d] || 0) + (+e.a || 0) * f; } return out; }
/* Schlaf in Minuten erfasst → Stunden */
const sleepFix = (it, t, v) => it.id === "ghSchDau" && /^min/i.test(t?.unit || "") ? v / 60 : v;
function healthValue(id, now = Date.now()) {
  const it = healthItem(id), n = S.nodes[id]; if (!it) return null;
  if (it.agg === "train") return trainAvg(now) * 100;
  if (it.agg === "bed" || it.agg === "bedsd") { const b = bedStats(n, now); return it.agg === "bed" ? b.score : b.sd; }
  const days = healthDays(now, it.window || 28), from = healthFrom(now, days), src = (n && n.src) || [];
  if (it.agg === "dose") { const cov = doseDays(it, n, from, now); let s = 0; for (const d in cov) s += 1 - (1 - cov[d]) * (1 - cov[d]); return s / days * 100; }   // Tagesnutzen: halbe Dosis = 75 %
  if (it.agg === "day" || it.agg === "week") {
    let sum = 0; for (const tid of src) { const t = S.tasks[tid], m = taskDays(tid, from, now); for (const d in m) sum += sleepFix(it, t, m[d]); }
    return it.agg === "day" ? sum / days : sum / (days / 7);
  }
  /* Tage pro Woche: bei avgTasks Schnitt der Aufgaben, sonst Tage mit irgendeiner der Aufgaben */
  const hit = tid => { const t = S.tasks[tid], m = taskDays(tid, from, now), set = new Set(); for (const d in m) { const g = dailyTarget(t, +d); if (m[d] >= (g != null ? g : 1e-9) - 1e-9 && m[d] > 0) set.add(d); } return set; };
  if (it.avgTasks && src.length) return src.reduce((s, tid) => s + hit(tid).size, 0) / src.length / (days / 7);
  const all = new Set(); for (const tid of src) for (const d of hit(tid)) all.add(d);
  return all.size / (days / 7);
}
/* Tagesabdeckung je Tag: Summe (Menge ÷ Tagesdosis) über alle Teile, höchstens 1. „skip“ = Eintrag, der nicht mitzählt */
function doseDays(it, n, from, to, skip) {
  const raw = {}, parts = (n && n.srcParts) || [];
  it.parts.forEach((p, k) => { for (const tid of parts[k] || []) { const t = S.tasks[tid], f = unitScale(t);
    for (const mk in LOGS) for (const e of LOGS[mk]) if (e !== skip && e.k === "task" && e.task === tid && e.t >= from && e.t <= to) { const d = dayStart(e.t); raw[d] = (raw[d] || 0) + (+e.a || 0) * f / p.dose; } } });
  for (const d in raw) raw[d] = Math.min(1, raw[d]); return raw;
}
/* Einschlafzeit (ab 1.39). Studie UK Biobank (Nikbakhtian 2021, 88.026 Personen): geringstes Herz-Kreislauf-Risiko bei Einschlafen
   22–23 Uhr; 23–24 Uhr +12 %, ab Mitternacht +25 %, vor 22 Uhr +24 % (bei frühem Einschlafen sind Vorerkrankungen als Ursache
   wahrscheinlicher, darum hier milder). Regelmäßigkeit sagt Sterblichkeit sogar besser voraus als Schlafdauer (Windred 2024). */
const BED_CURVE = [[20.5, 30], [21.5, 60], [22, 100], [23, 100], [23.5, 75], [24, 50], [25, 20], [26, 0]];
const nightKey = t => dayStart(t - 12 * 3600e3);                       // Nacht von 12 bis 12 Uhr
const bedHours = t => (t - nightKey(t)) / 3600e3;                         // 22:30 → 22,5; 0:30 → 24,5
function bedScore(h) { const c = BED_CURVE; if (h <= c[0][0]) return c[0][1]; for (let k = 1; k < c.length; k++) if (h <= c[k][0]) return c[k - 1][1] + (c[k][1] - c[k - 1][1]) * (h - c[k - 1][0]) / (c[k][0] - c[k - 1][0]); return 0; }
const fmtClock = h => { const m = Math.round((h % 24) * 60); return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
function bedStats(n, now) {
  const N = healthDays(now), last = {}, src = (n && n.src) || [];
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && src.includes(e.task)) { const k = nightKey(e.t); if (!last[k] || e.t > last[k]) last[k] = e.t; }
  const tonight = nightKey(now), keys = [];
  for (let j = 1; j <= N; j++) keys.push(tonight - j * DAY);
  if (last[tonight]) { keys.pop(); keys.unshift(tonight); }          // heute schon eingetragen: zählt statt der ältesten Nacht
  const hs = keys.filter(k => last[k]).map(k => bedHours(last[k]));
  const score = keys.reduce((s, k) => s + (last[k] ? bedScore(bedHours(last[k])) : 0), 0) / N;
  const avg = hs.length ? hs.reduce((a, b) => a + b, 0) / hs.length : null;
  const sd = hs.length >= 3 ? Math.sqrt(hs.reduce((a, h) => a + (h - avg) * (h - avg), 0) / hs.length) * 60 : null;
  return { score, sd, avg, nights: N, logged: hs.length };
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
function healthGold(e) {
  if (!e || e.k !== "task") return 0;
  let g = 0; const d0 = dayStart(e.t), t = S.tasks[e.task];
  for (const it of HEALTH_ITEMS) {
    const n = S.nodes[it.id]; if (!n || !(n.src || []).includes(e.task) || it.agg === "train" || it.agg === "bedsd") continue;
    if (it.agg === "bed") { const k = nightKey(e.t), first = !Object.values(LOGS).some(a => a.some(x => x !== e && x.k === "task" && (n.src || []).includes(x.task) && nightKey(x.t) === k)); if (first) g += HEALTH_GOLD * bedScore(bedHours(e.t)) / 100; continue; }
    if (it.agg === "dose") { const a = d0, z = e.t; g += HEALTH_GOLD * ((doseDays(it, n, a, z)[d0] || 0) - (doseDays(it, n, a, z, e)[d0] || 0)); continue; }
    const tgt = it.agg === "day" ? it.goal : it.agg === "week" ? it.goal / 7 : (dailyTarget(t, d0) ?? 1);
    if (!(tgt > 0)) continue;
    let before = 0; for (const mk in LOGS) for (const x of LOGS[mk]) if (x !== e && x.k === "task" && x.task === e.task && dayStart(x.t) === d0 && x.t <= e.t) before += +x.a || 0;
    const sc = unitScale(t) * (it.id === "ghSchDau" && /^min/i.test(t?.unit || "") ? 1 / 60 : 1);
    g += HEALTH_GOLD * (Math.min(1, (before + (+e.a || 0)) * sc / tgt) - Math.min(1, before * sc / tgt));
  }
  return Math.round(g);
}

/* Quelle eines Messwerts auf seiner Seite */
function healthSourceHtml(id) {
  const it = healthItem(id), n = S.nodes[id]; if (!it) return "";
  const days = Math.round(healthDays(Date.now(), it.window || 28));
  if (it.agg === "dose") return `<div class="small muted">Jede Aktivität deckt den Tagesbedarf allein, wenn du genug davon machst. Tagesabdeckung = Summe der Anteile, höchstens 100 % pro Tag. Tagesnutzen = 1 − (1 − Abdeckung)², also halbe Dosis = 75 % Nutzen. Wert = Ø Tagesnutzen der letzten ${days} Tage, Tage ohne Eintrag zählen 0 %.</div>
    <div class="small" style="display:grid;gap:4px">${it.parts.map((p, k) => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${esc(p.name)} <span class="muted">(${((n.srcParts || [])[k] || []).map(tid => S.tasks[tid] ? esc(S.tasks[tid].name) : "").filter(Boolean).join(", ") || "keine Aufgabe"})</span></span><b class="num" style="flex:none">${fmtAmt(p.dose)} ${esc(p.unit)} = 100 %</b></div>`).join("")}</div>
    <div class="small muted">Ein voll gedeckter Tag = ${HEALTH_GOLD} Gold.</div>`;
  if (it.agg === "bed" || it.agg === "bedsd") { const b = bedStats(n, Date.now()), names = (n.src || []).map(tid => S.tasks[tid] ? `„${esc(S.tasks[tid].name)}“` : "").filter(Boolean).join(", ") || "keine Aufgabe";
    return `<div class="small muted">Aus der Uhrzeit deines Eintrags ${names}: Trag ihn ein, wenn du ins Bett gehst (oder nachträglich mit Uhrzeit). Eine Nacht geht von 12 bis 12 Uhr. Letzte ${b.nights} Nächte, davon ${b.logged} eingetragen${b.logged ? `, Ø ${fmtClock(b.avg)} Uhr, Streuung ${fmt(b.sd ?? 0)} min` : ""}.</div>
    <div class="small muted">${it.agg === "bed" ? `Nachtwert: 22–23 Uhr = 100 · 21:30 = 60 · 23:30 = 75 · 0 Uhr = 50 · 1 Uhr = 20 · ab 2 Uhr = 0 · Nacht ohne Eintrag = 0. ${HEALTH_GOLD} Gold × Nachtwert.` : "Streuung = Standardabweichung der Einschlafzeiten. 30 min oder weniger = Form 100, 90 min oder mehr = 0. Ab 3 eingetragenen Nächten."}</div>`; }
  if (it.agg === "train") return `<div class="small muted">Aus deinen harten Sätzen: Trainingsreiz aller Muskeln, Schnitt der letzten 4 Wochen. Sätze trägst du wie bisher ein.</div>`;
  const names = (n.src || []).map(tid => S.tasks[tid] ? `„${esc(S.tasks[tid].name)}“` : null).filter(Boolean).join(", ") || "keine Aufgabe gefunden";
  const how = it.agg === "day" ? "Summe ÷ Tage" : it.agg === "week" ? "Summe ÷ Wochen" : it.avgTasks ? "Tage mit erledigter Aufgabe pro Woche, Schnitt der Aufgaben" : "Tage pro Woche mit mindestens einer der Aufgaben (bei Dailies: Tagesziel erreicht)";
  return `<div class="small muted">Automatisch aus ${names}. ${how}, letzte ${days} Tage. Du trägst nur die Aufgaben ein, 1 Tagesziel = ${HEALTH_GOLD} Gold.</div>`;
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
  ga.kind = "container"; ga.desc = "Verhalten im Alltag, Schnitt der letzten 28 Tage: Lymphe & Bewegung, Schlaf, Ernährung, Training. Ergebnisse stehen bei Kraft, Ausdauer, Status und Freiheit.";
  HEALTH.forEach((t, k) => { S.nodes[t.id] = Object.assign(S.nodes[t.id] || {}, { id: t.id, name: t.name, parent: HEALTH_ATTR, weight: 0, order: k, kind: "container", xp: 0, desc: t.desc }); });
  /* Aufgaben zuordnen: passende vorhandene Aufgaben (Dailies zuerst), sonst neu anlegen */
  const tasks = Object.values(S.tasks);
  const findTasks = (x, key) => { if (!x.find) return []; const hits = Object.values(S.tasks).filter(t => x.find.test(t.name || "")).sort((a, b) => (isDaily(b) ? 1 : 0) - (isDaily(a) ? 1 : 0));
    let src = (x.multi ? hits : hits.slice(0, 1)).map(t => t.id);
    if (!src.length && x.make) { const tid = "t" + key; S.tasks[tid] = S.tasks[tid] || { id: tid, name: x.make[0], unit: x.make[1], tag: "ohne", links: [], count: 0 }; src = [tid]; }
    return src; };
  const legacy = { 0: "ghSchrit", 1: "ghTrampo", 2: "ghAtemMo", 3: "ghLymRou" };   // in 1.33 angelegte Aufgaben weiter nutzen
  for (const it of HEALTH_ITEMS) {
    let src = [], extra = {};
    if (it.agg === "dose") { const sp = it.parts.map((p, k) => findTasks(p, legacy[k] && it.id === "ghLymph1" ? legacy[k] : it.id + k)); extra = { srcParts: sp }; src = [...new Set(sp.flat())]; }
    else src = findTasks(it, it.makeId || it.id);
    S.nodes[it.id] = Object.assign(S.nodes[it.id] || {}, { id: it.id, name: it.name, parent: it.talent, weight: 0, order: it.agg === "dose" ? HEALTH.findIndex(t => t.id === it.id) : HEALTH_ITEMS.filter(x => x.talent === it.talent).indexOf(it), kind: "wert", ref: it.ref, goal: it.goal, unit: it.unit, src, xp: 0 }, extra);
    if (it.agg === "dose") S.nodes[it.id].desc = HEALTH.find(t => t.id === it.id).desc;
    const v = healthValue(it.id); S.nodes[it.id].cur = v == null ? null : Math.round(v * 10) / 10; S.nodes[it.id].hist = v == null ? [] : [[Date.now(), S.nodes[it.id].cur]];
  }
}

/* ========== Entwicklung in Zyklen (ab 1.35) ==========
   Die Messwerte zeigen deine FORM (wie gut du gerade lebst). Das LEVEL jedes Gesundheits-Talents folgt der Form nur
   Schritt für Schritt: Am Ende jedes 28-Tage-Zyklus steigt es um höchstens eine Stufe, die oben kleiner wird.
   Start Level 20. Mit voller Form: 20 → 100 in 14 Zyklen (≈ 13 Monate).
     Level unter 50: +8 · 50–75: +6 · 75–90: +5 · ab 90: +4 pro Zyklus (nie über die Form hinaus)
   Liegt die Form unter dem Level, sinkt es um die Hälfte des Abstands, höchstens 4 pro Zyklus. */
const HPROG = { start: 20, cycle: 28, down: 4 };
const hpCap = L => L < 50 ? 8 : L < 75 ? 6 : L < 90 ? 5 : 4;
const hpStep = (L, form) => form > L ? Math.min(hpCap(L), form - L) : -Math.min(HPROG.down, (L - form) / 2);
const isHealthTalent = id => HEALTH.some(t => t.id === id);
/* Form eines Talents zum Zeitpunkt t (ohne model()) */
function talentForm(tid, t) {
  const T = HEALTH.find(x => x.id === tid); if (!T) return 0;
  const lv = it => S.nodes[it.id] ? healthForm(it, healthValue(it.id, t)) : 0;
  if (T.dose) return lv(HEALTH_ITEMS.find(i => i.id === T.id));
  const items = HEALTH_ITEMS.filter(i => i.talent === tid), tw = items.reduce((s, i) => s + i.w, 0);
  return items.reduce((s, i) => s + lv(i) * i.w, 0) / tw;
}
const hpLevel = tid => S.hprog?.t?.[tid]?.L ?? HPROG.start;
const hpCycleEnd = k => S.hprog.start + k * HPROG.cycle * DAY;   // Ende von Zyklus k (1, 2, …)
/* Abgeschlossene Zyklen auswerten (auch nachträglich, wenn die App länger zu war) */
function healthTick(now = Date.now()) {
  if (!S || !S.hprog) return null;
  const news = [];
  while (hpCycleEnd(S.hprog.done + 1) <= now) {
    const k = S.hprog.done + 1, end = hpCycleEnd(k) - 1, row = [];
    for (const T of HEALTH) {
      const st = S.hprog.t[T.id] = S.hprog.t[T.id] || { L: HPROG.start, hist: [] };
      const form = talentForm(T.id, end), d = hpStep(st.L, form), L1 = Math.round(clamp(st.L + d, 0, 100) * 10) / 10;
      row.push([T.id, st.L, L1, Math.round(form * 10) / 10, d >= hpCap(st.L) - 1e-9]);
      st.hist = (st.hist || []).concat([[end, Math.round(form * 10) / 10, L1]]).slice(-40); st.L = L1;
    }
    S.hprog.done = k; news.push({ k, row });
  }
  if (!news.length) return null;
  /* Truhe für den letzten Zyklus: Aufstieg gewöhnlich, ab 3 vollen Stufen selten, alle 5 voll episch */
  const last = news[news.length - 1], up = last.row.filter(r => r[2] > r[1]).length, full = last.row.filter(r => r[4]).length;
  if (up && goldCfg().chests) addChest(S, full === HEALTH.length ? 3 : full >= 3 ? 2 : 1, `Gesundheit: Zyklus ${last.k} abgeschlossen`);
  S.hprog.news = last; touch();
  if (S.best) { const m = model(); for (const T of HEALTH) { const L = Math.floor(m.info[T.id]?.level || 0); if (L > (S.best[T.id] ?? -1)) S.best[T.id] = L; } const C = Math.floor(m.level); if (C > (S.best.__char ?? -1)) S.best.__char = C; const G = Math.floor(m.info[HEALTH_ATTR]?.level || 0); if (G > (S.best[HEALTH_ATTR] ?? -1)) S.best[HEALTH_ATTR] = G; }
  store.set(KEY_STATE, JSON.stringify(S));
  return news;
}
/* Kasten auf der Talent-Seite: Zyklus, Form, Prognose */
function hpBoxHtml(tid) {
  const m = model(), i = m.info[tid], L = hpLevel(tid), form = i.form ?? 0, k = S.hprog.done + 1;
  const end = hpCycleEnd(k), day = Math.min(HPROG.cycle, Math.floor((Date.now() - hpCycleEnd(k - 1)) / DAY) + 1), d = hpStep(L, form);
  const hist = (S.hprog.t[tid]?.hist || []).slice(-6);
  return `<div class="sheetcard small" style="gap:8px"><div class="eyebrow">Entwicklung · Zyklus ${k} · Tag ${day}/${HPROG.cycle}</div>
    <div class="kv"><div class="stat"><b class="num">${fmt1(L)}</b><span>Level</span></div><div class="stat"><b class="num">${fmt1(form)}</b><span>Form jetzt</span></div><div class="stat"><b class="num"${d >= 0 ? ' style="color:var(--good, #5BD66F)"' : ' style="color:var(--warn)"'}>${d >= 0 ? "+" : "−"}${fmt1(Math.abs(d))}</b><span>am ${fmtDate(end)}</span></div></div>
    <div class="muted">Das Level folgt deiner Form am Ende jedes Zyklus, höchstens +${hpCap(L)} (Stufe ${L < 50 ? "unter 50" : L < 75 ? "50–75" : L < 90 ? "75–90" : "ab 90"}). Liegt die Form darunter, sinkt es um die Hälfte des Abstands, höchstens ${HPROG.down}. Mit voller Form dauert 20 → 100 etwa 13 Monate.</div>
    ${hist.length ? `<div class="muted num">Bisher: ${hist.map(h => `${fmtDate(h[0]).slice(0, 6)} Form ${fmt1(h[1])} → ${fmt1(h[2])}`).join(" · ")}</div>` : ""}</div>`;
}
