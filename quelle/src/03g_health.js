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
  { id: "ghLymph1", name: "Lymphe & Bewegung", w: 25, desc: "Die Lymphe hat keine eigene Pumpe: Muskelbewegung und tiefe Atmung bewegen sie. Am meisten bringt Bewegung über den ganzen Tag.", items: [
    { id: "ghSchrit", name: "Schritte", unit: "Schritte/Tag", agg: "day", ref: 5000, goal: 10000, w: 40, find: /schritt/i, make: ["Schritte", "Schritte"] },
    { id: "ghTrampo", name: "Trampolin", unit: "min/Tag", agg: "day", ref: 0, goal: 10, w: 25, find: /trampolin|rebound/i, make: ["Trampolin", "min"] },
    { id: "ghAtemMo", name: "Atmung & Mobility", unit: "min/Tag", agg: "day", ref: 0, goal: 10, w: 20, find: /mobility|dehnen|atem|atmung/i, multi: true, make: ["Atmung & Mobility", "min"] },
    { id: "ghLymRou", name: "Lymph-Routine", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, w: 15, find: /gua ?sha|trockenb|lymph|selbstmassage/i, multi: true, make: ["Lymph-Routine (Trockenbürsten, Massage)", "Mal"] } ] },
  { id: "ghSchlaf", name: "Schlaf", w: 25, desc: "Genug, regelmäßig und gut vorbereitet schlafen.", items: [
    { id: "ghSchDau", name: "Schlafdauer", unit: "h/Nacht", agg: "day", ref: 7, goal: 8, w: 50, find: /^schlaf(en)?\b(?!enszeit)/i, make: ["Schlafen", "h"] },
    { id: "ghSchZei", name: "Schlafenszeit eingehalten", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, w: 25, find: /schlafenszeit|ins bett/i, make: ["Schlafenszeit eingehalten", "Mal"] },
    { id: "ghLicht1", name: "Licht & Bildschirm", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, w: 25, find: /tageslicht|bildschirm/i, multi: true, avgTasks: true, make: ["Tageslicht am Morgen", "Mal"] } ] },
  { id: "ghErnaeh", name: "Ernährung", w: 25, desc: "Genug Eiweiß, Ballaststoffe, Pflanzen und Wasser, wenig Junk Food und Alkohol.", items: [
    { id: "ghEiweis", name: "Eiweiß", unit: "g/Tag", agg: "day", ref: 60, goal: 150, w: 30, find: /eiwei|protein/i, make: ["Eiweiß", "g"] },
    { id: "ghBallas", name: "Ballaststoffe", unit: "g/Tag", agg: "day", ref: 15, goal: 30, w: 20, find: /ballast/i, make: ["Ballaststoffe", "g"] },
    { id: "ghObstGe", name: "Obst & Gemüse", unit: "Portionen/Tag", agg: "day", ref: 2, goal: 5, w: 20, find: /obst|gemüse(?!saft)/i, make: ["Obst/Gemüse-Portion", "Portionen"] },
    { id: "ghWasser", name: "Wasser", unit: "L/Tag", agg: "day", ref: 1.5, goal: 3, w: 15, find: /^wasser\b|^trinken/i, make: ["Wasser", "L"] },
    { id: "ghClean1", name: "Ohne Junk Food & Alkohol", unit: "Tage/Woche", agg: "days", ref: 3, goal: 7, w: 15, find: /kein(e)?\s*(junk|alkohol|süß)/i, multi: true, avgTasks: true, make: ["Kein Junk Food", "Mal"] } ] },
  { id: "ghTraini", name: "Training", w: 15, desc: "Der Einsatz im Training. Was daraus an Kraft und Ausdauer wird, zeigen die Attribute Kraft und Ausdauer.", items: [
    { id: "ghReiz01", name: "Trainingsreiz", unit: "%", agg: "train", ref: 0, goal: 95, w: 70 },
    { id: "ghZone21", name: "Zone 2", unit: "min/Woche", agg: "week", ref: 0, goal: 150, w: 30, find: /zone ?2/i, make: ["Zone 2", "min"] } ] },
  { id: "ghKopfPf", name: "Kopf & Pflege", w: 10, desc: "Ruhe, Menschen und tägliche Pflege.", items: [
    { id: "ghKopf01", name: "Kopf & Beziehungen", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, w: 50, find: /meditat|lesen|familie|freunde/i, multi: true, make: ["Meditation", "min"] },
    { id: "ghZaehne", name: "Zähne", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, w: 25, find: /zähne|zahn/i, make: ["Zähne putzen", "Mal"] },
    { id: "ghVitami", name: "Vitamine & Zink", unit: "Tage/Woche", agg: "days", ref: 0, goal: 7, w: 25, find: /vitamin|zink/i, multi: true, make: ["Vitamine", "Mal"] } ] }
];
const HEALTH_ITEMS = HEALTH.flatMap(t => t.items.map(i => Object.assign({ talent: t.id }, i)));
const healthItem = id => HEALTH_ITEMS.find(i => i.id === id);
LOCKS[HEALTH_ATTR] = Object.fromEntries(HEALTH.map(t => [t.id, t.w]));
for (const t of HEALTH) LOCKS[t.id] = Object.fromEntries(t.items.map(i => [i.id, i.w]));
FROZEN.push(HEALTH_ATTR);

/* Betrachteter Zeitraum in Tagen: 28, bei jüngerem Verlauf seit dem ersten Eintrag, mindestens 7 */
function healthDays(now) { let first = Infinity; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.t < first) first = e.t; return Math.max(7, Math.min(28, first === Infinity ? 7 : (now - first) / DAY)); }
const unitScale = t => /tsd|1\.?000|\bk\b/i.test(t?.unit || "") ? 1000 : 1;   // z. B. Schritte in „Tsd.“
/* Menge je Tag (Tagesbeginn → Summe) für eine Aufgabe im Zeitraum */
function taskDays(tid, from, to) { const out = {}, t = S.tasks[tid], f = unitScale(t); for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && e.t >= from && e.t <= to) { const d = dayStart(e.t); out[d] = (out[d] || 0) + (+e.a || 0) * f; } return out; }
/* Schlaf in Minuten erfasst → Stunden */
const sleepFix = (it, t, v) => it.id === "ghSchDau" && /^min/i.test(t?.unit || "") ? v / 60 : v;
function healthValue(id, now = Date.now()) {
  const it = healthItem(id), n = S.nodes[id]; if (!it) return null;
  if (it.agg === "train") return trainAvg(now) * 100;
  const days = healthDays(now), from = now - days * DAY, src = (n && n.src) || [];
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
    const n = S.nodes[it.id]; if (!n || !(n.src || []).includes(e.task) || it.agg === "train") continue;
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
  const days = Math.round(healthDays(Date.now()));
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
  ga.kind = "container"; ga.desc = "Verhalten im Alltag, Schnitt der letzten 28 Tage: Lymphe & Bewegung, Schlaf, Ernährung, Training, Kopf & Pflege. Ergebnisse stehen bei Kraft, Ausdauer, Status und Freiheit.";
  HEALTH.forEach((t, k) => { S.nodes[t.id] = Object.assign(S.nodes[t.id] || {}, { id: t.id, name: t.name, parent: HEALTH_ATTR, weight: 0, order: k, kind: "container", xp: 0, desc: t.desc }); });
  /* Aufgaben zuordnen: passende vorhandene Aufgaben (Dailies zuerst), sonst neu anlegen */
  const tasks = Object.values(S.tasks);
  for (const it of HEALTH_ITEMS) {
    let src = [];
    if (it.find) {
      const hits = tasks.filter(t => it.find.test(t.name || "")).sort((a, b) => (isDaily(b) ? 1 : 0) - (isDaily(a) ? 1 : 0));
      src = (it.multi ? hits : hits.slice(0, 1)).map(t => t.id);
      if (!src.length && it.make) { const tid = "t" + it.id; S.tasks[tid] = S.tasks[tid] || { id: tid, name: it.make[0], unit: it.make[1], tag: "ohne", links: [], count: 0 }; src = [tid]; }
    }
    S.nodes[it.id] = Object.assign(S.nodes[it.id] || {}, { id: it.id, name: it.name, parent: it.talent, weight: 0, order: HEALTH_ITEMS.filter(x => x.talent === it.talent).indexOf(it), kind: "wert", ref: it.ref, goal: it.goal, unit: it.unit, src, xp: 0 });
    const v = healthValue(it.id); S.nodes[it.id].cur = Math.round(v * 10) / 10; S.nodes[it.id].hist = [[Date.now(), S.nodes[it.id].cur]];
  }
}
