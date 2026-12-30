/* ========== Speichern (nur auf diesem Gerät) ========== */
/* 3.227 Vorschau mit Beispiel-Charakteren (Pauls Wunsch, ersetzt die verdeckte Appvorschau aus 3.122): PREVIEW = ID des gewählten
   Charakters oder null. Solange sie an ist, kommt alles aus PV_MEM (nur Arbeitsspeicher) – der echte Stand wird weder gelesen noch
   geschrieben, es gibt also nichts zu verdecken. Beim Beenden lädt die App neu und alles aus der Vorschau ist weg (03ze_vorschau.js). */
const KEY_PREVIEW = "grind.preview.v1";
let PREVIEW = null; try { PREVIEW = localStorage.getItem(KEY_PREVIEW) || null; } catch (e) {}
const PV_MEM = Object.create(null);
const store = {
  get(k) { if (PREVIEW) return k in PV_MEM ? PV_MEM[k] : null; try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { if (PREVIEW) { PV_MEM[k] = v; return true; } try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del(k) { if (PREVIEW) { delete PV_MEM[k]; return; } try { localStorage.removeItem(k); } catch (e) {} },
  keys() { if (PREVIEW) return Object.keys(PV_MEM); try { return Object.keys(localStorage); } catch (e) { return []; } },
};
/* ---------- Verlauf: ältere Monate in IndexedDB (3.233, Pauls Ja, 30.12.2026) ----------
   Der Verlauf wächst um gut 10.000 Zeichen am Tag, der localStorage fasst in Safari nur 5 MB. Dort bleiben der laufende und der vorige Monat, ältere liegen
   in „grind-logs“. In LOGS und im Backup ist alles wie vorher vollständig.
   - KEY_LIDX ist das Verzeichnis: { Monat: { n: Länge, h: Prüfsumme } }, del = gelöscht (in IndexedDB noch aufzuräumen), part = nur neue Einträge im
     localStorage, der Rest war nicht lesbar, r = kommt aus einem Backup (älterer Inhalt gilt dann nicht).
   - Steht ein Monat im localStorage, gilt immer diese Fassung. Gelöscht wird sie erst, wenn IndexedDB beim Zurücklesen genau dasselbe liefert.
   - Fehlt beim Start ein Monat aus dem Verzeichnis, startet die App nicht mit halbem Verlauf (Level und Gold wären falsch), sondern zeigt logdbBlock (07_app.js). */
const KEY_LIDX = "grind.logs.idx.v1";
const lhash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 ^ s.charCodeAt(i)) | 0; return h >>> 0; };
const LOGDB = { db: null, ready: false, shut: false, raw: {}, idx: {}, miss: [], stale: [], dirty: {}, busy: null, again: false, timer: 0,
  old(mk) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 1); return mk < monthKey(d.getTime()); },
  setIdx() { return store.set(KEY_LIDX, JSON.stringify(this.idx)); },
  readIdx() { try { this.idx = JSON.parse(store.get(KEY_LIDX) || "{}") || {}; } catch (e) { console.warn("Verlauf:", e); this.idx = {}; } },
  need() { return Object.keys(this.idx).filter(mk => !this.idx[mk].del && (this.idx[mk].part || store.get(KEY_LOG + mk) == null)); },
  open() { return new Promise((res, rej) => { const r = indexedDB.open("grind-logs", 1); r.onupgradeneeded = () => r.result.createObjectStore("m"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  /* iOS trennt die Verbindung manchmal im Hintergrund: dann einmal neu öffnen */
  async tx(mode, fn) { for (let k = 0; ; k++) try { if (!this.db) this.db = await this.open(); return await new Promise((res, rej) => { const t = this.db.transaction("m", mode, { durability: "strict" }), out = {}; fn(t.objectStore("m"), out); t.oncomplete = () => res(out); t.onerror = t.onabort = () => rej(t.error || new Error("IndexedDB")); }); } catch (e) { this.db = null; if (k) throw e; } },
  read(keys) { return this.tx("readonly", (o, out) => { if (keys) for (const k of keys) { const q = o.get(k); q.onsuccess = () => { out[k] = q.result; }; } else { const q = o.openCursor(); q.onsuccess = () => { const c = q.result; if (c) { out[c.key] = c.value; c.continue(); } }; } }); },
  write(put, del = []) { return this.tx("readwrite", o => { for (const k in put) o.put(put[k], k); for (const k of del) o.delete(k); }); },
  async load() { if (PREVIEW) return true; this.readIdx(); try { const a = await this.read(); if (this.shut) return false; this.raw = a; this.ready = true; } catch (e) { console.warn("Verlauf:", e); this.ready = false; if (this.shut) return false; }
    this.miss = this.need().filter(mk => { const v = this.raw[mk], x = this.idx[mk]; return typeof v !== "string" || (x.r && !(v.length === x.n && lhash(v) === x.h)); }); return this.ready && !this.miss.length; },
  /* in loadAll(): Monate aus IndexedDB dazunehmen */
  merge() { for (const mk in this.raw) { const x = this.idx[mk]; if ((x && x.del) || this.miss.includes(mk)) continue; let a; try { a = JSON.parse(this.raw[mk]); } catch (e) { console.warn("Verlauf:", e); if (!LOGS[mk]) this.miss.push(mk); continue; }
      if (!Array.isArray(a)) continue; if (!LOGS[mk]) { LOGS[mk] = a; if (x && x.h !== lhash(this.raw[mk])) this.stale.push(mk); }
      else if (x && x.part) { const have = new Set(LOGS[mk].map(e => e.id)); LOGS[mk] = a.filter(e => !have.has(e.id)).concat(LOGS[mk]).sort((p, q) => p.t - q.t); if (store.set(KEY_LOG + mk, JSON.stringify(LOGS[mk]))) { delete x.part; this.setIdx(); } } }
    this.raw = {}; },
  /* von saveLog: true = übernommen, sonst schreibt saveLog in den localStorage */
  take(mk, s) { if (PREVIEW) return false; const x = this.idx[mk], gone = this.miss.includes(mk);
    if (gone) { if (s) x.part = 1; else delete x.part; this.setIdx(); return false; }
    if (!s) { delete this.dirty[mk]; if (x && !x.del) { this.idx[mk] = { del: 1 }; this.setIdx(); this.soon(); } return false; }
    if (!this.old(mk) || !this.ready) return false; this.soon();
    if (store.get(KEY_LOG + mk) != null) return false; let sum = s.length; for (const k of store.keys()) if (k.startsWith(KEY_LOG) && this.old(k.slice(KEY_LOG.length))) sum += store.get(k).length;
    if (sum <= 7e5) { delete this.dirty[mk]; return false; } this.put(mk, s); return true; },   // ein geänderter alter Monat geht erst in den localStorage (sofort sicher), viele auf einmal direkt nach IndexedDB
  put(mk, s, r) { this.dirty[mk] = s; this.idx[mk] = { n: s.length, h: lhash(s) }; if (r) this.idx[mk].r = 1; this.setIdx(); this.soon(); },
  /* alles bisher Gelagerte vergessen (Backup laden, alles löschen) */
  drop() { if (PREVIEW) return; for (const mk in this.idx) this.idx[mk] = { del: 1 }; this.dirty = {}; this.miss = []; this.stale = []; this.setIdx(); this.soon(); },
  soon() { clearTimeout(this.timer); this.timer = setTimeout(() => this.move(), 300); },
  move() { if (PREVIEW || !this.ready) return Promise.resolve(false); if (this.busy) { this.again = true; return this.busy; }
    return this.busy = this.run().catch(e => { console.warn("Verlauf:", e); return this.back(); }).then(ok => { this.busy = null; if (this.again) { this.again = false; return this.move(); } return ok; }); },
  /* IndexedDB nimmt nichts an: zurück in den localStorage */
  back() { let ok = true; for (const mk in this.dirty) if (store.set(KEY_LOG + mk, this.dirty[mk])) delete this.dirty[mk]; else ok = false; if (!ok) { saveOk = false; flagSave(); } return false; },
  async run() { const put = {}, lk = mk => KEY_LOG + mk, off = Object.keys(this.idx).filter(mk => this.idx[mk].del);
    for (const k of store.keys()) { const mk = k.slice(KEY_LOG.length); if (k.startsWith(KEY_LOG) && LOGS[mk] && this.old(mk) && !this.miss.includes(mk) && !(this.idx[mk] || {}).part) put[mk] = store.get(k); }
    Object.assign(put, this.dirty); const ks = Object.keys(put), del = off.filter(mk => !(mk in put)); if (!ks.length && !del.length) return true;
    await this.write(put, del); const back = await this.read(ks.concat(del));
    for (const mk of del) if (back[mk] === undefined && (this.idx[mk] || {}).del) delete this.idx[mk];
    for (const mk of ks) { if (back[mk] !== put[mk]) throw new Error("Kontrolle fehlgeschlagen: " + mk); const own = this.dirty[mk] === put[mk]; if (!own && store.get(lk(mk)) !== put[mk]) continue;   // inzwischen geändert: nächster Lauf
      const was = this.idx[mk]; this.idx[mk] = { n: put[mk].length, h: lhash(put[mk]) }; if (!this.setIdx() && !own) { store.del(lk(mk)); if (!this.setIdx()) { this.idx[mk] = was; store.set(lk(mk), put[mk]); continue; } }
      if (own) delete this.dirty[mk]; if (store.get(lk(mk)) === put[mk]) store.del(lk(mk)); }
    this.setIdx(); return true; } };
let saveOk = true;
function loadAll() {
  if (PREVIEW) { pvLoad(); return; }   // 3.227: Beispiel-Charakter statt des eigenen Stands
  const raw = store.get(KEY_STATE);
  if (raw) { try { S = JSON.parse(raw); } catch (e) { S = null; } }
  AVATAR = store.get(KEY_AVATAR);
  LOGS = {};
  for (const k of store.keys()) if (k.startsWith(KEY_LOG)) { try { LOGS[k.slice(KEY_LOG.length)] = JSON.parse(store.get(k)) || []; } catch (e) {} }
  LOGDB.merge();
  if (S) migrate();
}
function migrate() {
  S.settings = Object.assign({ normalize: true, decay: true, theme: "system", accent: "blue", bars: "gradient", luck: "normal" }, S.settings || {});
  migrateRewards();
  S.ranks = S.ranks || DEFAULT_RANKS; S.classes = S.classes || DEFAULT_CLASSES;
  for (const n of Object.values(S.nodes || {})) if (n.train && n.train.vol && n.train.vol !== 1) n.train.vol = n.train.vol < 1 ? 2 / 3 : 4 / 3;   // Volumenbedarf ab 1.17.1: geringer / normal / erhöht
  if ((S.rankSet || 1) < 2) { S.ranks = DEFAULT_RANKS; S.classes = DEFAULT_CLASSES; S.rankSet = 2; }
  S.tags = S.tags || {}; if (!S.tags.ohne) S.tags.ohne = "Ohne Kategorie";
  S.nodes = S.nodes || {}; S.tasks = S.tasks || {};
  for (const t of Object.values(S.tasks)) { t.links = t.links || []; if (!S.tags[t.tag]) t.tag = "ohne"; }
  /* Säulen (1.19): Die neue Gewichtung ändert das Charakter-Level. Das ist kein echter Rekord,
     darum den Rekord einmalig auf den neuen Stand setzen (keine Truhe dafür). */
  /* Regelwerk: Arbeitszeit inkl. Weg (Referenz 45 h). Stufe 1 (1.22), Stufe 2 (1.23): Arbeitsvertrag am Talent Freizeit statt Home-Office-Tage */
  if ((S.rulesV || 0) < 2) {
    const w = S.nodes["49ace320"];
    if (w && w.kind === "wert") { w.name = "Arbeitszeit inkl. Weg"; w.ref = 45; w.goal = 20; w.unit = "h/Woche"; w.desc = "Automatisch: Wochenstunden laut Vertrag + Arbeitsweg (entfällt bei Home Office) + Mehrarbeit, Schnitt der letzten 28 Tage. Vertrag pflegst du am Talent Freizeit. Weniger ist besser."; }
    const ft = S.nodes[WORK_TALENT]; if (ft && !ft.work) ft.work = { hours: 40, ho: true, commute: 1 };   // Paul: kompletter Home-Office-Vertrag
    const ho = S.tasks["homeoff1"];
    if (ho && !Object.values(LOGS || {}).some(a => a.some(e => e.task === "homeoff1"))) delete S.tasks["homeoff1"];   // Aufgabe aus 1.22, nur wenn nie benutzt
    S.rulesV = 2;
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 3 (1.24): Freiheit aus echten Angaben in € / Liter / kWh */
  if ((S.rulesV || 0) < 3) {
    S.fin = Object.assign({ passiv: 0, rate: 1400, ruecklagen: 35000, sachwerte: 5500, restschuld: 323000, wasser: 386, strom: 9.6 }, S.fin || {});
    const u = (id, unit, desc) => { const n = S.nodes[id]; if (n) { n.unit = unit; n.desc = desc; } };
    u("fpassiv1", "% der Ausgaben", "Passives Einkommen ÷ monatliche Ausgaben. Ausgaben = 2.400 € + Kreditrate. Du trägst nur Euro-Beträge ein.");
    u("05ad260a", "Monate", "(Rücklagen + Sachwerte) ÷ (Ausgaben − passives Einkommen). Hauswert zählt nicht, er bezahlt keine Ausgaben.");
    u("80d926d7", "€", "Restschuld laut Kreditkonto. 376.000 € = Level 30, schuldenfrei = Level 100.");
    u("7f675a15", "Tage", "Liter Trinkwasser und Getränke ÷ 4 L pro Tag (2 Personen, BBK).");
    u("284c52b5", "Tage", "kWh in Speicher und Powerstation ÷ 1,5 kWh pro Tag (Grundbedarf 2,5 kWh − ca. 1 kWh PV im Winter). Gilt nur mit Notstrom-fähiger Anlage.");
    S.rulesV = 3;
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 4 (1.25): Ausdauer und Kraft abgeschlossen – fehlende Einheiten ergänzen */
  if ((S.rulesV || 0) < 4) {
    const unit = { "2e9072ac": "s", "1a52b79d": "s", "5e9f28c6": "Schläge/min", "111": "kg", "112": "kg", "113": "kg", "114": "kg", "115": "kg", "5ec37f29": "kg" };
    for (const id in unit) { const n = S.nodes[id]; if (n && !n.unit) n.unit = unit[id]; }
    S.rulesV = 4;
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 5 (1.26): Status materialistisch – Einkommen 40 · Vermögen 40 · Lebensstandard 20, fest, nur Einträge.
     Bisherige Talente von Status wandern in ein eigenes Attribut „Status (alt)“ (zählt nicht zum Level, kann gelöscht werden). */
  if ((S.rulesV || 0) < 5) migrateStatus();
  /* Stufe 6 (1.27): Lebensstandard + Ausstattung (Haus 75 · Auto 20 · Ausstattung 5) */
  if ((S.rulesV || 0) < 6) {
    S.fin = Object.assign({}, FIN_DEFAULTS, S.fin || {});
    if (S.nodes["stLebe01"] && !S.nodes["stAusst1"]) { const v = +S.fin.ausstattung || 0;
      S.nodes["stAusst1"] = { id: "stAusst1", name: "Ausstattung", parent: "stLebe01", weight: 0, order: 2, xp: 0, kind: "wert", ref: 2000, goal: 20000, unit: "€", cur: v, hist: [[Date.now(), v]],
        desc: "Anschaffungswert der Geräte und Dinge, die Lebensstandard zeigen (Küche, Technik). 2.000 € = Level 30, 20.000 € = Level 100. Grenzen sind Schätzungen." }; }
    S.rulesV = 6; touch();
    if (S.best) { const m = model(); for (const id in m.info) { const L = Math.floor(m.info[id].level); if (L > (S.best[id] ?? -1)) S.best[id] = L; } }
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 7 (1.28): Lebensstandard ebenfalls auf Log-Skala (jede Verdopplung zählt gleich viel) */
  if ((S.rulesV || 0) < 7) {
    for (const id of ["stHaus01", "stAuto01", "stAusst1"]) { const n = S.nodes[id]; if (n) { n.scale = "log"; if (n.desc && !/Log-Skala/.test(n.desc)) n.desc += " Log-Skala: jede Verdopplung zählt gleich viel."; } }
    S.rulesV = 7; touch();
    if (S.best) { const m = model(); for (const id in m.info) { const L = Math.floor(m.info[id].level); if (L > (S.best[id] ?? -1)) S.best[id] = L; } const C = Math.floor(m.level); if (C > (S.best.__char ?? -1)) S.best.__char = C; }
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 8 (1.29): Lebensstandard = ein Messwert (Summe Haus + Auto + Ausstattung, Log-Skala); Einkommen nur Grundgehalt pflegen */
  if ((S.rulesV || 0) < 8) {
    S.fin = Object.assign({}, FIN_DEFAULTS, S.fin || {}); delete S.fin.mehrStd;
    for (const id of ["stHaus01", "stAuto01", "stAusst1"]) delete S.nodes[id];
    if (S.nodes["stLebe01"]) { const v = Math.round(INPUTS.stLebSum.calc(S.fin) * 10) / 10;
      S.nodes["stLebSum"] = { id: "stLebSum", name: "Lebensstandard", parent: "stLebe01", weight: 0, order: 0, xp: 0, kind: "wert", scale: "log", ref: 50000, goal: 650000, unit: "€", cur: v, hist: [[Date.now(), v]],
        desc: "Haus + Auto + Ausstattung, was ihr nutzt (egal ob gekauft, geleast oder Dienstwagen). Log-Skala: schon wenig bringt viel, jede Verdopplung zählt gleich. 50.000 € ≈ Median Ost (meist Miete, Auto, Hausrat), 650.000 € ≈ Top 10 % Ost. Grenzen sind Schätzungen." }; }
    const b = S.nodes["stBrutto"]; if (b) { b.name = "Jahresbrutto"; b.desc = "Grundgehalt + Mehrarbeit der letzten 12 Monate (Aufgabe „Mehrarbeit“, +25 %). Du pflegst nur das Grundgehalt. 46.000 € = Median Ost (Destatis 2025), 86.000 € ≈ Top 10 % Ost."; }
    S.rulesV = 8; touch();
    if (S.best) { const m = model(); for (const id in m.info) { const L = Math.floor(m.info[id].level); if (L > (S.best[id] ?? -1)) S.best[id] = L; } const C = Math.floor(m.level); if (C > (S.best.__char ?? -1)) S.best.__char = C; }
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 9 (1.30): Status gestrafft – Einkommen, Vermögen, Lebensstandard sind direkt die Messwerte (keine Zwischen-Talente) */
  if ((S.rulesV || 0) < 9) {
    const mv = (id, name, order, oldParent) => { const n = S.nodes[id]; if (n) { n.parent = "fdd59cf2"; n.name = name; n.order = order; if (S.nodes[oldParent]) { delete S.nodes[oldParent]; } } };
    mv("stBrutto", "Einkommen", 0, "stEink01"); mv("stNetto1", "Vermögen", 1, "stVerm01"); mv("stLebSum", "Lebensstandard", 2, "stLebe01");
    S.rulesV = 9; touch();
    if (S.best) { const m = model(); for (const id in m.info) { const L = Math.floor(m.info[id].level); if (L > (S.best[id] ?? -1)) S.best[id] = L; } }
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 10 (1.33): Gesundheit neu – Verhalten der letzten 28 Tage (siehe 03g_health.js) */
  if ((S.rulesV || 0) < 10) {
    migrateHealth(); S.rulesV = 10; touch();
    if (S.best) { const m = model(); for (const id in m.info) { const L = Math.floor(m.info[id].level); if (L > (S.best[id] ?? -1)) S.best[id] = L; } const C = Math.floor(m.level); if (C > (S.best.__char ?? -1)) S.best.__char = C; }
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 11 (1.34): Lymphe & Bewegung als ein Messwert (Tagesdosis) */
  if ((S.rulesV || 0) < 11) {
    ensureHealthNodes(); S.rulesV = 11; touch();
    if (S.best) { const m = model(); for (const id in m.info) { const L = Math.floor(m.info[id].level); if (L > (S.best[id] ?? -1)) S.best[id] = L; } const C = Math.floor(m.level); if (C > (S.best.__char ?? -1)) S.best.__char = C; }
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 12 (1.35): Gesundheit entwickelt sich in 28-Tage-Zyklen, Start Level 20 */
  if ((S.rulesV || 0) < 12) {
    S.hprog = S.hprog || { start: dayStart(Date.now()), done: 0, t: {} };
    for (const T of HEALTH) S.hprog.t[T.id] = S.hprog.t[T.id] || { L: HPROG.start, hist: [] };
    S.rulesV = 12; touch();
    if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  /* Stufe 13 (1.36): Gesundheits-Messwerte mit Referenz 0 → Referenz 30 % des Ziels (nichts tun = Form 0) */
  if ((S.rulesV || 0) < 13) { ensureHealthNodes(); S.rulesV = 13; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  /* Stufe 14 (1.37): Gesundheit mit Form-Kurven (Nullpunkt statt Referenz) */
  if ((S.rulesV || 0) < 14) { ensureHealthNodes(); S.rulesV = 14; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  /* Stufe 15 (1.38): Kopf & Pflege entfernt, Vitamine & Zink → Ernährung */
  if ((S.rulesV || 0) < 15) { ensureHealthNodes(); S.rulesV = 15; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  /* Stufe 16 (1.39): Schlaf mit Einschlafzeit und Regelmäßigkeit (Eintrag „Ins Bett“) statt „Schlafenszeit eingehalten“ */
  if ((S.rulesV || 0) < 16) { ensureHealthNodes(); S.rulesV = 16; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  /* Stufe 17 (1.41): Dailies entfallen, Tagesziele kommen aus Gesundheit. Alte Tagesziele bleiben als t.dailyOld gespeichert. */
  if ((S.rulesV || 0) < 17) { for (const t of Object.values(S.tasks)) if (t.daily) { t.dailyOld = t.daily; delete t.daily; } S.rulesV = 17; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  /* Stufe 18 (1.43): Lymph-Routine allein 6×, Schlaf mit Koffein-Grenze */
  if ((S.rulesV || 0) < 18) { ensureHealthNodes(); S.rulesV = 18; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  /* Stufe 19 (1.44): Training als Wochendosis (Sätze + Zone 2 additiv) */
  if ((S.rulesV || 0) < 19) { ensureHealthNodes(); S.rulesV = 19; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  /* Stufe 20 (1.46): Training mit allgemeiner Aufgabe „Harte Sätze“ (40/Woche) statt Trainingsreiz */
  if ((S.rulesV || 0) < 20) { ensureHealthNodes(); S.rulesV = 20; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  /* Stufe 21 (1.47): einmal aufräumen – alte Wurzeln und Archiv-Aufgaben löschen */
  if ((S.rulesV || 0) < 21) { const r = cleanupOld(); S.rulesV = 21; if (r.nodes || r.tasks) S.cleanupNews = r; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  /* Stufe 22 (1.48): Haut & Haare (Dermaroller) */
  if ((S.rulesV || 0) < 22) { ensureHealthNodes(); if (S.hprog) for (const T of HEALTH) S.hprog.t[T.id] = S.hprog.t[T.id] || { L: HPROG.start, hist: [] }; S.rulesV = 22; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  if ((S.rulesV || 0) < 23) { ensureHealthNodes(); S.rulesV = 23; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  if ((S.rulesV || 0) < 24) { ensureHealthNodes(); S.rulesV = 24; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  if ((S.rulesV || 0) < 25) { ensureHealthNodes(); S.rulesV = 25; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  if ((S.rulesV || 0) < 26) { ensureHealthNodes(); S.rulesV = 26; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.60: „Trockenbau“ nicht mehr als Trockenbürsten
  if ((S.rulesV || 0) < 27) { ensureHealthNodes(); S.rulesV = 27; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.61: Süßes/Junk/Alkohol als Mengen
  if ((S.rulesV || 0) < 28) { ensureHealthNodes(); S.rulesV = 28; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.64: Erklärungen, Junk Food in ½ Portionen
  if ((S.rulesV || 0) < 29) { for (const t of Object.values(S.tasks)) if (/^tageslicht am morgen$/i.test(t.name || "")) { t.name = "Tageslicht"; t.desc = t.desc || "Mindestens 10–20 Minuten draußen bei Tageslicht. Zählt nach Uhrzeit: morgens am meisten, später am Tag weniger. Über „…“ kannst du die Uhrzeit nachtragen."; }
    ensureHealthNodes(); S.rulesV = 29; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.66: Tageslicht nach Uhrzeit
  if ((S.rulesV || 0) < 30) { ensureHealthNodes(); S.rulesV = 30; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.67: Koffein 13:30 + Menge, Tageslicht steiler
  if ((S.rulesV || 0) < 31) { ensureHealthNodes(); S.rulesV = 31; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.68: Lymph-Dosen höher, harte Sätze zählen mit
  if ((S.rulesV || 0) < 32) { ensureHealthNodes(); S.rulesV = 32; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.72: Satz-Ziele 15/40, Isolation ×0,5
  if ((S.rulesV || 0) < 33) { if (S.hprog) for (const T of HEALTH) { const st = S.hprog.t[T.id] = S.hprog.t[T.id] || { hist: [] }, b = HP_BASE[T.id] ?? HPROG.start; st.L = b; st.c0 = b; st.floor = Math.min(HPROG.start, b); }
    S.rulesV = 33; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.73: eigene Ausgangswerte je Talent
  if ((S.rulesV || 0) < 34) { if (S.settings.gold && +S.settings.gold.drop === 6) S.settings.gold.drop = 2; S.rulesV = 34; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.74: weniger Zufallsfunde
  if ((S.rulesV || 0) < 35) { ensureOrd(); S.rulesV = 35; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.76: Ordnung (Haus & Garten)
  if ((S.rulesV || 0) < 36) { ensureOrd(); S.ord.start = Date.now(); S.ord.c0 = ORD.c0; S.rulesV = 36; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.77: Start unordentlich (45 %)
  if ((S.rulesV || 0) < 37) { ensureOrd(); S.rulesV = 37; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.80: Unordnung kostet Status (Beschreibung anpassen)
  if ((S.rulesV || 0) < 38) {   // 1.81: Heizung aus Tagen ohne Gas + kg Gas, Strom zusätzlich mit Benzin
    const h = S.nodes["51c9f91f"]; S.fin = S.fin || {};
    if (S.fin.heizbasis == null) S.fin.heizbasis = h && isFinite(+h.cur) && h.cur !== null && h.cur !== "" ? +h.cur : 1;
    if (S.fin.gas == null) S.fin.gas = 0; if (S.fin.benzin == null) S.fin.benzin = 0;
    const u = (id, desc) => { const n = S.nodes[id]; if (n) { n.unit = "Tage"; n.desc = desc; } };
    u("284c52b5", "(kWh in Speicher und Powerstation + Liter Benzin × 1,75 kWh über einen Inverter-Generator) ÷ 1,5 kWh pro Tag (Grundbedarf 2,5 kWh − ca. 1 kWh PV im Winter). Gilt nur mit Ersatzstrom-fähiger Anlage.");
    u("51c9f91f", "Tage ohne Gas + kg Propan × 12,87 kWh ÷ 24 kWh pro Tag (ein Raum mit Gasofen, 2 kW × 12 h). Nur mit Gasofen für Innenräume (Sauerstoffmangelsicherung) und CO-Melder.");
    S.rulesV = 38; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }
  if ((S.rulesV || 0) < 39) { if (S.ord) ensureOrd(); S.rulesV = 39; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.87: Saugen & Wischen je Etage
  if ((S.rulesV || 0) < 40) { const t = S.tasks.orHwr1; if (t && t.ord && !t.ord.n && +t.ord.d === 3) { t.ord.d = 14; t.ord.n = 5; } S.rulesV = 40; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 1.88: Wäsche 5× in 14 Tagen
  /* rulesV 41 (2.19, Mehrarbeit nur Gewinne) in 2.20 auf Pauls Wunsch zurückgenommen: ehrliche Bilanz, auch negativ */
  if ((S.rulesV || 0) < 42) { ensureHealthNodes(); S.rulesV = 42; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 2.29: Joggen zählt als Zone 2
  if ((S.rulesV || 0) < 43) { if (S.nodes.ghBettZt) S.nodes.ghBettZt.unit = "% (21–23 Uhr = 100)"; S.rulesV = 43; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 2.30: Einschlafzeit 21–23 Uhr = 100
  if ((S.rulesV || 0) < 44) { if (!fastTid()) S.tasks.tghFasten = { id: "tghFasten", name: "Wasserfasten", unit: "h", tag: "ohne", links: [], count: 0 }; S.fast = S.fast || {}; S.rulesV = 44; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 2.45: Wasserfasten
  if ((S.rulesV || 0) < 45) {   // 2.53: dauerhafte Fähigkeiten aus der Waffenkammer werden Talente (S.boosts → S.perks)
    if (S.boosts) { S.perks = S.perks || {}; for (const k in S.boosts) S.perks[k] = Math.max(S.perks[k] || 0, S.boosts[k] || 0); delete S.boosts; }
    S.rulesV = 45; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 46) {   // 2.55: neue Rivalen-Level (RIVAL_BASE_255) auch im schon ausgelosten Turnier, solange noch kein Kampf entschieden ist
    const T = S.tour;
    if (T && T.lv && !Object.keys(T.res || {}).length && typeof RIVAL_BASE_255 !== "undefined")
      for (const id in RIVAL_BASE_255) { const r = RIVALS.find(x => x[0] === id); if (r && T.lv[id] != null) T.lv[id] = Math.round(rivalLv(r, Math.min(Date.now(), T.start)) * 100) / 100; }
    S.rulesV = 46; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 47) { if (S.ord) ensureOrd(); S.rulesV = 47; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 2.56: „Ordnung machen“ je Etage (EG 4×, OG/DG 2× pro Woche, je 5 min)
  if ((S.rulesV || 0) < 48) { ensureHeatTask(); S.rulesV = 48; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 2.57: Sauna / heißes Bad (Wärme-Bonus, bis 100 min als Zone 2)
  const keep262 = (S.rulesV || 0) < 51 ? Object.fromEntries(testPerkEntries().map(([, e]) => [e.id, e.g])) : null;   // 2.62: Gold vor 2.60/2.61-Umrechnung festhalten
  if ((S.rulesV || 0) < 49) {   // 2.60: Talente günstiger – schon gekaufte Stufen auf den neuen Preis setzen, Differenz zurück
    let back = 0;
    for (const mk in LOGS) { let ch = false; for (const e of LOGS[mk]) if (e.k === "perk" && !e.g0) { const p = perkDef(e.perk), c = p && p.tiers[e.lv - 1] ? p.tiers[e.lv - 1][1] : null; if (c != null && -e.g > c) { e.g0 = e.g; back += -e.g - c; e.g = -c; ch = true; } } if (ch) saveLog(mk); }
    if (back > 0) S.refund260 = back;
    S.rulesV = 49; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 50) {   // 2.61: Preise wieder höher – Erstattung aus 2.60 neu rechnen: bezahlt wird höchstens, was damals bezahlt wurde
    let back = 0;
    for (const mk in LOGS) { let ch = false; for (const e of LOGS[mk]) if (e.k === "perk" && e.g0) { const p = perkDef(e.perk), c = p && p.tiers[e.lv - 1] ? p.tiers[e.lv - 1][1] : null; if (c == null) continue;
      if (c < -e.g0) { if (e.g !== -c) { e.g = -c; ch = true; } back += -e.g0 - c; } else { e.g = e.g0; delete e.g0; ch = true; } } if (ch) saveLog(mk); }
    S.refund260 = back || undefined;
    S.rulesV = 50; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 51) {   // 2.62: erste drei Talentkäufe = Testphase → zurückgenommen, keine Erstattung, Kontostand bleibt wie angezeigt
    S.perks = S.perks || {};
    for (const [mk, e] of testPerkEntries()) {
      if (keep262 && keep262[e.id] != null) e.g = keep262[e.id];
      delete e.g0; e.back = 1;
      S.perks[e.perk] = Math.max(0, (S.perks[e.perk] || 0) - 1);
      for (const m2 in LOGS) { let ch = false; for (const x of LOGS[m2]) if (x.k === "perk" && x.perk === e.perk && !x.back && x.t > e.t && x.lv > 1) { x.lv--; x.name = `${perkDef(x.perk).name} Stufe ${x.lv}`; ch = true; } if (ch) saveLog(m2); }
      saveLog(mk);
    }
    if (S.settings && S.settings.serie == null && typeof serieThr === "function") S.settings.serie = serieThr();   // Spiel-Einstellungen fest (GAME_LOCK): Standardwert ausdrücklich speichern
    S.rulesV = 51; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 52) {   // 2.63: Zeilen, deren Aufgabe schon gelöscht wurde (Dermaroller Gesicht), entfernen
    for (const i of HEALTH_ITEMS) { const n = S.nodes[i.id]; if (!n || !hRowItem(i.id) || !(n.src || []).length) continue; if (!n.src.some(x => S.tasks[x])) healthOffRow(i.id); }
    for (const n of Object.values(S.nodes)) if (n.src) { n.src = n.src.filter(x => S.tasks[x]); if (n.srcParts) n.srcParts = n.srcParts.map(p => p.filter(x => S.tasks[x])); }   // Verweise auf gelöschte Aufgaben weg
    if (S.nodes.ghHautHa) S.nodes.ghHautHa.desc = HEALTH.find(t => t.id === "ghHautHa").desc;
    S.rulesV = 52; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 53) {   // 2.64: Creatin in der Nahrungsergänzung (einfach gewichtet)
    ensureCreatin();
    S.rulesV = 53; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 54) {   // 2.65: Talent Körperwerte (25 % der Gesundheit), Messungen als Verlaufseinträge k:"mark"
    if (S.nodes[HEALTH_ATTR] && !S.nodes[KOERPER]) S.nodes[KOERPER] = { id: KOERPER, name: "Körperwerte", parent: HEALTH_ATTR, kind: "koerper", weight: 0, order: 9, xp: 0,
      desc: "Messwerte statt Verhalten: Blutdruck (40 %), Taille ÷ Größe (35 %) und Körperfett (25 %), je 0–100 Punkte nach dem Life's Essential 8 der American Heart Association (Taille nach NICE, Körperfett nach Gallagher 2000). 25 % der Gesundheit, zählt sofort, monatlich messen. Blutfette und Blutzucker nur als Verlauf. Ohne neue Messung verblassen gute Werte langsam auf 50." };
    S.markStart = S.markStart || Date.now();
    S.rulesV = 54; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 55) {   // 2.66: Tageslicht als Dosis, Schnellknopf +15 (Extra-Aufgaben seit 2.67 nicht mehr)
    ensureLightTasks();
    S.rulesV = 55; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 56) {   // 2.67: eine Aufgabe Tageslicht mit Schaltern ☁️/🪟 – Einträge aus „bewölkt“/„am Fenster“ übernehmen
    mergeLightTasks();
    S.rulesV = 56; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 57) {   // 2.68: „Bildschirm aus“ zählt die Minuten bis „Ins Bett“ (60 = 100 %), ältere Einträge unverändert
    for (const t of Object.values(S.tasks)) if (/^bildschirm aus\b/i.test(t.name || "")) { if (/1 ?h vor dem schlafen/i.test(t.name)) t.name = "Bildschirm aus"; t.desc = "Tippe „Jetzt“, wenn Handy, TV und PC weg sind. Gezählt wird bis „Ins Bett“: 60 min = 100 %, 30 = 75 %, 15 = 44 %. Kurz eintragen zählt nicht."; }
    S.screenStart = S.screenStart || Date.now();
    S.rulesV = 57; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 58) {   // 2.72: Joggen in Zone 2 übernehmen (🏃), Aufgabe Joggen entfällt
    mergeJogTasks();
    S.rulesV = 58; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 59) {   // 2.73: Energiekosten als eigene Ausgaben, Einspeisung als passives Einkommen, Kreditrate aus den Krediten (Werte setzt energyTick mit Eintrag)
    const n = S.nodes.fpassiv1; if (n) n.desc = "Passives Einkommen ÷ monatliche Ausgaben. Passiv = Einspeisevergütung PV + sonstiges. Ausgaben = 2.152 € Grundkosten + Strom + Heizung + Kreditrate (aus den Krediten, sinkt mit jedem abbezahlten Kredit). Du trägst nur Euro-Beträge ein.";
    S.rulesV = 59; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 60) {   // 2.74: „Wasserfasten“ heißt „Fasten“ (Wasser oder 🥕 Saft), Bonus bis +10
    const ft = S.tasks[fastTid() || ""]; if (ft && /^wasserfasten$/i.test(ft.name || "")) ft.name = "Fasten";
    S.rulesV = 60; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 61) {   // 2.85: Softwareanalyse als Status-Messwert (12,5 %) + Aufgabe + Frei-Tage
    if (!S.nodes.stLeist1 && S.nodes.fdd59cf2) S.nodes.stLeist1 = { id: "stLeist1", name: "Softwareanalyse", parent: "fdd59cf2", weight: 0, order: 3, xp: 0, kind: "wert", ref: 3, goal: 7, unit: "h/Tag", autoSkip: true, desc: "Berufliche Leistung: Stunden Softwareanalyse an Stories/Tasks pro Arbeitstag (ohne Austausch, Termine, Boards, Sprintplanung), Schnitt der letzten 28 Tage. 4 h = mittelmäßig, 6 h = Ziel, 7 h = 100 %. Mo–Fr ohne „Frei“; Wochenend-Stunden kommen dazu.", hist: [] };
    if (!S.tasks.tStEntw1) S.tasks.tStEntw1 = { id: "tStEntw1", name: "Softwareanalyse", unit: "h", step: 0.5, links: [], count: 0, since: Date.now(), desc: "Nur Softwareanalyse an Stories/Tasks: Analyse, Umsetzung, Tests, Doku. Austausch, Termine, Probleme klären, Boards prüfen und Sprintplanung zählen nicht." };
    if (!S.devStart) S.devStart = Date.now(); S.workOff = S.workOff || {};
    S.rulesV = 61; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 62) {   // 2.86: Begriff „Softwareanalyse“ statt „Entwicklung“ (Pauls Wunsch)
    const n = S.nodes.stLeist1; if (n) { if (n.name === "Entwicklungszeit") n.name = "Softwareanalyse"; if (n.desc) n.desc = n.desc.replace("Stunden an entwicklungsbezogenen Aufgaben", "Stunden Softwareanalyse an Stories/Tasks"); }
    const t = S.tasks.tStEntw1; if (t) { if (t.name === "Entwicklung") t.name = "Softwareanalyse"; if (t.desc) t.desc = t.desc.replace("Nur entwicklungsbezogene Arbeit an Stories/Tasks:", "Nur Softwareanalyse an Stories/Tasks:"); }
    { const ft = S.tasks[fastTid() || ""]; if (ft && /^wasserfasten$/i.test(ft.name || "")) ft.name = "Fasten"; }   // 2.85 hatte die Reihenfolge 61 vor 60 vertauscht
    S.rulesV = 62; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 63) {   // 2.89: Turniersiege zählen (Endlos-Modus, Meister-Sterne); bisherige Siege aus dem Turnier-Verlauf
    if (S.tourWins == null) S.tourWins = (S.tourLog || []).filter(x => x.place === 1).length;
    S.rulesV = 63; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 64) {   // 2.92: Einsätze, Ruhmeshalle aus bisherigen Turnieren (Finale, Halbfinale, Sieg, Silber-Sieg)
    S.bets = S.bets || [];
    if (!S.hallLog) S.hallLog = (S.tourLog || []).filter(x => x.place === 1 || x.place === 2 || x.place === 3 || x.place === 4 || x.place === 33).map(x => ({ id: x.id, start: x.start, place: x.place, cls: "", opp: null }));
    S.rulesV = 64; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 65) {   // 3.08: Truhen ohne Auslöser seit 15.12.2026 einmal neu prüfen (zurückgenommene Körperwerte); läuft im ersten rankTick
    S.chRecheck = new Date(2026, 11, 15).getTime();
    S.rulesV = 65; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 66) {   // 3.09 (Pauls Wunsch): Softwareanalyse rückwirkend für die Arbeitstage ab November nachtragen, je Tag eine Summe,
    // im Schnitt genau 4,75 h, leicht schwankend (Viertelstunden 4,25–5,25 h), damit der 28-Tage-Schnitt ruhig bleibt. Nur Mo–Fr ohne Eintrag und ohne „Frei“,
    // bis zum Tag vor dem bisherigen Start; historisch (kein Gold, keine Truhen, keine Abzeichen). Der Start rückt auf den 2. November.
    const tid = "tStEntw1", t = S.tasks && S.tasks[tid];
    if (t) {
      const have = new Set(); for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid) have.add(dayStart(e.t));
      const d0 = new Date(2026, 10, 2).getTime(), end = Math.min(dayStart(S.devStart || Date.now()), new Date(2026, 11, 14).getTime());
      const PAT = [[0, .25, -.25, .5, -.5, 0], [.25, 0, -.5, .25, 0, 0], [-.25, .5, 0, -.25, .25, -.25]], days = [];
      for (let d = d0; d < end; d = dayAdd(d, 1)) { const wd = (new Date(d).getDay() + 6) % 7; if (wd < 5 && !have.has(d) && !(S.workOff && S.workOff[d])) days.push(d); }
      const hs = days.map((d, k) => 4.75 + PAT[Math.floor(k / 6) % 3][k % 6]);
      let diff = Math.round((4.75 * hs.length - hs.reduce((a, b) => a + b, 0)) * 4) / 4;   // auf genau Ø 4,75 ausgleichen
      for (let k = hs.length - 1; k >= 0 && Math.abs(diff) > 1e-9; k--) { const st = Math.sign(diff) * 0.25; if (hs[k] + st >= 4.25 && hs[k] + st <= 5.25) { hs[k] += st; diff -= st; } }
      const mks = new Set(); let sum = 0;
      days.forEach((d, k) => { const e = { id: uid(), t: d + 17 * 3600e3, k: "task", task: tid, name: t.name, unit: t.unit || "h", a: hs[k], x: [], q: [], his: true }; const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); mks.add(mk); sum += hs[k]; });
      for (const mk of mks) { LOGS[mk].sort((a, b) => a.t - b.t); saveLog(mk); }
      t.count = (t.count || 0) + sum;
      if (days.length && (!S.devStart || dayStart(S.devStart) > d0)) S.devStart = d0;
    }
    S.rulesV = 66; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 67) {   // 3.13: bisherige Mehrarbeit-Einträge nach der Gesamtbilanz neu gewichten (Freiheits-Verlust × 28/365), Gold bleibt
    let n = 0; for (const mk in LOGS) { let ch = false; for (const e of LOGS[mk]) if (e.k === "task" && e.task === WORK_TASK && e.xa && !e.ot) { otBalance(e); ch = true; n++; } if (ch) saveLog(mk); }
    S.rulesV = 67; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 68) {   // 3.17 (Pauls Wunsch): Kraft-Verfall auf ein Drittel; Kraft-Bestwerte aus dem Sommer auf August 2026 datieren
    for (const n of Object.values(S.nodes)) if (n.kind === "wert" && n.decay && n.decay.rate > 0 && underAttr(n.id, KRAFT_ATTR)) { n.decay.r0 = n.decay.r0 || n.decay.rate; n.decay.rate = Math.round(n.decay.r0 / 3 * 1000) / 1000; }
    const AUG = new Date(2026, 7, 15, 12, 0, 0).getTime(), D1 = new Date(2026, 11, 1).getTime(), moved = {};
    for (const id of Object.keys(LOCKS["181f50d7012026"] || {})) {
      const n = S.nodes[id]; if (!n || !n.hist || !n.hist.length || typeof prBestAll !== "function") continue;
      const b = prBestAll(n); if (!b || b.t < D1 || b.t >= D1 + DAY) continue;   // nur der Startwert vom 01.12.
      for (const p of n.hist) if (p[0] === b.t) p[0] = AUG;
      n.hist.sort((x, y) => x[0] - y[0]); moved[id] = b.t;
    }
    const mks = new Set();
    for (const mk of Object.keys(LOGS)) { const keep = []; for (const e of LOGS[mk]) { if (e.k === "wert" && moved[e.node] === e.t) { e.t = AUG; e.aug = 1; const nk = monthKey(AUG); (LOGS[nk] = LOGS[nk] || []).push(e); mks.add(nk); mks.add(mk); } else keep.push(e); } if (keep.length !== LOGS[mk].length) LOGS[mk] = keep; }
    for (const mk of mks) { LOGS[mk].sort((a, b) => a.t - b.t); saveLog(mk); }
    S.rulesV = 68; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 69) {   // 3.21: Hall of Fame (Endplätze aller Teilnehmer je Turnier)
    S.hof = S.hof || [];
    S.rulesV = 69; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 70) {   // 3.23: Spezialfähigkeiten – Start (gezählt wird nur ab jetzt); Startstand INT/PER beim ersten Auswerten
    if (!S.sk) S.sk = { start: Date.now(), base: {}, et: {}, rk: {}, slot: [1, 0, 0, 0, 0], act: [null, null, null, null, null], sw: 0, rkLog: [] };
    S.rulesV = 70; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 71) {   // 3.32: langsame Finanzwerte mit Etappen alle 2,5 Level – Startstand dieser Messwerte beim nächsten Auswerten neu (Start war am 18.12.)
    if (S.sk) for (const id of ["stBrutto", "stNetto1", "05ad260a", "80d926d7", "fpassiv1"]) { if (S.sk.base) delete S.sk.base[id]; if (S.sk.et) delete S.sk.et[id]; }
    S.rulesV = 71; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 72) {   // 3.53 (Pauls Rückmeldung): Kraft-Verfall wieder auf die ursprüngliche Rate (3.17 hatte ein Drittel); Schutz jetzt je Muskelgruppe
    for (const n of Object.values(S.nodes)) if (n.kind === "wert" && n.decay && n.decay.r0 > 0 && underAttr(n.id, KRAFT_ATTR)) { n.decay.r3 = n.decay.rate; n.decay.rate = n.decay.r0; }
    S.rulesV = 72; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 73) {   // 3.54: Deku ersetzt Zushi (rv41) – altes Bild/Name dieses Platzes und „überholt“-Merker entfernen
    dropRv41Edit(); if (S.rivals && S.rivals.passed) delete S.rivals.passed.rv41;
    S.rulesV = 73; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 74) { ensureHealthNodes(); S.rulesV = 74; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S)); }   // 3.82: Letzte Mahlzeit im Schlaf-Talent
  if ((S.rulesV || 0) < 75) {   // 3.104: Hawks und Endeavor ersetzen Grimmjow und Biscuit – eigene Bilder der alten Figuren gesichert und entfernt
    try { const E = rivalEditLoad(); if (E && (E.rv81 || E.rv86)) { store.set("grind.rivals.v1.vor3104", JSON.stringify({ rv81: E.rv81, rv86: E.rv86 })); delete E.rv81; delete E.rv86; rivalEditSave(); } } catch (e) {}
    S.rulesV = 75; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 76) {   // 3.111: Hawks, Endeavor, Mirio, Shoto im laufenden Turnier ab morgen mit neuem Level
    const T = S.tour; if (T && T.lv && typeof tourDayOf === "function") { const d = tourDayOf(T, Date.now()) + 1; T.lvNew = T.lvNew || {}; for (const id of ["rv81", "rv86", "rv09", "rv54"]) if (T.lv[id] != null && T.lvNew[id] == null) T.lvNew[id] = d; }
    S.rulesV = 76; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 77) {   // 3.116: Körperfett zählt jetzt mit Punkten – Beschreibung des Körperwerte-Talents anpassen
    if (S.nodes && S.nodes.ghKoerpe) S.nodes.ghKoerpe.desc = "Messwerte statt Verhalten: Blutdruck (40 %), Taille ÷ Größe (35 %) und Körperfett (25 %), je 0–100 Punkte nach dem Life's Essential 8 der American Heart Association (Taille nach NICE, Körperfett nach Gallagher 2000). 25 % der Gesundheit, zählt sofort, monatlich messen. Blutfette und Blutzucker nur als Verlauf. Ohne neue Messung verblassen gute Werte langsam auf 50.";
    S.rulesV = 77; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 78) {   // 3.117: Blutwerte nur noch Verlauf – Beschreibung anpassen
    if (S.nodes && S.nodes.ghKoerpe) S.nodes.ghKoerpe.desc = "Messwerte statt Verhalten: Blutdruck (40 %), Taille ÷ Größe (35 %) und Körperfett (25 %), je 0–100 Punkte nach dem Life's Essential 8 der American Heart Association (Taille nach NICE, Körperfett nach Gallagher 2000). 25 % der Gesundheit, zählt sofort, monatlich messen. Blutfette und Blutzucker nur als Verlauf. Ohne neue Messung verblassen gute Werte langsam auf 50.";
    S.rulesV = 78; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 79) {   // 3.131: Gon ersetzt Goreinu (eigenes Bild gesichert und entfernt), Gon-san geplant, Gon/Killua im laufenden Turnier ab morgen mit neuem Level
    try { const E = rivalEditLoad(); if (E && E.rv96) { store.set("grind.rivals.v1.vor3131", JSON.stringify({ rv96: E.rv96 })); delete E.rv96; rivalEditSave(); } } catch (e) {}
    S.rivals = S.rivals || {}; if (!S.rivals.gon && typeof gonPlan === "function" && S.createdAt) S.rivals.gon = gonPlan();
    const T = S.tour; if (T && T.lv && typeof tourDayOf === "function") { const d = tourDayOf(T, Date.now()) + 1; T.lvNew = T.lvNew || {}; for (const id of ["rv96", "rv83"]) if (T.lv[id] != null && T.lvNew[id] == null) T.lvNew[id] = d; }
    S.rulesV = 79; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 80) {   // 3.132: Eiweiß nach Körpergewicht (Paul: ca. 80 kg) – Ziel 1,6 g/kg
    S.settings = S.settings || {}; if (!S.settings.weight) S.settings.weight = 80;
    if (S.nodes && S.nodes.ghEiweis && typeof healthItem === "function") { S.nodes.ghEiweis.goal = healthItem("ghEiweis").goal; S.nodes.ghEiweis.ref = healthItem("ghEiweis").ref; }
    S.rulesV = 80; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 81) {   // 3.141: Kampferfahrung 1 und Nervenstärke günstiger – schon gekaufte Stufen auf den neuen Preis, Differenz zurück
    for (const mk in LOGS) { let ch = false; for (const e of LOGS[mk]) if (e.k === "perk" && (e.perk === "erfahrung" || e.perk === "nerven")) { const p = perkDef(e.perk), c = p && p.tiers[e.lv - 1] ? p.tiers[e.lv - 1][1] : null; if (c != null && -e.g > c) { if (e.g0 == null) e.g0 = e.g; e.g = -c; ch = true; } } if (ch) saveLog(mk); }
    S.rulesV = 81; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 82) {   // 3.143: Hanatarō ersetzt Jinah (eigenes Bild gesichert und entfernt), im laufenden Turnier ab morgen mit neuem Level
    try { const E = rivalEditLoad(); if (E && E.rv98) { store.set("grind.rivals.v1.vor3143", JSON.stringify({ rv98: E.rv98 })); delete E.rv98; rivalEditSave(); } } catch (e) {}
    const T = S.tour; if (T && T.lv && T.lv.rv98 != null && typeof tourDayOf === "function") { T.lvNew = T.lvNew || {}; if (T.lvNew.rv98 == null) T.lvNew.rv98 = tourDayOf(T, Date.now()) + 1; }
    S.rulesV = 82; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 83) {   // 3.162: Neuverteilung – schon erreichte Turnier-Ereignisse nachträglich gutschreiben (aus Turnier-Verlauf und Bestplatz)
    try { if (S.sk && typeof skReAward === "function") { const pl = (S.tourLog || []).map(x => x.place || (x.pl || [])[0]).filter(Boolean).concat(S.tourBest && S.tourBest < 999 ? [S.tourBest] : []);
      for (const p of pl) if (p !== 1) skReAward(p, true); if ((S.tourWins || 0) > 0) { skReAward(1, true); for (let i = 1; i < S.tourWins; i++) skReAward(1, true); } } } catch (e) {}
    S.rulesV = 83; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 84) {   // 3.165: Fähigkeits-Plätze günstiger – schon gekaufte Stufen auf den neuen Preis, Differenz zurück
    for (const mk in LOGS) { let ch = false; for (const e of LOGS[mk]) if (e.k === "skslot" && typeof SK_SLOTS !== "undefined") { const x = SK_SLOTS[e.slot] && SK_SLOTS[e.slot][e.st - 1]; if (x && -e.g > x[1]) { if (e.g0 == null) e.g0 = e.g; e.g = -x[1]; ch = true; } } if (ch) saveLog(mk); }
    S.rulesV = 84; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 85) {   // 3.169: fester Klassen-Zuschlag – die Rivalen wachsen ab jetzt in 14 Tagen um den Zuschlag deiner jetzigen Klasse
    try { if (!S.clsB && typeof tourClsNext === "function" && typeof clsRampAdd === "function") { const d = tourClsNext().T; if (d > 0) clsRampAdd(d, Date.now()); } } catch (e) {}
    S.rulesV = 85; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 86) {   // 3.183: Lategame-Belohnungen – je bisherigem Turniersieg ein Relikt zur Auswahl, Siegesserie aus dem Turnier-Verlauf
    try { if (typeof relGrant === "function") for (let i = 0; i < ((S.tourWins || 0)); i++) relGrant("alt" + i);
      const pl = (S.tourLog || []).map(x => x.place || (x.pl || [])[0]); let cur = 0, best = 0; for (const q of pl) { cur = q === 1 ? cur + 1 : 0; best = Math.max(best, cur); } S.tourStreak = cur; S.tourStreakBest = Math.max(best, S.tourStreakBest || 0); } catch (e) {}
    S.rulesV = 86; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 87) {   // 3.187: Broly, Makima, Escanor, Star and Stripe und Akainu ersetzen fünf schwache Rivalen
    try { rivalSwap187(); } catch (e) { console.error(e); }
    S.rulesV = 87; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 88) {   // 3.188: Cell statt Makima
    dropRv93Edit();
    S.rulesV = 88; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 89) {   // 3.190: Leistungs-XP – neue Kraft- und Ausdauerwerte der laufenden Rennwoche nachtragen
    try { const r = S.createdAt ? lpBackfill() : null; if (r && r.n) setTimeout(() => toast(`💪 Leistungs-XP nachgetragen: <b>+${fmt(r.sum)} XP</b> für ${r.n} ${r.n === 1 ? "neuen Wert" : "neue Werte"} dieser Woche. Sie zählen im Wochenrennen.`), 1500); } catch (e) { console.error(e); }
    S.rulesV = 89; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 90) {   // 3.201: Arbeits-XP – Softwareanalyse und Mehrarbeit der laufenden Rennwoche nachtragen
    try { const r = S.createdAt ? wpBackfill() : null; if (r && r.n) setTimeout(() => toast(`💼 Arbeits-XP nachgetragen: <b>+${fmt(r.sum)} XP</b> für ${r.n} ${r.n === 1 ? "Eintrag" : "Einträge"} dieser Woche.`), 600); } catch (e) {}
    S.rulesV = 90; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if ((S.rulesV || 0) < 91) {   // 3.214: 5 km und 1 km waren nur Annahmen – der erste echte Lauf zählt als Bestwert
    try { estRuns(); } catch (e) { console.error(e); }
    S.rulesV = 91; touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }





  if (S.pillarsV !== 1) {
    S.pillarsV = 1; touch();
    if (S.best) { const L = Math.floor(model().level); if (L > (S.best.__char ?? -1)) S.best.__char = L; }
    touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
  }
  if (typeof loanMigrate === "function") loanMigrate();   // 2.26: Hauskredite mit automatischer Tilgung
}
function migrateStatus() {
  S.fin = Object.assign({}, FIN_DEFAULTS, S.fin || {});
  const roots = Object.values(S.nodes).filter(n => !n.parent || !S.nodes[n.parent]);
  let st = S.nodes["fdd59cf2"] || roots.find(r => r.name.trim().toLowerCase() === "status");
  if (!st) { st = S.nodes["fdd59cf2"] = { id: "fdd59cf2", name: "Status", parent: null, weight: 10, kind: "container", xp: 0, order: roots.length }; }
  else if (st.id !== "fdd59cf2") { const old = st.id; delete S.nodes[old]; st.id = "fdd59cf2"; S.nodes["fdd59cf2"] = st; for (const n of Object.values(S.nodes)) if (n.parent === old) n.parent = "fdd59cf2"; }
  const NEW = ["stEink01", "stVerm01", "stLebe01"];
  const oldKids = Object.values(S.nodes).filter(n => n.parent === "fdd59cf2" && !NEW.includes(n.id));
  if (oldKids.length) {
    const ar = S.nodes["stAlt001"] = S.nodes["stAlt001"] || { id: "stAlt001", name: "Status (alt)", parent: null, weight: 0, kind: "container", xp: 0, order: 99, desc: "Talente von Status vor 1.26. Zählen nicht zum Level. Du kannst sie löschen, wenn du sie nicht mehr brauchst." };
    if (st.color && !ar.color) ar.color = st.color;
    for (const n of oldKids) n.parent = ar.id;
  }
  st.kind = "container"; st.desc = "Materialistisch: was ihr verdient, besitzt und nutzt, in Euro. Level 30 = Median Ostdeutschland, Level 100 = Top 10 % Ost.";
  const mk = (id, parent, name, order, extra) => { S.nodes[id] = Object.assign(S.nodes[id] || {}, { id, name, parent, weight: 0, order, xp: 0 }, extra); };
  mk("stEink01", "fdd59cf2", "Einkommen", 0, { kind: "container", desc: "Jahresbrutto inklusive Mehrarbeit. Mehrarbeit hebt Status und kostet Freizeit." });
  mk("stVerm01", "fdd59cf2", "Vermögen", 1, { kind: "container", desc: "Nettovermögen des Haushalts, nur was euch gehört." });
  mk("stLebe01", "fdd59cf2", "Lebensstandard", 2, { kind: "container", desc: "Was ihr nutzt und zeigt, mit Marktwert – egal ob gekauft, finanziert, geleast oder Dienstwagen. Die Kosten zählen bei Freiheit." });
  const f = S.fin, val = id => INPUTS[id] ? Math.round(INPUTS[id].calc(f) * 10) / 10 : (id === "stHaus01" ? +f.hauswert || 0 : +f.auto || 0), w = (id, parent, name, order, ref, goal, desc, scale) => mk(id, parent, name, order, Object.assign({ kind: "wert", ref, goal, unit: "€", desc, cur: val(id), hist: [[Date.now(), val(id)]] }, scale ? { scale } : {}));
  w("stBrutto", "stEink01", "Jahresbrutto", 0, 46000, 86000, "Jahresbrutto + Mehrarbeit der letzten 12 Monate (Aufgabe „Mehrarbeit“) × Stundensatz. 46.000 € = Median Ost (Destatis 2025), 86.000 € ≈ Top 10 % Ost.");
  w("stNetto1", "stVerm01", "Nettovermögen", 0, 36000, 400000, "Rücklagen + Sachwerte + Hauswert − Restschuld. Log-Skala: jede Verdopplung zählt gleich viel. 36.000 € = Median Ost (Bundesbank 2023), 400.000 € ≈ Top 10 % Ost.", "log");
  w("stHaus01", "stLebe01", "Haus", 0, 300000, 600000, "Wert des Hauses, in dem ihr wohnt (Kaufpreis + Ausbau bzw. Marktwert). Grenzen sind Schätzungen.");
  w("stAuto01", "stLebe01", "Auto", 1, 10000, 45000, "Marktwert des Autos, das ihr fahrt. Grenzen sind Schätzungen.");
  S.rulesV = 5; touch();
  /* Umbau ist kein Rekord: Rekorde auf den neuen Stand heben (keine Truhen dafür) */
  if (S.best) { const m = model(); for (const id in m.info) { const L = Math.floor(m.info[id].level); if (L > (S.best[id] ?? -1)) S.best[id] = L; } const C = Math.floor(m.level); if (C > (S.best.__char ?? -1)) S.best.__char = C; }
  if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
}
function saveState() { touch(); saveOk = store.set(KEY_STATE, JSON.stringify(S)) && saveOk; flagSave(); }
function saveLog(mk) { const arr = LOGS[mk] || [], s = arr.length ? JSON.stringify(arr) : ""; if (!LOGDB.take(mk, s)) { if (s) saveOk = store.set(KEY_LOG + mk, s) && saveOk; else store.del(KEY_LOG + mk); } touch(); flagSave(); }
function saveAvatar() { if (AVATAR) saveOk = store.set(KEY_AVATAR, AVATAR) && saveOk; else store.del(KEY_AVATAR); flagSave(); }
function flagSave() { const d = $("#savedot"), l = $("#savelbl"); if (!d) return; d.className = "dot" + (saveOk ? "" : " err"); l.textContent = saveOk ? "Auf dem Gerät" : "Speicher voll"; if (!saveOk) toast("Speichern fehlgeschlagen. Exportiere ein Backup unter Einstellungen."); saveOk = true; }

/* ========== Aktionen ========== */
function levelsSnapshot() { const m = model(); const o = { __char: m.level }; for (const id in m.info) o[id] = m.info[id].level; return o; }
function detectLevelUps(before) {
  const m = model(), ups = [];
  if (Math.floor(m.level) > Math.floor(before.__char)) ups.push({ id: "__char", name: S.character.name, level: Math.floor(m.level), char: true });
  for (const id in m.info) if (before[id] != null && Math.floor(m.info[id].level) > Math.floor(before[id])) ups.push({ id, name: S.nodes[id].name, level: Math.floor(m.info[id].level), depth: m.info[id].depth });
  return lvNew(ups).sort((a, b) => (b.char ? 1 : 0) - (a.char ? 1 : 0) || (a.depth ?? 9) - (b.depth ?? 9));
}
/* Level-ups nur bei neuen Höchstständen (2.25, Pauls Wunsch „konstanter“): pendelt ein Level um eine Stufe, wird sie nicht
   jedes Mal neu gefeiert. S.lvMax = { id: höchste gefeierte Stufe }. */
function lvNew(ups) {
  const M = S.lvMax = S.lvMax || {};
  const out = ups.filter(u => { const prev = M[u.id] ?? u.level - 1; if (u.level > prev) { M[u.id] = u.level; return true; } return false; });
  if (ups.length) saveState();
  return out;
}
/* Zieht ein geglättetes Level ohne Eintrag über eine neue Stufe (Haus im 7-Tage-Schnitt, Gesundheits-Zyklen), kommt die Meldung beim Öffnen */
function lvTick() {
  if (!S) return [];
  const M = S.lvMax = S.lvMax || {}, m = model(), ups = [];
  const list = [["__char", m.level, S.character.name, true]].concat(m.roots.map(r => [r.id, m.info[r.id].level, r.name, false]));
  let ch = false;
  for (const [id, L, name, isChar] of list) {
    const f = Math.floor(L || 0);
    if (M[id] == null) { M[id] = f; ch = true; continue; }   // Start: ab dem aktuellen Stand (S.best stammt teils von vor dem Neustart)
    if (f > M[id]) { M[id] = f; ch = true; ups.push(isChar ? { id, name, level: f, char: true } : { id, name, level: f, depth: 0 }); }
  }
  if (ch) saveState();
  return ups;
}

function logTask(taskId, amount, time, his) {
  const t = S.tasks[taskId]; if (!t || !(amount > 0)) return null;
  if (t.limit && t.count >= t.limit) { toast("Limit erreicht: " + t.name); return null; }
  time = time || Date.now();
  touch();   // 2.21: frisches Modell – sonst stecken zeitabhängige Änderungen seit dem letzten Rechnen (z. B. über Nacht) in den XP dieses Eintrags
  const before = levelsSnapshot(), m = model(), x = [], q = [], tb = his ? targetLevels() : firstOfDayTarget(time, taskId);   // 2.40: erster Eintrag des Tages
  const luck = his ? null : rollLuck();   // Zufalls-XP: Faktor mit Erwartungswert 1, gilt für feste und Trainings-XP
  const mult = luck ? luck.m : 1;
  for (const l of t.links) {
    const n = S.nodes[l.node];
    if (!n || (m.kids[n.id] || []).length || (n.kind || "xp") !== "xp") continue;
    const gain = Math.round(amount * linkXpPerUnit(l) * mult * 100) / 100;
    if (!gain) continue;
    n.xp = (n.xp || 0) + gain; x.push([n.id, gain]);
  }
  for (const n of Object.values(S.nodes)) {
    if (n.kind !== "quest" || !n.reqs) continue;
    if (n.start && time < new Date(n.start + "T00:00").getTime()) continue;
    if (n.end && time > new Date(n.end + "T23:59:59").getTime()) continue;
    n.reqs.forEach((r, idx) => { if (r.task === taskId) { r.done = (r.done || 0) + amount; q.push([n.id, idx, amount]); } });
  }
  t.count = (t.count || 0) + amount;
  const e = { id: uid(), t: time, k: "task", task: taskId, name: t.name, unit: t.unit, a: amount, x, q };
  if (typeof lightTag === "function") lightTag(e);
  if (typeof fastTag === "function") fastTag(e);   // Saftfasten 🥕 (2.74)
  if (typeof setTag === "function") setTag(e);   // Harte Sätze: Muskelgruppe (3.43)
  if (typeof zoneTag === "function") zoneTag(e);   // Zone 2: 🏃/🔥 für diesen Eintrag (2.72)   // Tageslicht: ☁️/🪟 des Tages am Eintrag merken (2.67)
  if (his) e.his = true;
  if (luck && luck.m !== 1) { e.m = luck.m; if (luck.r) e.r = luck.r; }
  const mk = monthKey(time);
  (LOGS[mk] = LOGS[mk] || []).push(e);
  if (typeof setChestCause === "function") setChestCause(e);   // Truhen, die gleich danach vergeben werden, hängen an diesem Eintrag (2.59)
  const tn = (t.links || []).filter(l => l.sf > 0).map(l => l.node);
  if (tn.length) resyncTrain(tn, [time]);   // Trainingsreiz: XP dieses Satzes und der Woche neu
  { const lx = levelXp(tb, mult); e.xl = lx.xl; if (lx.xa.length) e.xa = lx.xa; }   // XP aus Level-Einfluss (1.49), auch negativ (Mehrarbeit: Gehalt gegen Freizeit)
  if (taskId === WORK_TASK && e.xa && typeof otBalance === "function") otBalance(e);   // 3.13: Mehrarbeit nach Gesamtbilanz über die Wirkdauer
  if (!his && typeof wpReward === "function") wpReward(e);   // 3.201: Arbeits-XP für Softwareanalyse und Mehrarbeit
  const bonus = isDaily(t) ? syncBonuses(time) : [];
  const loot = his ? null : rewardTask(e, before);   // Gold, Truhen, Rekord-Level
  if (typeof baOnLog === "function") { const bc = baOnLog(e); if (bc && bc.length && loot) loot.chests.push(...bc); }   // ★ Bonus-Attribut: neue Level → Truhen (3.15)
  saveState(); saveLog(mk);
  const ups = detectLevelUps(before);
  const badges = checkBadges();
  return { entry: e, xp: xpOf(e), ups, bonus, loot, badges };
}

function setValue(nodeId, value, time, pre, extra) {
  const n = S.nodes[nodeId]; if (!n || !isFinite(value)) return null;
  time = time || Date.now();
  /* 2.26: Bei berechneten Messwerten (Finanzen, Kredite) misst der Aufrufer die Level VOR der Änderung der Angaben (pre),
     sonst wären vorher und nachher gleich und der Eintrag bekäme 0 XP (Fehler seit 2.21). */
  if (!pre) touch();   // 2.21: frisches Modell (siehe logTask)
  const before = pre ? pre.before : levelsSnapshot(), tb = pre ? pre.tb : firstOfDayTarget(time);   // 2.40: erster Eintrag des Tages
  const from = n.cur, est = n.est; if (est) delete n.est;   // 3.214: erster echter Wert ersetzt die Annahme
  n.cur = value; n.hist = (n.hist || []).concat([[time, value]]).slice(-80);
  const e = Object.assign({ id: uid(), t: time, k: "wert", node: nodeId, name: n.name, unit: n.unit || "", from, to: value }, extra || {});
  const mk = monthKey(time); (LOGS[mk] = LOGS[mk] || []).push(e);
  if (typeof setChestCause === "function") setChestCause(e);   // 2.59
  { const lx = levelXp(tb); e.xl = lx.xl; if (lx.xa.length) e.xa = lx.xa; }   // XP aus Level-Einfluss (1.49)
  if (est) estDone(n, e, est);
  saveState(); saveLog(mk);
  return { entry: e, ups: detectLevelUps(before) };
}

/* Eintrag nachträglich ändern: Zeitpunkt und „historisch“ (zählt nicht für Woche, Dailies, Serie) */
function updateEntry(id, newT, his) {
  newT = Math.min(newT, Date.now());
  for (const mk in LOGS) {
    const i = LOGS[mk].findIndex(e => e.id === id); if (i < 0) continue;
    const e = LOGS[mk][i], oldT = e.t, nk = monthKey(newT);
    if (e.k === "bonus") return false;
    if (e.k === "wert") {
      const n = S.nodes[e.node];
      if (n && n.hist) { const h = n.hist.find(p => p[0] === oldT && p[1] === e.to); if (h) { h[0] = newT; n.hist.sort((a, b) => a[0] - b[0]); } }
    } else if (his) e.his = true; else delete e.his;
    e.t = newT;
    if (nk !== mk) { LOGS[mk].splice(i, 1); (LOGS[nk] = LOGS[nk] || []).push(e); }
    if (e.k === "task") { const tn = [...(e.tx || []).map(p => p[0]), ...(S.tasks[e.task]?.links || []).filter(l => l.sf > 0).map(l => l.node)]; if (tn.length) resyncTrain(tn, [oldT, newT]); syncBonuses(oldT); syncBonuses(newT); }
    saveState(); saveLog(mk); saveLog(nk);
    return true;
  }
  return false;
}

/* Menge eines Eintrags ändern (ab 2.22): Skill-XP und Quest-Fortschritt anteilig, Zähler, Trainingsreiz und Tagesziele neu;
   Level-XP = alte XP + Level-Einfluss der Änderung (mit demselben Glücksfaktor). Gold und Truhen bleiben unverändert. */
function setEntryAmount(id, a) {
  for (const mk in LOGS) {
    const e = LOGS[mk].find(x => x.id === id); if (!e) continue;
    if (e.k !== "task" || !(a > 0) || a === e.a) return false;
    touch(); const tb = targetLevels(), f = a / (e.a || 1), da = a - (e.a || 0);
    e.x = (e.x || []).map(([nid, gain]) => { const g2 = Math.round(gain * f * 100) / 100, n = S.nodes[nid]; if (n) n.xp = Math.max(0, (n.xp || 0) + g2 - gain); return [nid, g2]; });
    e.q = (e.q || []).map(([nid, idx, amt]) => { const r = S.nodes[nid]?.reqs?.[idx], a2 = amt * f; if (r) r.done = Math.max(0, (r.done || 0) + a2 - amt); return [nid, idx, a2]; });
    const t = S.tasks[e.task]; if (t) t.count = Math.max(0, (t.count || 0) + da);
    e.a = a;
    const tn = [...(e.tx || []).map(p => p[0]), ...(t?.links || []).filter(l => l.sf > 0).map(l => l.node)]; if (tn.length) resyncTrain(tn, [e.t]);
    const lx = levelXp(tb, e.m || 1), xa = Object.fromEntries(e.xa || []);
    for (const [aid, v] of lx.xa) xa[aid] = (xa[aid] || 0) + v;
    e.xa = Object.entries(xa).filter(v => v[1]); if (!e.xa.length) delete e.xa; e.xl = (e.xl || 0) + lx.xl;
    if (e.wp != null && typeof wpReward === "function") wpReward(e);   // 3.201: Arbeits-XP zur neuen Menge
    syncBonuses(e.t); saveState(); saveLog(mk);
    return true;
  }
  return false;
}

let UNDO_INFO = null, UNDO_BONUS_CH = 0;   // was beim letzten Rückgängig abgezogen wurde (2.59)
function undoEntry(id) {
  UNDO_BONUS_CH = 0; UNDO_INFO = null;
  for (const mk in LOGS) {
    const i = LOGS[mk].findIndex(e => e.id === id);
    if (i < 0) continue;
    const e = LOGS[mk][i];
    if (e.back) return false;   // Testphase-Talent (2.62): nicht rückgängig, keine Erstattung
    if (e.k === "bet" && typeof betUndoOk === "function" && !betUndoOk(e)) return false;   // Einsatz endgültig (2.98)
    if (e.k === "pktrain" && typeof pkTrainUndoOk === "function" && !pkTrainUndoOk(e)) return false;   // Pokémon-Training (3.239)
    if (e.k === "ba" && typeof baUndoOk === "function" && !baUndoOk(e)) return false;   // ★ nur die letzte Stufe, Freischalten endgültig (3.15)
    if (e.k === "task") {
      for (const [nid, gain] of e.x || []) { const n = S.nodes[nid]; if (n) n.xp = Math.max(0, (n.xp || 0) - gain); }
      for (const [nid, idx, amt] of e.q || []) { const r = S.nodes[nid]?.reqs?.[idx]; if (r) r.done = Math.max(0, (r.done || 0) - amt); }
      const t = S.tasks[e.task]; if (t) t.count = Math.max(0, (t.count || 0) - e.a);
    } else if (e.k === "wert") {
      const n = S.nodes[e.node];
      if (n && e.first) estUndo(n, e);
      else if (n) { n.cur = e.from; if (n.hist && n.hist.length && n.hist[n.hist.length - 1][0] === e.t) n.hist.pop(); }
    } else if (e.k === "bonus") revertXp(e);
    if (e.k === "task") ordUndo(e);   // Ordnung (1.76)
    undoPerk(e);   // Talent zurück (1.83)
    if (typeof undoGear === "function") undoGear(e);   // Waffenkammer (2.48)
    if (typeof undoBet === "function") undoBet(e);   // Einsatz (2.92)
    if (typeof baUndo === "function") baUndo(e);   // ★ Bonus-Attribut (3.15)
    if (typeof undoPkTrain === "function") undoPkTrain(e);   // Pokémon-Training (3.239)
    if (typeof undoSkSlot === "function") undoSkSlot(e);   // Fähigkeits-Platz (3.23)
    if (e.rec) undoRecords(e);   // Rekord-Level wieder freigeben, damit ein korrigierter Eintrag die Truhe erneut bringt
    const g0 = typeof goldBalance === "function" ? goldBalance() : 0, chOwn = (e.ch || []).length;
    for (const c of e.ch || []) if (typeof chestRevertArt === "function") chestRevertArt(c);   // Artefakt aus geöffneter Truhe zurück (2.59)
    LOGS[mk].splice(i, 1);
    if (e.k === "task") { const tn = [...(e.tx || []).map(p => p[0]), ...(S.tasks[e.task]?.links || []).filter(l => l.sf > 0).map(l => l.node)]; if (tn.length) resyncTrain(tn, [e.t]); }
    if (e.k === "task") syncBonuses(e.t);   // Bonus zurücknehmen, wenn das Tagesziel nicht mehr erreicht ist
    let chSys = 0;
    if (typeof revokeChestsOf === "function") { chSys += revokeChestsOf(e.id).length; if (e.k === "task") chSys += dqRecheck(dayStart(e.t)).length; if (CHEST_CAUSE && CHEST_CAUSE.id === e.id) CHEST_CAUSE = null; }   // 2.59
    if (typeof chestRecheck === "function") chSys += chestRecheck(Date.now() - 6 * 3600e3).length;   // 3.08: Truhen ohne Auslöser der letzten 6 h neu prüfen
    if (e.k === "mark" && e.m === "weight" && typeof weightSync === "function") { touch(); if (!weightSync() && e.w0 && e.t > Date.now() - 14 * DAY) setBodyW(e.w0); }   // 3.171: Eiweiß-Ziel zurück
    touch(); saveState(); saveLog(mk);
    UNDO_INFO = { g: (typeof goldBalance === "function" ? goldBalance() : 0) - g0, chests: chOwn + chSys + (UNDO_BONUS_CH || 0), bal: typeof goldBalance === "function" ? goldBalance() : 0 }; UNDO_BONUS_CH = 0;
    return true;
  }
  return false;
}

/* Erhaltung (2.25, Pauls Wunsch „glätten statt drei Schritte vor, einen zurück“): Kraft-Messwerte verfallen nicht, solange du trainierst.
   Effektive harte Sätze der letzten 7 Tage (Verbundübungen ×1, andere ×0,5): ab 6 kein Verfall, darunter anteilig, ohne Training voll.
   Hintergrund: Kraft lässt sich mit wenig Training lange halten (etwa eine Einheit mit wenigen schweren Sätzen pro Woche). */
const KEEP_SETS = 6, KEEP_DAYS = 7, KRAFT_ATTR = "8ade31d0";
const underAttr = (id, aid) => { let n = S.nodes[id], g = 0; while (n && g++ < 50) { if (n.id === aid) return true; n = S.nodes[n.parent]; } return false; };
function keepSetList() {
  const out = [];
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.k !== "task" || !(+e.a > 0)) continue; const t = S.tasks[e.task]; if (!t || !(SET_UNIT_RX.test(t.unit || "") || /^harte s(ä|ae)tze/i.test(t.name || ""))) continue; out.push([e.t, +e.a * (typeof setFactor === "function" ? setFactor(t) : 1) * (typeof setMgFactor === "function" ? setMgFactor(e) : 1)]); }
  if (typeof kraftSetList === "function") for (const [t, v] of kraftSetList()) out.push([t, v]);   // 3.87: Kraft-Messungen
  return out;
}
const keepSetsAt = (list, t) => list.reduce((s, [tt, v]) => tt > t - KEEP_DAYS * DAY && tt <= t ? s + v : s, 0);
const keepShare = (list, t) => 1 - Math.min(1, keepSetsAt(list, t) / KEEP_SETS);   // Anteil Verfall an diesem Tag (0 = geschützt)
/* 3.53 (Pauls Rückmeldung: trotz Verfall-Stopp schwächer als angezeigt): Erhaltung je Kraft-Messwert nach Muskelgruppe.
   Kraft bleibt nur dort, wo trainiert wird (Spiering 2021: 1 Einheit/Woche mit 1 schwerem Satz je Übung hält Kraft; sonst nach 3–5 Wochen Verlust,
   McMaster 2013: Ø −14,5 % nach ≈ 7 Wochen ohne Training). Je Messwert ab 2 passenden effektiven Sätzen in 7 Tagen kein Verfall, darunter anteilig.
   Gewichte je Gruppe; Sätze ohne Gruppe zählen ×0,2 für jeden Messwert (10 Sätze gleichmäßig = alle geschützt). 💪 hat schon ×0,5 im Satzwert. */
const KEEP_NODE_SETS = 2, KEEP_UNTAGGED = 0.2;
const KEEP_MAP = { "113": { beine: 1, heben: 0.5 }, "111": { heben: 1, beine: 0.5 }, "115": { ziehen: 1, iso: 0.5 }, "5ec37f29": { druecken: 1, iso: 0.5 }, "114": { druecken: 1, iso: 0.5, seit: 0.5 }, "112": { tragen: 1, heben: 0.5, ziehen: 0.5 } };
const KEEP_SHORT = { "111": "Kreuzheben", "113": "Kniebeugen", "115": "Klimmzüge", "5ec37f29": "Dips", "112": "Farmers Walk", "114": "Überkopf" };
const KEEP_NAME_RX = [["heben", /kreuzheb|deadlift|hip ?thrust|good ?morning/i], ["beine", /kniebeug|squat|beinpresse|ausfallschritt|lunge/i], ["ziehen", /klimmz|rudern|latzug|pull/i], ["druecken", /\bdips?\b|bankdr|überkopf|ueberkopf|liegestütz|push|drück|drueck/i], ["tragen", /farmer|kettlebell|tragen/i], ["seit", /seitheb|lateral ?raise/i], ["iso", /bizeps|trizeps|bauch|curl/i]];
function keepGroupOf(e, t) { if (e.mg) return e.mg; const nm = `${t.name || ""} ${e.name || ""}`; for (const [g, rx] of KEEP_NAME_RX) if (rx.test(nm)) return g; return null; }
function keepGroupList() {
  const out = [];
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.k !== "task" || !(+e.a > 0)) continue; const t = S.tasks[e.task]; if (!t || !(SET_UNIT_RX.test(t.unit || "") || /^harte s(ä|ae)tze/i.test(t.name || ""))) continue; out.push([e.t, +e.a * (typeof setFactor === "function" ? setFactor(t) : 1) * (typeof setMgFactor === "function" ? setMgFactor(e) : 1), keepGroupOf(e, t)]); }
  if (typeof kraftSetList === "function") for (const x of kraftSetList()) out.push(x);   // 3.87: Kraft-Messungen mit ihrer Gruppe
  return out;
}
const keepNodeSetsAt = (list, nid, t) => { const w = KEEP_MAP[nid]; if (!w) return keepSetsAt(list, t) * KEEP_NODE_SETS / KEEP_SETS; return list.reduce((s, [tt, v, g]) => tt > t - KEEP_DAYS * DAY && tt <= t ? s + v * (g ? (w[g] || 0) : KEEP_UNTAGGED) : s, 0); };
const keepNodeShare = (list, nid, t) => 1 - Math.min(1, keepNodeSetsAt(list, nid, t) / KEEP_NODE_SETS);
/* Verfall: einmal pro Tag beim Öffnen, anteilig nach vergangenen Tagen */
function applyDecay() {
  const now = Date.now();
  if (!S.decayAt) { S.decayAt = now; saveState(); return 0; }
  const days = Math.floor((now - S.decayAt) / DAY);
  if (days < 1) return 0;
  let lost = 0;
  if (S.settings.decay !== false) {
    const m = model(), gl = keepGroupList(), kdMem = {};
    const kraftDays = nid => { if (kdMem[nid] == null) { let s = 0; for (let k = 1; k <= days; k++) s += keepNodeShare(gl, nid, S.decayAt + k * DAY); kdMem[nid] = s; } return kdMem[nid]; };   // 3.53: je Messwert
    for (const n of Object.values(S.nodes)) {
      if (n.kind === "wert" && n.decay && n.decay.rate > 0 && n.cur != null && n.cur !== "" && n.ref != null && n.goal != null && n.goal !== n.ref) {
        const c0 = Number(n.cur), span = n.goal - n.ref, prog = (c0 - n.ref) / span;   // 0 = Referenz, 1 = Ziel
        if (!(prog > 0)) continue;
        const dd = underAttr(n.id, KRAFT_ATTR) ? kraftDays(n.id) : days; if (!(dd > 0)) continue;
        const prog1 = n.decay.mode === "rel" ? prog * Math.pow(1 - n.decay.rate, dd / MONTH_DAYS) : Math.max(0, prog - n.decay.rate * dd / MONTH_DAYS);
        const l0 = levelForValue(n); n.cur = Math.round((n.ref + prog1 * span) * 1e6) / 1e6;
        lost += Math.max(0, xpForLevel(l0) - xpForLevel(levelForValue(n)));
        continue;
      }
      if ((n.kind || "xp") !== "xp" || !n.decay || !(n.decay.rate > 0) || (m.kids[n.id] || []).length) continue;
      const before = n.xp || 0;
      if (n.decay.mode === "rel") n.xp = before * Math.pow(1 - n.decay.rate, days / MONTH_DAYS);
      else n.xp = Math.max(0, before - n.decay.rate * MAX_XP * days / MONTH_DAYS);
      lost += before - n.xp;
    }
  }
  S.decayAt += days * DAY;
  saveState();
  return lost;
}

/* Knoten & Aufgaben */
function descendants(id) { const m = model(), out = []; (function rec(x) { for (const c of m.kids[x] || []) { out.push(c.id); rec(c.id); } })(id); return out; }
function addNode(parent, data) {
  const m = model(); const sib = m.kids[parent || null] || [];
  const n = Object.assign({ id: uid(), parent: parent || null, name: "Neu", weight: 10, order: sib.length ? Math.max(...sib.map(s => s.order || 0)) + 1 : 0, kind: "xp", xp: 0 }, data);
  if (!parent && !n.color) n.color = (Object.values(S.nodes).filter(x => !x.parent).length % 8) + 1;
  S.nodes[n.id] = n; saveState(); return n;
}
function deleteNode(id) {
  const ids = [id, ...descendants(id)];
  for (const x of ids) delete S.nodes[x];
  for (const t of Object.values(S.tasks)) t.links = t.links.filter(l => !ids.includes(l.node));
  saveState();
}
function deleteTask(id) {
  const rows = typeof healthRowsOfTask === "function" ? healthRowsOfTask(id) : [];   // 2.63: Gesundheits-Zeilen, die nur an dieser Aufgabe hängen, gehen mit
  delete S.tasks[id];
  for (const n of Object.values(S.nodes)) if (n.reqs) n.reqs = n.reqs.filter(r => r.task !== id);
  for (const n of Object.values(S.nodes)) if (n.src && n.src.includes(id)) { n.src = n.src.filter(x => x !== id); if (n.srcParts) n.srcParts = n.srcParts.map(p => p.filter(x => x !== id)); }
  for (const i of rows) healthOffRow(i.id);
  touch();
  saveState();
}

/* Backup */
function backupData() { return { format: "grind-backup-1", exportedAt: new Date().toISOString(), state: S, avatar: AVATAR, logs: LOGS, rivals: rivalEditLoad() }; }   // rivals: eigene Namen/Bilder der Rivalen (1.92)
function dropRv41Edit() { try { const E = rivalEditLoad(); if (E && E.rv41) { delete E.rv41; rivalEditSave(); } } catch (e) {} }
function restoreBackup(obj) {
  let st, logs = {}, av = null;
  if (obj && obj.format === "grind-backup-1") { st = obj.state; logs = obj.logs || {}; av = obj.avatar || null; }
  else if (obj && obj.format === "grind-1") st = obj;          // reine Startdaten
  else throw new Error("Das ist keine Grind-Datei.");
  if (!st || typeof st.nodes !== "object" || typeof st.tasks !== "object") throw new Error("Die Datei enthält keinen Charakter.");
  for (const k of store.keys()) if (k.startsWith(KEY_LOG)) store.del(k);
  LOGDB.drop();   // 3.233
  const rv0 = st.rulesV || 0; S = st; LOGS = logs; migrate(); AVATAR = av;   // 2.60: Einträge vor der Migration, damit Migrationen mit Einträgen (z. B. rulesV 49) die richtigen sehen
  if (!S.decayAt || obj.format === "grind-1") S.decayAt = Date.now();
  saveState(); for (const mk in LOGS) if (LOGDB.ready && !PREVIEW && LOGDB.old(mk) && LOGS[mk].length) { store.del(KEY_LOG + mk); LOGDB.put(mk, JSON.stringify(LOGS[mk]), 1); } else saveLog(mk); saveAvatar();   // 3.233: ältere Monate gleich nach IndexedDB, ein großes Backup passt nicht in den localStorage
  if (obj && obj.rivals && typeof obj.rivals === "object") { rivalEditSave(obj.rivals); if (rv0 < 87) rivalSwapEdits(); else if (rv0 < 88) dropRv93Edit(); if (rv0 < 73) dropRv41Edit(); if (rv0 < 79) { const E = rivalEditLoad(); if (E && E.rv96) { delete E.rv96; rivalEditSave(); } } if (rv0 < 82) { const E = rivalEditLoad(); if (E && E.rv98) { delete E.rv98; rivalEditSave(); } } if (rv0 < 75) { const E = rivalEditLoad(); if (E && (E.rv81 || E.rv86)) { delete E.rv81; delete E.rv86; rivalEditSave(); } } }   // 3.104   // 1.92; 3.54 Zushi-Bild nicht auf Deku
}

