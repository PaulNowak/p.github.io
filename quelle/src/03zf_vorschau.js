/* ========== Vorschau mit Beispiel-Charakteren (3.227, Pauls Wunsch, 30.12.2026) ==========
   Ersetzt die Appvorschau aus 3.122 (eigene Daten, teilweise verdeckt). Wer die Vorschau einschaltet, wählt einen Stereotyp aus PV_CHARS; die App
   lädt neu und zeigt überall nur dessen Daten: Level, Historie, Erledigen, Arena, Haus, Schatz.
   - Eigene Daten: In der Vorschau liest store nur aus PV_MEM. Der echte Stand, der Verlauf, das Profilbild und die Sicherungen werden gar nicht erst
     geladen. Einzige Ausnahme auf Pauls Wunsch: eigene Namen und Bilder der Rivalen sowie Bilder der Pokémon (Spielfiguren, keine persönlichen Angaben).
   - Gebaut wird der Spielstand beim Start aus festen Vorgaben und festem Zufall je Charakter, immer bezogen auf heute. Dadurch sieht die Vorschau an
     jedem Tag gleich aus und wirkt nie veraltet. Turnier, Wochenduell und Raid rechnen die normalen Regeln der App (Uhr dabei kurz zurückgestellt).
   - Spielwiese: Alles lässt sich antippen und eintragen, gespeichert wird nichts. Neu laden = wieder der Ausgangszustand.
   PV.tour0 / PV.seed: Start und Auslosung des Turniers der Vorschau (tourFirst, tourCreate). */
const PV = { tour0: 0, seed: 0, days: 63, hist: 182 };
const pvChar = () => PV_CHARS.find(c => c.id === PREVIEW) || PV_CHARS[0];
const pvU = s => hashStr(s + ":pv~");   // fester Zufall 0–1; der Anhang verteilt auch bei fortlaufenden Nummern gut
function pvRnd(seed) { let a = Math.floor(hashStr(seed) * 4294967296) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* Eigene Rivalen (Namen, Beinamen, Bilder) bleiben auch in der Vorschau (Pauls Wunsch, 30.12.2026). Nur gelesen – Änderungen in der Vorschau landen in PV_MEM */
function pvRivalPics() {
  const out = {}; try { const E = RVDB.fill(JSON.parse(localStorage.getItem(KEY_RIVALS) || "{}") || {});
    for (const id in E) if (E[id] && !/^pk:/.test(id)) out[id] = Object.assign({}, E[id]); } catch (e) {}
  for (const [id, name] of [["rvA1", "Katsuki Bakugo"], ["rvA2", "Sung Jinwoo"]]) if (!(out[id] || {}).name) out[id] = Object.assign(out[id] || {}, { name });   // ohne eigenen Namen: so nennt sie auch der Saga-Text der App
  return out;
}
const pvAvatar = P => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P.bg[1]}"/><stop offset="1" stop-color="${P.bg[0]}"/></linearGradient></defs><rect width="120" height="120" fill="url(#g)"/><text x="60" y="60" dy=".36em" font-size="62" text-anchor="middle">${P.ic}</text></svg>`);

/* Einstieg aus loadAll(). Schlägt der Aufbau fehl, bleibt S leer und es erscheint pvErrorHtml – nie der echte Stand. */
function pvLoad() {
  const keep = { now: Date.now, rnd: Math.random, tmo: window.setTimeout, rng }, real = Date.now(); let clock = real;
  S = null; LOGS = {}; AVATAR = null;
  try {
    Date.now = () => clock; Math.random = rng = pvRnd("pv:" + pvChar().id); window.setTimeout = () => 0;   // fester Zufall, keine Meldungen aus dem Aufbau
    pvBuild(pvChar(), real, t => { clock = t; touch(); });
  } catch (e) { console.error(e); S = null; LOGS = {}; AVATAR = null; }
  finally { Date.now = keep.now; Math.random = keep.rnd; window.setTimeout = keep.tmo; rng = keep.rng; }
  touch();
}

/* ---------- Grundgerüst: Attribute, Messwerte, Aufgaben ---------- */
function pvConfig(P) {   // Vorgaben, die sonst fest im Code stehen und zu Pauls Haushalt und Beruf gehören
  FIN_BASE_EXP = P.base; HOUSE_PERS = P.pers; WATER_PER_DAY = 2 * P.pers; CAR_BASE_RATE = P.carRate;
  Object.assign(DEV, P.dev ? { name: P.dev.name, ic: P.dev.ic, note: P.dev.note } : { name: "Berufliche Arbeit", ic: "💼", note: "" });
  ORD_FLOORS.splice(0, ORD_FLOORS.length, ...P.haus.floors); ORD_ZONES.splice(0, ORD_ZONES.length, ...P.haus.zones.map((z, i) => ["pz" + i, z[0], z[1]])); ORD_TASKS.length = 0;
  ORD_FOCUS.splice(0, ORD_FOCUS.length, ...P.haus.floors.map(f => f[0]));
  const nm = { ghDermGe: "Gesichtspflege", ghDermHa: "Haare & Bart" }, hd = "Pflege mit festem Wochenrhythmus.";
  for (const it of HEALTH_ITEMS) if (nm[it.id]) it.name = nm[it.id];
  for (const T of HEALTH) if (T.id === "ghHautHa") { T.desc = hd; for (const it of T.items) if (nm[it.id]) it.name = nm[it.id]; }
  const T0 = dayStart(Date.now()); PV.tour0 = dayAdd(T0, 1 - P.tour.day); PV.seed = Math.floor(hashStr("tour:" + P.id) * 4294967296) || 1;
  RAID.first = dayAdd(weekStart(Date.now()), -7 * RAID.every * 6);   // diese Woche läuft ein Raid
}
function pvBase(P, start) {
  S = emptyState(P.name); S.createdAt = 0;   // bis zum Ende 0: Migrationen und Ticks halten still
  S.character = { name: P.name, title: "", startDate: toDateInput(start) };
  Object.assign(S.settings, { theme: "dark", accent: P.accent, weight: P.kg, height: P.cm, byear: new Date(start).getFullYear() - P.age });
  const N = S.nodes, node = (id, name, parent, kind, x) => { N[id] = Object.assign({ id, name, parent, weight: 0, order: Object.keys(N).length, xp: 0, kind }, x); };
  node("8ade31d0", "Kraft", null, "container", { color: 1 }); node("181f50d7012026", "Kraft", "8ade31d0", "container");
  for (const [id, name, ref, goal] of PV_KRAFT) node(id, name, "181f50d7012026", "wert", { ref, goal, unit: "kg", cur: P.kraft[id][1], decay: { rate: 0.08, mode: "abs" }, desc: "Bestes Gewicht für eine saubere Wiederholung. Klimmzüge und Dips mit Körpergewicht." });
  node("S1", "Ausdauer", null, "container", { color: 2 }); node("281f50d7012026", "Ausdauer", "S1", "container");
  for (const [id, name, ref, goal, unit] of PV_AUS) node(id, name, "281f50d7012026", "wert", { ref, goal, unit, cur: P.aus[id][1] });
  node("fdd59cf2", "Status", null, "container", { color: 4 }); node("6bc7c5ac", "Gesundheit", null, "container", { color: 3 });
  node("S2", "Freiheit", null, "container", { color: 5, desc: "Geld, Zeit und Vorräte: wie lange du ohne Arbeit und ohne Laden auskommst." });
  node("ce6d30ae", "Finanzen", "S2", "container"); node("648c0705", "Freizeit", "S2", "container", { work: Object.assign({}, P.work) }); node("27c9c37e", "Autarkie", "S2", "container");
  const w = (id, name, par, ref, goal, unit, desc) => node(id, name, par, "wert", { ref, goal, unit, cur: null, desc });
  w("fpassiv1", "Passives Einkommen", "ce6d30ae", 0, 100, "% der Ausgaben", "Passives Einkommen ÷ monatliche Ausgaben."); w("05ad260a", "Reichweite Rücklagen", "ce6d30ae", 3, 24, "Monate", "So viele Monate reichen die Rücklagen ohne Gehalt.");
  w("80d926d7", "Restschuld Haus", "ce6d30ae", 376000, 0, "€", "Restschuld der Hauskredite, sinkt mit jeder Rate."); w("49ace320", "Arbeitszeit inkl. Weg", "648c0705", 45, 20, "h/Woche", "Wochenstunden laut Vertrag, Arbeitsweg und Mehrarbeit im Schnitt der letzten 28 Tage. Weniger ist besser.");
  w("7f675a15", "Wasser", "27c9c37e", 7, 90, "Tage", "Trinkwasser und Getränke im Vorrat."); w("fd91e183", "Lebensmittel", "27c9c37e", 7, 90, "Tage", "Haltbare Lebensmittel im Vorrat."); w("284c52b5", "Strom", "27c9c37e", 7, 90, "Tage", "Tage mit eigenem Strom."); w("51c9f91f", "Heizung", "27c9c37e", 7, 90, "Tage", "Tage mit eigener Wärme.");
  N.fd91e183.cur = P.food;
  S.tasks[WORK_TASK] = { id: WORK_TASK, name: "Mehrarbeit", unit: "h", step: 0.5, tag: "ohne", links: [], count: 0 };
  const loans = P.loans.map(([name, b, zins, rate, day], i) => ({ id: "pl" + i, name, b, zins, rate, day }));
  for (const l of loans) { let d = loanDue(l, dayAdd(Date.now(), -40)); for (let g = 0; g < 3; g++) { const n = loanDue(l, d); if (n > Date.now()) break; d = n; } l.last = d; }
  const eq = (L, on) => L.map(([cat, name, v, note], i) => ({ id: "pe" + (on ? "a" : "b") + i, cat, name, v, on, note }));
  S.fin = Object.assign({}, P.fin, { rate: 0, restschuld: loans.reduce((a, l) => a + l.b, 0), loans, car: P.car ? { kind: P.car } : {}, equip: eq(P.equip, true).concat(eq(P.ideas, false)) });
  S.fin.ausstattung = equipSum();
  LOGS = {}; migrate(); LOGS = {};   // legt Gesundheit, Status und alle übrigen Bausteine an wie bei einem neuen Charakter
  RIVAL_EDIT = null; delete PV_MEM[KEY_RIVALS];   // 3.229: migrate() trennt bei einst ausgetauschten Figuren (Deku, Broly, Gon, Escanor …) die Bilder ab – danach die eigenen Rivalen frisch lesen
  for (const id in S.tasks) if (S.tasks[id].ord) delete S.tasks[id];
  Object.assign(S, { createdAt: start, decayAt: Date.now(), focus: [], workOff: {}, refund260: undefined, chRecheck: undefined, cleanupNews: undefined, persistAsked: 1, autoBk: Date.now(), lastExport: Date.now() });
  /* Texte ohne Bezug auf Pauls Region und Beruf */
  const D = (id, x) => { if (N[id]) N[id].desc = x; };
  D("fdd59cf2", "Was du verdienst, besitzt und nutzt, dazu deine berufliche Leistung. Level 30 = mittlerer Haushalt, Level 100 = Top 10 %."); D("stBrutto", "Grundgehalt und Mehrarbeit der letzten 12 Monate."); D("stNetto1", "Rücklagen + Sachwerte + Hauswert − Restschuld. Jede Verdopplung zählt gleich viel.");
  D("stLebSum", "Haus, Auto und Ausstattung, die du nutzt. Jede Verdopplung zählt gleich viel. Das Haus zählt nach Hauszustand: ab 90 % voll."); D("ghHautHa", "Pflege mit festem Wochenrhythmus."); D("fpassiv1", "Passives Einkommen ÷ monatliche Ausgaben (Grundkosten, Strom, Heizung, Kreditraten).");
  if (P.dev) { Object.assign(N.stLeist1, { name: P.dev.name, desc: P.dev.note + " Schnitt der letzten 28 Arbeitstage: 4 h = mittelmäßig, 6 h = Ziel, 7 h = 100 %." }); Object.assign(S.tasks.tStEntw1, { name: P.dev.name, desc: P.dev.note, count: 0 }); S.devStart = dayAdd(dayStart(Date.now()), -PV.days); }
  else { delete N.stLeist1; delete S.tasks.tStEntw1; }
  /* Nahrungsergänzung des Charakters statt der Standardliste */
  for (const id of N.ghVitami.src || []) delete S.tasks[id];
  N.ghVitami.src = P.day.suppl.map((name, i) => { const id = "pvSup" + i; S.tasks[id] = { id, name, unit: "Mal", tag: "ohne", links: [], count: 0, since: start }; return id; });
  Object.assign(S.tasks.tghDermGe, { name: "Gesichtspflege" }); Object.assign(S.tasks.tghDermHa, { name: "Haare & Bart pflegen" }); N.ghDermGe.name = "Gesichtspflege"; N.ghDermHa.name = "Haare & Bart";
  S.tasks.tghLymRou.name = "Lymph-Routine (Massage)"; for (const [id, st] of [["tghSchrit", 1000], ["tghTrampo", 5], ["tghAtemMo", 10], ["tghWasser", 0.5], ["tghBallas", 5], ["tghTraini1", 10], ["tghLicht1", 15]]) if (S.tasks[id]) S.tasks[id].step = st;
  S.tasks.tghLicht1.unit = "min"; S.screenStart = start; S.markStart = start;
  /* Haus und Garten */
  S.ord = { start: dayAdd(dayStart(Date.now()), -PV.days), del: [], c0: Math.max(0.3, P.haus.disc) }; S.tags.ordnung = "Haus & Garten";
  P.haus.tasks.forEach(([z, name, d, wt, min, n, m], k) => { const id = "pvo" + k; S.tasks[id] = { id, order: 900 + k, name, tag: "ordnung", unit: "Mal", step: 1, limit: null, count: 0, prio: false, desc: "", links: [], synced: true, ord: Object.assign({ z: "pz" + z, d, w: wt, min, s: S.ord.start }, n ? { n } : {}, m ? { m } : {}) }; });
}

/* ---------- Verlauf: neun Wochen Alltag ---------- */
function pvLogs(P, now) {
  const T0 = dayStart(now), D = P.day, H = "6bc7c5ac", ST = "fdd59cf2", X = 0.8 + P.hp.ghErnaeh / 200, F = Math.min(1, 1.25 - P.hp.ghErnaeh / 250);
  let no = 0; const h = (k, s) => pvU(`${P.id}:${k}:${s}`), g = (k, s) => (h(k, s) + h(k, s + "b") + h(k, s + "c") - 1.5) / 1.5;   // −1 … 1, Mitte häufiger
  const push = e => { if (e.t > now) return null; const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); return e; };
  const add = (d0, hr, tid, a, attr, xp, gold, o) => { const t = S.tasks[tid]; if (!t || !(a > 0)) return null; const n = no++;
    const e = Object.assign({ id: "p" + n.toString(36), t: Math.round(d0 + hr * 3600e3 + h(n, "s") * 5e4), k: "task", task: tid, name: t.name, unit: t.unit, a, x: [], q: [] }, o || {});
    if (!e.his) { const v = Math.round(xp * X * (0.8 + 0.4 * h(n, "x"))); if (v) { e.xl = v; e.xa = [[attr, v]]; } if (gold > 0) e.g = Math.max(1, Math.round(gold)); if (xp > 0 && h(n, "l") < 0.05) { e.m = 2; e.r = "krit"; e.xl = Math.round((e.xl || 0) * 2); if (e.xa) e.xa[0][1] = e.xl; } }
    const p = push(e); if (p) t.count = (t.count || 0) + a; return p; };
  const r5 = x => Math.round(x * 2) / 2, src = id => (S.nodes[id].src || [])[0], J = S.nodes.ghClean1.srcParts;
  for (let k = PV.days - 1; k >= 0; k--) {
    const d0 = dayAdd(T0, -k), wd = wdOf(d0), we = wd >= 5, wake = clamp(D.bed - 24 + D.sleep + g(k, "w") * 0.4, 5, 11.5);
    /* Schlaf */
    const sl = clamp(D.sleep + g(k, "sl") * 0.9 + (we ? 0.4 : 0), 3.5, 10.5); add(d0, wake, src("ghSchDau"), Math.round(sl * 4) / 4, H, 900 * F, 10 * Math.min(1, sl / 9));
    const bed = D.bed + g(k, "bd") * D.bedSd * 1.6 + (we ? 0.3 : 0); if (h(k, "bs") < D.screen) add(d0, bed - 0.35 - 0.6 * h(k, "bo"), S.nodes.ghLicht1.src.find(t => /bildschirm/i.test(S.tasks[t].name)), 1, H, 120, 3); add(d0, bed, src("ghBettZt"), 1, H, 260 * F, 5);
    if (h(k, "li") < 0.35 + D.light / 60) add(d0, Math.max(wake + 0.6, 7.2 + h(k, "lh") * 3), src("ghLicht1"), Math.max(5, Math.round(D.light * (0.6 + 0.8 * h(k, "lm")) / 5) * 5), H, 140 * F, 4);
    D.caf.forEach(([hr, a], i) => { if (h(k, "c" + i) < 0.85) add(d0, Math.max(hr + g(k, "ch" + i) * 0.5, wake + 0.3), src("ghKoffe1"), a, H, i > 1 || hr > 14 ? -90 : 0, 0); });
    if (h(k, "me") < 0.8) add(d0, Math.min(23.8, D.meal + g(k, "mh") * 0.6), src("ghMahlz1"), 1, H, 70, 2);
    /* Essen und Trinken: zwei bis drei Einträge am Tag */
    const pr = D.prot * (0.82 + 0.36 * h(k, "pr")), nP = D.prot > 150 ? 3 : 2; for (let i = 0; i < nP; i++) add(d0, [8.2, 12.8, 19][nP === 2 ? i * 2 : i] + g(k, "ph" + i) * 0.5, src("ghEiweis"), Math.round(pr / nP / 5) * 5, H, 150 * F, 10 * Math.min(1, pr / S.nodes.ghEiweis.goal) / nP);
    add(d0, 19.2 + g(k, "fh") * 0.4, src("ghBallas"), Math.max(2, Math.round(D.fib * (0.75 + 0.5 * h(k, "fi")))), H, 170 * F, 8 * Math.min(1, D.fib / 30));
    const vg = r5(D.veg * (0.6 + 0.8 * h(k, "vg"))); if (vg >= 2) add(d0, 12.6, src("ghObstGe"), r5(vg / 2), H, 190 * F, 4); add(d0, 19.1, src("ghObstGe"), vg >= 2 ? vg - r5(vg / 2) : vg, H, 170 * F, 4);
    const wa = D.water * (0.8 + 0.4 * h(k, "wa")); add(d0, 11, src("ghWasser"), r5(wa / 2) || 0.5, H, 40, 2); add(d0, 18, src("ghWasser"), r5(wa / 2) || 0.5, H, 40, 2);
    if (h(k, "sw") < Math.min(0.8, D.sweet / 45)) add(d0, 16 + 5 * h(k, "sh"), J[0][0], Math.max(5, Math.round(D.sweet * (0.7 + h(k, "sg")) / 5) * 5), H, -D.sweet * 4, 0);
    if (h(k, "jf") < D.junk) add(d0, 20.2, J[1][0], h(k, "jg") < 0.6 ? 0.5 : 1, H, -320, 0);
    if (we || wd === 2) { const a = D.alc / 3 * (0.5 + h(k, "al")); if (a >= 0.5) add(d0, 21, J[2][0], Math.round(a), H, -260, 0); }
    D.suppl.forEach((nm, i) => { if (/vitamin ?d/i.test(nm) ? k % 5 === 0 && h(k, "s" + i) < D.supplP + 0.15 : h(k, "s" + i) < D.supplP) add(d0, wake + 0.5, "pvSup" + i, 1, H, 60, 10 / D.suppl.length); });
    /* Bewegung und Training */
    add(d0, 21.2, "tghSchrit", Math.round(D.steps * (0.65 + 0.7 * h(k, "st")) / 100) * 100, H, 420 * F, 9 * Math.min(1, D.steps / 14000)); if (h(k, "mo") < D.mob) add(d0, wake + 0.9, "tghAtemMo", 10 + 5 * Math.floor(3 * h(k, "mm")), H, 160, 3);
    const z = D.zone[wd]; if (z && h(k, "zo") < 0.92) add(d0, we ? 9.5 : z[0] >= 40 && wake < 7 ? wake + 0.6 : 18.2, zoneMainTid(), Math.round(z[0] * (0.85 + 0.3 * h(k, "zm")) / 5) * 5, H, z[0] * 9, 6 + z[0] / 12, z[1] ? { run: 1 } : {});
    (D.sets[wd] || []).forEach(([mg, n], i) => { if (h(k, "se") < 0.94) add(d0, (we ? 10.5 : 17.4) + i * 0.4, setMainTid(), n, H, n * 130, n * 1.6, { mg }); });
    if (wd === 6) { if (h(k, "p1") < P.hp.ghHautHa / 70) add(d0, 10.2, "tghDermGe", 1, H, 120, 4); if (h(k, "p2") < P.hp.ghHautHa / 80) add(d0, 10.4, "tghDermHa", 1, H, 120, 4); }
    /* Beruf */
    if (P.dev && wd < 5) { const a = Math.max(1, Math.round((P.dev.h + g(k, "dv") * 1.3) * 2) / 2), v = r5(a * 0.55); add(d0, 12, "tStEntw1", v, ST, v * 190, v * 15); add(d0, 17, "tStEntw1", a - v, ST, (a - v) * 190, (a - v) * 15); }
    if (P.ot > 0 && (wd === 1 || wd === 3) && h(k, "ot") < 0.75) add(d0, 19.6, WORK_TASK, Math.max(0.5, r5(P.ot * (0.6 + 0.7 * h(k, "oh")))), ST, 380, P.ot * 15);
    /* Bonus-Attribut */
    if (P.ba.daily ? h(k, "ba") < 0.72 : wd === P.ba.day || (P.ba.day !== 5 && wd === 5 && h(k, "b2") < 0.35)) add(d0, P.ba.daily ? 21.8 : 14, "pvBonus", Math.max(S.tasks.pvBonus.step, r5(P.ba.amt * (0.7 + 0.6 * h(k, "bm"))) || 1), S.ba.to, 240, 12);
  }
  /* Haus: jede Aufgabe in ihrem Rhythmus, Unordentliche kommen später dazu */
  const late = 1 - P.haus.disc;
  for (const t of ordTasks()) { const o = t.ord, step = o.d / ordGoal(o); let k = PV.days - 1 - h(t.id, "0") * step, i = 0;
    while (k > -1) { const d0 = dayAdd(T0, -Math.ceil(k)); if (d0 <= T0 && ordActive(o, d0 + DAY / 2)) { const by = h(t.id, "y" + i) < P.haus.help; add(d0, (wdOf(d0) >= 5 ? 10.5 : by ? 9.5 : 18.4) + 2 * h(t.id, "t" + i), t.id, 1, ST, 260 * o.w * F, 3 + 3 * o.w, by ? { his: true, by: "andere", xl: 0 } : null); }
      k -= step * Math.max(0.5, 1 + late * (4.6 * h(t.id, "l" + i) - 0.7)); i++; } }
  if (P.fast) for (const k of [46, 32, 18, 6]) add(dayAdd(T0, -k), 9, "tghFasten", 36, H, 900, 40);
  /* Körperwerte: Gewicht alle drei Tage, der Rest monatlich */
  const mark = (k, m, v, o) => { const e = push(Object.assign({ id: "pm" + no++, t: dayAdd(T0, -k) + 7.2 * 3600e3, k: "mark", m, name: markDef(m).name, v }, o || {})); return e; }, M = P.marks;
  for (let k = 61; k >= 1; k -= 3) mark(k, "weight", [Math.round((P.kg * (1 - M.kgw / 100 * k / 7) + g(k, "kg") * 0.5) * 10) / 10]);
  for (const [i, k] of [[2, 58], [1, 31], [0, 5]]) { const dw = i * P.grow["6bc7c5ac"] * 0.12; mark(k, "bp", [Math.round(M.bp[0] + dw * 1.4), Math.round(M.bp[1] + dw * 0.8)]); mark(k, "waist", [Math.round((M.waist + dw) * 2) / 2, P.cm]); mark(k, "kfa", [Math.round((M.kfa + dw * 0.6) * 10) / 10], { src: "cal" }); mark(k, "rhr", [Math.round(M.rhr + dw)]); }
  /* Kraft- und Ausdauer-Tests: sieben je Wert in sechs Monaten, zuletzt vor ein bis zwei Wochen */
  const tests = (id, a, b, i0) => { const n = S.nodes[id], low = n.goal < n.ref, st = n.unit === "kg" ? 2.5 : 1, days = [172, 141, 112, 84, 57, 33, 6 + i0]; n.hist = []; let best = null;
    days.forEach((k, i) => { const f = i / (days.length - 1), dip = i > 0 && i < 6 && h(id, "d" + i) < 0.3 ? 0.18 : 0, v = i === 6 ? b : Math.round((a + (b - a) * Math.max(0, f - dip)) / st) * st, t = dayAdd(T0, -k) + 18.1 * 3600e3 + i0 * 6e5, nw = best == null || (low ? v < best : v > best), d = best == null ? 0 : Math.abs(prLevel(n, v) - prLevel(n, best));
      n.hist.push([t, v]); const e = { id: "pw" + no++, t, k: "wert", node: id, name: n.name, unit: n.unit, from: i ? n.hist[i - 1][1] : v, to: v }, root = rootOfNode(id);
      if (k >= PV.days) e.his = true; else { e.xl = Math.round(300 + d * 380); e.xa = [[root, e.xl]]; e.g = Math.round(20 + d * 25); } if (nw && best != null && d > 0.05) e.pr = { b: best, d: Math.round(d * 10) / 10 }; if (nw) best = v; push(e); }); n.cur = b; };
  PV_KRAFT.forEach(([id], i) => tests(id, P.kraft[id][0], P.kraft[id][1], i)); PV_AUS.forEach(([id], i) => tests(id, P.aus[id][0], P.aus[id][1], 2 + i * 2));
  for (const mk in LOGS) LOGS[mk].sort((a, b) => a.t - b.t);
}

/* ---------- Turnier, Wochenduell, Raid, Rangliste ---------- */
function pvArena(P, now, at) {
  const T0 = dayStart(now), start = S.createdAt, ws = weekStart(now), h = s => pvU(P.id + ":a:" + s), places = P.tour.log, best = Math.min(...places);
  S.tourBest = best; S.tourWins = places.filter(p => p === 1).length; S.tourStreak = 0; for (const p of places) S.tourStreak = p === 1 ? S.tourStreak + 1 : 0; S.tourStreakBest = S.tourWins ? 1 : 0; S.tourRep = Math.max(0, places.filter(p => p <= TOUR_REP.place && p > 1).length - 1);
  const Tb = tourClsNext().T; if (Tb) S.clsB = [{ t0: start, t1: start + CLS_RAMP * DAY, d: Tb }];
  touch();
  /* frühere Turniere: Endplätze aller Teilnehmer nach Level mit etwas Zufall, der Charakter auf seinem festen Platz */
  const hof = [], log = [], hall = [];
  places.forEach((p, i) => { const st = dayAdd(PV.tour0, -TOUR.cycle * (places.length - i)), id = "T" + toDateInput(st), r = RIVALS.map(x => [x[0], rivalLv(x, st) + 14 * (h(x[0] + i) + h(x[0] + i + "b") - 1)]).sort((a, b) => b[1] - a[1]).map(x => x[0]); r.splice(p - 1, 0, "me");
    hof.push({ id, start: st, cls: tourCls({ cls: tourClassOf(i ? Math.min(...places.slice(0, i)) : 999) }).name, pl: Object.fromEntries(r.map((x, j) => [x, j + 1])) });
    log.push({ id, start: st, place: p, pl: [p, p], w: Math.round(38 * clamp(0.92 - p / 130, 0.12, 0.9)), W: 0.7 }); if (hallKind(p)) hall.push({ id, start: st, place: p, cls: hof[i].cls, opp: r[p === 1 ? 1 : p - 2] }); });
  Object.assign(S, { hof, tourLog: log, hallLog: hall, hallLv: S.tourWins ? 2 : hall.length ? 1 : 0, bets: [] });
  if (P.relic) S.relic = { own: Object.assign({}, P.relic), eq: Object.keys(P.relic), pend: [] };
  /* Rangliste und Saga: Erzrivalen wachsen Tag für Tag neben dem Charakter her */
  const R1 = archRef(now), R0 = R1 - 5, A = { t: start, P: R0, R: R0, mv: RVG.v, bk: R0 - 3, jw: Math.max(10, R0 - 9), dk: Math.max(20, R0 - 6), h: {}, msg: {}, chest: {} }; S.rivals = { passed: {}, arch: A, nm232: 1, sw233: 1, nm235: 1, nm236: 1, nm237: 1 };   // nm/sw: alte Namens-Umstellungen gelten als erledigt, sonst löscht lgMigrate eigene Namen
  for (let d = dayAdd(start, 1); d <= T0; d = dayAdd(d, 1)) { const f = (d - start) / (T0 - start), R = R0 + (R1 - R0) * f + Math.sin(d / DAY / 5) * 0.4; const pre = { bk: A.bk, jw: A.jw, dk: A.dk, P: A.P }; archStep(A, R, d); try { archSaga(pre, A, R, d, R); } catch (e) {} A.h[dayKey(d)] = [A.bk, A.jw, A.dk, R].map(x => Math.round(x * 100) / 100); }
  rankTick(); S.rivals.init = start;
  const got = RIVALS.filter(r => S.rivals.passed[r[0]]).sort((a, b) => rivalLevel(b) - rivalLevel(a)); got.forEach((r, i) => { S.rivals.passed[r[0]] = i < 9 ? dayAdd(T0, -3 - i * 13) + (9 + 11 * h(r[0])) * 3600e3 : start; });
  const X = shadowEnsure(); X.c = {}; X.seeded = 1; got.forEach((r, i) => { if (i < 3) X.c[r[0]] = S.rivals.passed[r[0]]; else if (i < 19) { const L = rivalLevel(r); X.s[r[0]] = { t: S.rivals.passed[r[0]] + DAY, g: SHADOW_GRADES.reduce((a, q, j) => L >= q[0] ? j : a, 0), L: Math.round(L * 10) / 10 }; } });
  S.rivals.weeks = P.weeks.map((pos, i) => ({ ws: dayAdd(ws, -7 * (P.weeks.length - i)), pos, n: 25, li: leagueIdx(R1), xp: Math.round(myWeekXp(dayAdd(ws, -7 * (P.weeks.length - i)))) }));
  /* laufendes Turnier: Auslosung am Starttag, Kämpfe bis heute nach den normalen Regeln */
  at(PV.tour0 + 3600e3); S.tour = tourCreate(PV.tour0); at(now); tourTick(now);
  /* Wochenduell: sechs frühere Wochen, diese Woche am Montag ausgelost und angenommen */
  const pool = wdPool().filter(r => Math.abs(rivalLevel(r) - R1) < 16), W = wdState(); let sk = 0;
  [...P.wd].forEach((x, i) => { const w = dayAdd(ws, -7 * (P.wd.length - i)), r = pool[Math.floor(h("wd" + i) * pool.length)] || wdPool()[i], tier = Math.floor(h("wt" + i) * 3), win = x === "W", p = clamp([0.65, 0.46, 0.33][tier] + 0.1 * h("wp" + i), 0.2, 0.8), W0 = 0.55 + 0.3 * h("ww" + i);
    W.hist.push({ ws: w, v: 4, offers: [], W0, pick: { id: r[0], tier, To: rivalLevel(r), p0: p, pG: Math.min(0.9, p + 0.15) }, res: { win, p: Math.round(p * 1000) / 1000, W: W0, Tp: r1(R1), To: r1(rivalLevel(r)), t: wdFight(w), pot: 0, g: win ? 250 * WDU.tiers[tier][3] : 0 } });
    sk = win ? sk + 1 : 0; W.streak = sk; W.best = Math.max(W.best, sk); if (win) { W.beaten[r[0]] = (W.beaten[r[0]] || 0) + 1; delete W.bounty[r[0]]; if (tier === 2) W.au = (W.au || 0) + 1; } else W.bounty[r[0]] = 1; });
  at(ws + 3600e3); wdTick(ws + 3600e3); const o = wdMakeOffers(ws); Object.assign(W.cur, { offers: o.offers, W0: Math.round(o.W * 1000) / 1000, WG: Math.round(o.WG * 1000) / 1000, v: 4 });
  const pk = o.offers.find(q => q.tier === 1) || o.offers[0]; if (pk) W.cur.pick = Object.assign({}, pk);
  /* Raid: gefangene Pokémon, frühere Raids und der Boss dieser Woche */
  const Q = raidState(); Q.best = P.raidBest || undefined; Q.cnt = {}; P.raid.forEach((id, i) => { const M = raidMon(id), n = P.raid.length - i, w = dayAdd(ws, -14 * n), day = 4 + Math.floor(h("rd" + i) * 3), lives = 1 + Math.floor(h("rl" + i) * 2), balls = 1 + lives + Math.max(0, 6 - day); Q.dex[id] = { seen: 1, won: 1, caught: dayAdd(w, day) + 20 * 3600e3 }; Q.cnt[M.st] = (Q.cnt[M.st] || 0) + 1;
    if (n <= 6) Q.hist.push({ ws: w, idx: 6 - n, id, star: M.st, ref: 0.7, B0: raidMonLv(M), B: raidMonLv(M), dl: {}, buddy: null, prize: "gold", rank: 3, lock: null, res: { win: true, day, hp: 0, lives, t: dayAdd(w, day + 1) - 1000, fled: false, g: Math.round(250 * raidGoldDays(RAID.star[M.st], lives)), balls, cp: 0.8, caught: true } }); });
  if (P.raid.length > 2) Q.buddy = P.raid[P.raid.length - 1];
  raidTick(ws + 3600e3); at(now); wdTick(now); raidTick(now);
}

/* ---------- Tagesstände für die Historie ---------- */
function pvHist(P, now) {
  const m = model(), T0 = dayStart(now), ids = histNodeIds(m), h = (k, s) => pvU(`${P.id}:h:${k}:${s}`); S.hist = {};
  const wave = (id, k) => (Math.sin(k / 9 + hashStr(id) * 6) + Math.sin(k / 23 + hashStr(id) * 3)) * 0.35 * Math.min(1, k / 12), f = k => Math.pow(k / PV.hist, 0.85);
  const step = n => n.hist && n.hist.length > 3 && /^(kg|s|Schläge)/.test(n.unit || "") ? n.hist : null;
  for (let k = PV.hist; k >= 1; k--) { const t = dayAdd(T0, -k) + 21 * 3600e3, a = {}, n = {}; let c = m.level;
    for (const r of m.roots) { const i = m.info[r.id]; if (!(i.share > 0)) continue; const d = (P.grow[r.id] || 3) * f(k) + wave(r.id, k); a[r.id] = Math.round(clamp(i.level - d, 0, LV_MAX) * 100) / 100; c -= (i.level - a[r.id]) * i.share; }
    for (const id of ids) { const i = m.info[id], N = S.nodes[id], H = step(N); let L; if (H) { const p = H.filter(x => x[0] <= t).pop() || H[0]; L = prLevel(N, p[1]); } else L = i.level - (P.grow[i.path[0]] || 3) * f(k) * (0.5 + h(id, "g")) - wave(id, k) * 1.5; n[id] = Math.round(clamp(L, 0, LV_MAX) * 10) / 10; }
    S.hist[dayKey(t)] = { t, c: Math.round(clamp(c, 0, LV_MAX) * 100) / 100, a, n }; }
  for (const id of Object.keys(INPUTS).concat("49ace320", "fd91e183")) { const n = S.nodes[id]; if (!n || n.cur == null || n.cur >= 999) continue; const e = (id === "49ace320" || id === "80d926d7" ? 1 : -1) * 0.02; n.hist = [160, 128, 97, 66, 35, 4].map(k => [dayAdd(T0, -k) + 19 * 3600e3, Math.round(n.cur * (1 + e * k / 35 * (0.6 + 0.8 * h(id, k))) * 10) / 10]); n.hist[5][1] = n.cur; }
}

/* ---------- Alles zusammen ---------- */
function pvBuild(P, now, at) {
  const T0 = dayStart(now), start = dayAdd(T0, -PV.hist) + 8 * 3600e3, h = s => pvU(P.id + ":" + s);
  pvConfig(P); pvBase(P, start); AVATAR = pvAvatar(P);
  /* Bonus-Attribut: früher Gesammeltes als ein historischer Eintrag, dazu die letzten Wochen */
  S.tags.bonus = "★ Bonus-Attribut"; S.tasks.pvBonus = { id: "pvBonus", order: 990, since: start, name: P.ba.task, tag: "bonus", unit: P.ba.unit, step: P.ba.step, limit: null, count: P.ba.prior, prio: false, desc: `★ ${P.ba.name}: zählt für das Bonus-Attribut`, links: [], synced: true, ba: true };
  S.ba = { on: true, name: P.ba.name, ab: P.ba.ab, task: "pvBonus", mastery: P.ba.mastery, to: P.ba.to, t0: start, w: 0, r: P.ba.r, z: 1, best: 0, bt: 999 };
  /* Gesundheit: Level der Talente und der laufende 28-Tage-Zyklus */
  const cyc = 6, into = 13; S.hprog = { start: dayAdd(T0, -(cyc * HPROG.cycle + into)), done: cyc, day: T0, full: 5, fullAll: 0, t: {} };
  for (const T of HEALTH) { const L = P.hp[T.id], up = P.grow["6bc7c5ac"] / 6; S.hprog.t[T.id] = { L, c0: Math.round((L - up * 0.4) * 10) / 10, floor: Math.min(HPROG.start, Math.floor(L * 0.6)), hist: [...Array(cyc)].map((_, i) => { const x = L - up * (cyc - i) * 0.8; return [dayAdd(S.hprog.start, (i + 1) * HPROG.cycle) - 1, Math.round(Math.min(100, x + 6 + 5 * h(T.id + i)) * 10) / 10, Math.round(x * 10) / 10]; }) }; }
  touch(); pvLogs(P, now);
  LOGS[monthKey(start + DAY)] = [{ id: "pbonus", t: start + DAY, k: "task", task: "pvBonus", name: P.ba.task, unit: P.ba.unit, a: P.ba.prior, x: [], q: [], his: true }].concat(LOGS[monthKey(start + DAY)] || []);
  touch(); S.ba.best = Math.floor(baLevel());
  /* Ausrüstung, Talente, Artefakte, Belohnungen */
  Object.assign(S, { gear: Object.assign({}, P.gear), perks: Object.assign({}, P.perks), arts: Object.assign({}, P.arts), potions: [], shop: P.shop.map(([name, price, desc], i) => ({ id: "pvr" + i, name, price, desc })) });
  for (const id in S.perks) S.perks[id] = Math.min(S.perks[id], (perkDef(id) || { max: 0 }).max);
  /* Fähigkeiten: Etappen zählen ab Level 50 bzw. dem ersten Test, Ränge soweit die Punkte reichen */
  S.sk = { start, base: {}, et: {}, from: {}, kfloor: {}, rk: {}, slot: P.slot.slice(), act: [null, null, null, null, null], sw: 0, rkLog: [], fromV: 2, vstepV: 1, lowV: 1, crvV: 1 };
  { const m = model(); for (const id of histNodeIds(m)) { S.sk.from[id] = SK_ET.from; const at = m.info[id].level - 0.6 * (P.grow[m.info[id].path[0]] || 3) - 3; S.sk.base[id] = Math.max(0, Math.min(skIdx(at, id), skNof(id) - 1)); } for (const [id] of PV_KRAFT) S.sk.kfloor[id] = 0; } touch();   // nur der Zuwachs seit dem Start zählt
  for (const [id, r] of P.skills) { const d = skDef(id); for (let q = r; q > 0; q--) if (SK_COST[q] <= skPoints().free[d.ab]) { S.sk.rk[id] = q; break; } touch(); }
  { let i = 0; for (const [id] of P.skills) { while (i < 5 && !S.sk.slot[i]) i++; if (i < 5 && S.sk.rk[id]) S.sk.act[i++] = id; } }
  /* freier Topf aufs stärkste Attribut, der Rest der Punkte in Fähigkeiten, die gerade nicht aktiv sind */
  { const Q = skPoints(), top = SK_AB.slice().sort((a, b) => Q.earn[b] - Q.earn[a])[0], n = Math.floor(Q.poolFree * 0.9); if (n > 0) { S.sk.fx = [{ ab: top, n }]; touch(); }
    for (const d of SKILLS) { if (S.sk.act.includes(d.id)) continue; for (let q = 8; q > skRank(d.id); q--) if (SK_COST[q] - SK_COST[skRank(d.id)] <= skPoints().free[d.ab]) { S.sk.rk[d.id] = q; touch(); break; } } }
  /* Titel aus Prüfungen nach dem Stand der Attribute */
  { const m = model(), got = {}; let top = null; for (const a of jobAttrs()) { const L = m.info[a.id].level, n = Math.max(0, JOB_AT.filter(x => L >= x).length - (h("job" + a.id) < 0.35 ? 1 : 0)); if (n) { got[a.id] = n; if (!top || L > top[1]) top = [a.id, L, n - 1]; } } S.job = { got, act: null, next: dayAdd(T0, 2), title: top ? `${top[0]}:${top[2]}` : null }; }
  S.dq = { start, chk: T0, won: {} };
  { let n = 0; for (let k = 1; k <= 40; k++) { const d = dayAdd(T0, -k), q = dqState(d); if (q && q.done) { S.dq.won[d] = 1; if (n === k - 1) n = k; } } if (n) { S.dq.sn = n; S.dq.sd = dayAdd(T0, -1); } }
  S.gate = { cur: null, next: 0, n: 38, red: 2, log: [...Array(8)].map((_, i) => ({ t: dayAdd(T0, -3 - i * 4), rank: "DCCBCDCB"[i], red: i === 5 ? 1 : 0, res: h("gt" + i) < 0.7 ? "ok" : "zu" })) }; S.secret = {}; S.rivals = undefined;
  touch(); pvArena(P, now, at);
  pvHist(P, now);
  /* Truhen: geöffnete aus den letzten Wochen, ein paar warten noch */
  const why = ["Perfekter Tag", "Zufälliger Fund", `Wochenrennen: Platz ${P.weeks[P.weeks.length - 1]} in ${LEAGUES[S.rivals.league || 0][1]}`, "Zufälliger Fund", "Wochenduell: Sieg gegen " + rivalName(wdPool()[Math.floor(h("cw") * 30) + 20]), "Schönes Haus", "Zufälliger Fund"], nO = P.hp.ghErnaeh > 60 ? 58 : 27;
  const own = S.ch || []; S.ch = own.slice(-1).concat([...Array(nO)].map((_, i) => { const tier = h("ct" + i) < 0.62 ? 1 : h("ct" + i) < 0.9 ? 2 : 3, t = dayAdd(T0, -1 - Math.floor(i * 1.05)) + (10 + 9 * h("ch" + i)) * 3600e3, D = 210 * (0.6 + P.hp.ghErnaeh / 150); return { id: "pc" + i, tier, why: why[i % why.length], t, open: true, ot: t + 3600e3, g: Math.round(D * [0, 0.18, 0.7, 1.8][tier] * (0.65 + 0.7 * h("cg" + i))) }; }), [[2, "Schönes Haus"], [1, "Zufälliger Fund"], [3, "Abzeichen: " + BADGES[2].name]].slice(P.haus.disc > 0.6 ? 0 : 1).map(([tier, w], i) => ({ id: "pn" + i, tier, why: w, t: T0 - (i + 0.3) * DAY })));
  /* erreichte Höchststände und Abzeichen, damit beim Öffnen nichts nachgemeldet wird */
  touch(); { const m = model(); S.best = { __char: Math.floor(m.level) }; S.lvMax = { __char: Math.floor(m.level) }; for (const id in m.info) { S.best[id] = Math.floor(m.info[id].level); S.lvMax[id] = Math.floor(m.info[id].level); } }
  S.badgesInit = true; S.badges = {}; { const st = badgeStats(); let i = 0; for (const b of BADGES) if (badgeDone(b, st)) { S.badges[b.id] = { t: dayAdd(T0, -2 - Math.floor(h("bd" + b.id) * 150)) + 18 * 3600e3 }; i++; } }
  Object.assign(S, { zinsT: now, seen: now, wr: { seen: wrLast() }, goldCarry: 0 }); touch();
  for (const f of [healthTick, tourTick, baTick, histTick, rankTick, dqTick, jobTick, gateTick, secretTick, loanTick, lvTick, checkBadges]) try { f(); } catch (e) { console.error(e); }
  S.ch = S.ch.filter(c => c.open || /^p/.test(c.id)); touch(); S.goldCarry = Math.round(P.gold - goldBalance()); if (S.tour) S.tour.seen = tourCalc(S.tour, now).mine.filter(x => x.x).length;
  touch(); S.seenSnap = awaySnap(); PV_MEM[KEY_STATE] = "";
}

/* ---------- Auswahl und Bedienung ---------- */
const pvFace = (P, z = 48) => `<span aria-hidden="true" style="width:${z}px;height:${z}px;flex:none;border-radius:50%;display:grid;place-items:center;font-size:${Math.round(z * 0.5)}px;background:linear-gradient(135deg,${P.bg[1]},${P.bg[0]})">${P.ic}</span>`;
function pvListHtml() {
  return `<div class="list" style="gap:8px">${PV_CHARS.map(P => { const on = PREVIEW && pvChar() === P; return `<button type="button" class="sheetcard pvcard" data-act="pvstart" data-id="${P.id}" aria-pressed="${on}" style="flex-direction:row;display:flex;align-items:center;gap:12px;text-align:left;color:inherit;width:100%;padding:12px;border:1px solid ${on ? "var(--gold)" : "var(--line)"}">${pvFace(P)}<span style="flex:1;min-width:0;display:grid;gap:2px"><b>${esc(P.typ)}${on ? ` <span class="small" style="color:var(--gold)">· läuft</span>` : ""}</b><span class="small muted">${esc(P.tx)}</span><span class="small"><span style="color:var(--ok)">▲ ${esc(P.plus)}</span> <span class="muted">▼ ${esc(P.minus)}</span></span></span></button>`; }).join("")}</div>`;
}
const pvNote = () => `<p class="small muted" style="margin:0">Alle Daten sind erfunden: Level, Historie, Haus, Arena und Schatz gehören zum gewählten Charakter. Deine eigenen Daten werden dabei nicht geladen und bleiben unverändert; nur deine Namen und Bilder der Rivalen sind auch hier zu sehen. Ausprobieren ist erlaubt, gespeichert wird in der Vorschau nichts.</p>`;
const pvEndBtn = () => `<button type="button" class="btn primary" data-act="pvend">${pvlGet() ? "🔒 " : ""}Zurück zu meinen Daten</button>`;
function previewSettingsHtml() {   // Einstellungen → Daten
  return `<div style="display:grid;gap:10px"><h3>👀 Vorschau</h3>${PREVIEW ? `<p class="small" style="margin:0">Du siehst gerade <b>${esc(pvChar().name)}</b>: ${esc(pvChar().typ)}.</p>${pvEndBtn()}` : `<p class="small muted" style="margin:0">Zum Zeigen bei Freunden: Die ganze App läuft mit den erfundenen Daten eines Beispiel-Charakters, zum Beispiel eines erfolgreichen Geschäftsmanns. Deine eigenen Daten sind dabei nirgends zu sehen.</p>`}
    <button type="button" class="btn" data-act="pvmenu">${PREVIEW ? "Anderen Charakter wählen" : "Charakter wählen"}</button>${pvlSettingsHtml()}</div>`;
}
function openPreviewMenu() { openSheet(`${sheetHead("Vorschau", PREVIEW ? esc(pvChar().name) : "Charakter wählen")}<div style="display:grid;gap:14px">${PREVIEW ? pvEndBtn() : ""}${pvListHtml()}${pvlMenuHtml()}${pvNote()}</div>`, { kind: "pvmenu" }); }
const pvErrorHtml = () => `<div class="topbar"><div class="brand">Grind</div></div><div class="hero" style="margin-top:20px"><div class="eyebrow">Vorschau</div><h1 style="font-size:32px">Der Charakter konnte nicht geladen werden</h1><p class="muted">Deine eigenen Daten sind unverändert.</p>${pvEndBtn()}</div>`;
/* Schreibt am Speicher-Wächter vorbei: der Schalter ist das Einzige, was die Vorschau auf dem Gerät ändert */
function pvSwitch(id) { try { if (id) localStorage.setItem(KEY_PREVIEW, id); else localStorage.removeItem(KEY_PREVIEW); } catch (e) { toast("Umschalten nicht möglich – der Speicher ist voll."); return; } location.reload(); }
const PV_BLOCK = ["export", "autofile", "autorestore", "wipe", "avatar", "rmavatar"];
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"), a = b && b.dataset.act;
  if (a === "pvstart" || a === "pvend" || a === "pvmenu") { ev.preventDefault(); ev.stopImmediatePropagation(); if (a === "pvmenu") openPreviewMenu(); else if (a === "pvstart" && b.dataset.id) pvSwitch(b.dataset.id); else pvLeave(); return; }   // pvLeave: Sperre in 03zh_sperre.js
  if (!PREVIEW) return; const fl = ev.target.closest('label[for="st-file"],#st-file,label[for="ob-file"],#ob-file');
  if (fl || PV_BLOCK.includes(a)) { ev.preventDefault(); ev.stopImmediatePropagation(); toast("In der Vorschau gesperrt"); }
}, true);
