"use strict";
/* ========== Grundlagen ========== */
const APP_VERSION = "3.249";
const MAX_XP = 1000000;               // XP für Level 100
const DAY = 86400000, MONTH_DAYS = 30.4375;
const KEY_STATE = "grind.state.v1", KEY_AVATAR = "grind.avatar.v1", KEY_LOG = "grind.log.", KEY_UI = "grind.ui.v1";

const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(16).slice(2, 10);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const nf0 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });
const fmt = v => nf0.format(Math.round(v || 0));
const fmt1 = v => nf1.format(v || 0);
const fmtAmt = v => nf2.format(v || 0);
const pct = v => nf1.format((v || 0) * 100) + " %";
/* Deutsche Zahlen: „1.234,5“ → 1234.5; „4.500“ (Tausenderpunkt, wie die App sie anzeigt) → 4500; „1.5“ → 1.5 */
const parseNum = s => { if (s == null) return NaN; s = String(s).trim().replace(/\s/g, ""); if (/,/.test(s)) s = s.replace(/\./g, "").replace(",", "."); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); return s === "" ? NaN : Number(s); };

/* Level-Kurve aus deiner Tabelle (LvlSystem 2.1): XP(L) = 81·L² + 1900·L → Level 100 bei 1.000.000 XP */
const xpForLevel = L => { L = Math.max(0, L); return 81 * L * L + 1900 * L; };
const levelForXp = x => (-1900 + Math.sqrt(1900 * 1900 + 324 * Math.max(0, x))) / 162;
/* Messwert: Referenzwert = Level 30, Ziel = Level 100 (funktioniert auch invers, z. B. Laufzeit) */
/* Log-Skala (n.scale = "log", ab 1.26, z. B. Vermögen): jede Verdopplung zählt gleich viel. Level = 30 + 70 × ln(Wert ÷ Referenz) ÷ ln(Ziel ÷ Referenz) */
/* Wachsende Grenzen (ab 1.31): Referenz und Ziel dieser Messwerte steigen um 3 % pro Jahr (≈ Lohnwachstum; Verdienste 2025 +3,7 %,
   Inflation 2,2 %), angepasst jeweils am Monatsersten. Basis: Dezember 2026 = Faktor 1. Gespeichert bleiben die Basiswerte (n.ref/n.goal). */
const GROWTH = { rate: 0.03, baseYear: 2026, baseMonth: 11, ids: ["stBrutto", "stNetto1", "stLebSum"] };
const growthFactor = (t = Date.now()) => { const d = new Date(t), mo = (d.getFullYear() - GROWTH.baseYear) * 12 + d.getMonth() - GROWTH.baseMonth; return Math.pow(1 + GROWTH.rate, Math.max(0, mo) / 12); };
const grows = n => !!n && GROWTH.ids.includes(n.id);
const refOf = n => grows(n) ? Math.round(n.ref * growthFactor()) : n.ref;
const goalOf = n => grows(n) ? Math.round(n.goal * growthFactor()) : n.goal;
/* 3.158 (Pauls Wunsch): Ziele, Talente und Attribute gehen über 100 hinaus – mit leicht abnehmendem Grenznutzen wie bei den Rivalen.
   Bis 100 unverändert; darüber Level = 100 + K × ln(1 + Rohwert-Überschuss ÷ K), K = 40 (die Steigung bei 100 bleibt 1, ein Rohwert
   von 140 zählt 128,9, 170 zählt 140,5), höchstens LV_MAX. Gesundheit (Form-Kurven), Körperwerte und Quests bleiben bei 100. */
const LV_K = 40, LV_MAX = 150;
const lvSoft = x => x <= 100 ? x : Math.min(LV_MAX, 100 + LV_K * Math.log(1 + (x - 100) / LV_K));
const lvHard = L => L <= 100 ? L : 100 + LV_K * (Math.exp((Math.min(L, LV_MAX) - 100) / LV_K) - 1);   // Umkehrung: Rohwert zum Level
const levelForValue = n => { const ref = refOf(n), goal = goalOf(n), span = (goal ?? 0) - (ref ?? 0); if (!span || n.cur == null || n.cur === "") return 0;
  if (n.scale === "log") { const c = Number(n.cur); if (!(c > 0) || !(ref > 0) || !(goal > 0)) return 0; return lvSoft(Math.max(0, 30 + 70 * Math.log(c / ref) / Math.log(goal / ref))); }
  return lvSoft(Math.max(0, 30 + 70 * (Number(n.cur) - ref) / span)); };   // 1.21–3.157 auf 100 gedeckelt, seit 3.158 darüber abnehmend

/* Datum */
const monthKey = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
const weekStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return d.getTime(); };
const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const fmtTime = t => new Date(t).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const fmtDate = t => new Date(t).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
const fmtDay = t => { const d = dayStart(t), today = dayStart(Date.now()); if (d === today) return "Heute"; if (d === today - DAY) return "Gestern"; return new Date(t).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" }); };
const toLocalInput = t => { const d = new Date(t); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const toDateInput = t => toLocalInput(t).slice(0, 10);

/* ========== Zustand ========== */
let S = null;          // gesamter Spielstand
let LOGS = {};         // { "2026-12": [eintrag, ...] }
let AVATAR = null;     // data-URL
let ver = 0, CACHE = null;

function emptyState(name) {
  return { format: "grind-1", createdAt: Date.now(), decayAt: Date.now(),
    character: { name: name || "Held", title: "", startDate: toDateInput(Date.now()) },
    settings: { normalize: true, decay: true, theme: "dark", accent: "blue", bars: "gradient", luck: "normal" },
    rankSet: 2, ranks: DEFAULT_RANKS, classes: DEFAULT_CLASSES, tags: { ohne: "Ohne Kategorie" }, nodes: {}, tasks: {} };
}
const DEFAULT_RANKS = [[0,"Namenloser"],[9,"Novize"],[17,"Lehrling"],[25,"Abenteurer"],[32,"Waffenknecht"],[37,"Söldner"],[42,"Veteran"],[47,"Kämpfer"],[52,"Krieger"],[57,"Elite"],[62,"Champion"],[67,"Meister"],[71,"Held"],[76,"Titan"],[82,"Halbgott"],[88,"Weltenwandler"],[94,"Legende"],[100,"Mythos"],[105,"Unsterblicher"]];
const DEFAULT_CLASSES = [[20,"E","Jede Legende beginnt bei null."],[35,"D","Die ersten Schritte sind getan."],[45,"D+","Du bist unterwegs. Bleib dran."],[55,"C","Du willst es. Jetzt beweise es."],[65,"C+","Gewohnheit schlägt Talent."],[75,"B","Disziplin ist deine Waffe."],[82,"B+","Du gehörst zur Spitze."],[89,"A","Dir fällt das Leben leicht, weil du hart dafür arbeitest."],[95,"A+","Nur wenige sind auf deinem Niveau."],[105,"S","Deine Klasse sagt alles."],[100000,"NL","Jenseits aller Skalen."]];

function touch() { ver++; CACHE = null; }

/* Baum + Level berechnen (zwischengespeichert bis zur nächsten Änderung) */
function model() {
  if (CACHE) return CACHE;
  if (typeof applyRamps === "function") applyRamps();   // 3.90: schrittweise Gewichte
  const nodes = S.nodes, kids = {}, info = {};
  for (const n of Object.values(nodes)) {
    const p = n.parent && nodes[n.parent] ? n.parent : null;
    (kids[p] = kids[p] || []).push(n);
  }
  /* Überall nach Gewicht absteigend, bei Gleichstand nach Reihenfolge und Name */
  for (const k in kids) kids[k].sort((a, b) => effW(b) - effW(a) || (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));
  // Wochen-XP pro Knoten aus dem Verlauf
  const ws = weekStart(Date.now()), wxp = {};
  const wxa = {};
  for (const e of entriesSince(ws)) { for (const [nid, x] of (e.x || [])) wxp[nid] = (wxp[nid] || 0) + x; for (const [aid, x] of (e.xa || [])) wxa[aid] = (wxa[aid] || 0) + x; }
  const norm = S.settings.normalize !== false;
  function calc(n, depth, path) {
    const ch = kids[n.id] || [];
    const i = { id: n.id, depth, path, children: ch.map(c => c.id) };
    info[n.id] = i;
    if (ch.length) {
      const cis = ch.map(c => calc(c, depth + 1, path.concat(n.id))), ws = ch.map((c, k) => cis[k].skip ? 0 : effW(c)), tw = ws.reduce((s, w) => s + w, 0);   // skip: zählt (noch) nicht mit, z. B. Körperwerte ohne Messung (2.65)
      let L = 0, W = 0;
      ch.forEach((c, k) => { const ci = cis[k], w = ws[k]; ci.share = norm ? (tw ? w / tw : 0) : w / 100; L += ci.level * ci.share; W += ci.week * ci.share; });
      i.level = L; i.week = W; i.group = true;
      if (n.id === "fdd59cf2" && typeof ordMalus === "function") { i.base = L; i.malus = ordMalus(); i.level = Math.max(0, L - i.malus); }   // Unordnung kostet Status direkt (1.80)
      if (S.hprog && isHealthTalent(n.id)) { i.form = L; i.level = hpLevel(n.id); }   // Gesundheit: Level folgt der Form in Zyklen (ab 1.35)
      if (n.id === HEALTH_ATTR && typeof fastBonus === "function") { i.fast = fastBonus(); if (i.fast) i.level = Math.max(i.level, Math.min(100, i.level + i.fast)); }
      if (n.id === HEALTH_ATTR && typeof heatBonus === "function") { i.heat = heatBonus(); if (i.heat) i.level = Math.max(i.level, Math.min(100, i.level + i.heat)); }   // Wärme-Bonus Sauna/Bad (2.57), nie Abzug   // Wasserfasten-Bonus (2.45), nie Abzug
    } else {
      i.group = false;
      if (AUTO_WERT[n.id]) { const v = AUTO_WERT[n.id](); if (v != null) { n.cur = Math.round(v * 10) / 10; i.raw = v; i.auto = true; } else if (typeof healthItem === "function" && healthItem(n.id)) n.cur = null; }
      if (AUTO_WERT[n.id] && n.autoSkip && !i.auto) i.skip = true;   // Softwareanalyse ohne Arbeitstage (2.85)
      if (n.kind === "koerper") { const sc = typeof markScore === "function" ? markScore() : null; i.level = sc ?? 0; if (sc == null) i.skip = true; }   // Körperwerte (2.65): Punkte sofort, ohne Zyklen
      else if (n.kind === "wert") i.level = typeof healthItem === "function" && healthItem(n.id) ? healthForm(healthItem(n.id), i.raw != null ? i.raw : n.cur) : levelForValue(n);   // Gesundheit: Form-Kurve (ab 1.37); 3.210: Level aus dem ungerundeten Wert, sonst bekamen kleine Schritte (eine Kapsel = +0,036 Tage/Woche) meist 0 XP
      else if (n.kind === "quest") { const q = questProgress(n); i.level = q * 100; i.quest = q; }
      else i.level = lvSoft(levelForXp(n.xp || 0));   // 1.21–3.157 höchstens 100, seit 3.158 darüber abnehmend
      i.week = wxp[n.id] || 0;
      if (S.hprog && isHealthTalent(n.id)) { i.form = i.level; i.level = hpLevel(n.id); }
    }
    return i;
  }
  const roots = kids[null] || [];
  for (const r of roots) calc(r, 0, []);
  for (const r of roots) info[r.id].week = wxa[r.id] || 0;   // Attribute: XP aus Level-Einfluss dieser Woche (1.49)
  const pil = pillarWeights(roots, info);
  let L = 0;
  if (pil) {
    for (const r of roots) { const ri = info[r.id], p = pil.byId[r.id]; ri.share = p ? p.w / pil.total : 0; ri.pillar = p ? p.pillar : null; ri.pw = p ? p.w : 0; L += ri.level * ri.share; }
    roots.sort((a, b) => info[b.id].share - info[a.id].share || (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));
  } else {
    const tw = roots.reduce((s, c) => s + Math.max(0, +c.weight || 0), 0);
    for (const r of roots) { const ri = info[r.id]; ri.share = norm ? (tw ? Math.max(0, +r.weight || 0) / tw : 0) : (+r.weight || 0) / 100; L += ri.level * ri.share; }
  }
  if (typeof baApply === "function") L += baApply(roots, info);   // ★ Bonus-Attribut aufs gewählte Attribut (3.15, Wahl ab 3.168)
  CACHE = { kids, info, roots, level: L, pillars: pil };
  return CACHE;
}

/* ========== Feste Anteile (ab 1.20) ==========
   Regelwerk: Für diese Eltern-Knoten stehen die Anteile der Kinder NUR hier im Code.
   Kinder, die hier nicht stehen (z. B. neu angelegt), zählen mit 0. In der App nicht änderbar.
   Ausdauer (Attribut S1) → Talent Ausdauer → 5 km 45 · 1 km 35 · Heart Rate Recovery 20 */
const LOCKS = {
  "S1": { "281f50d7012026": 100 },
  "281f50d7012026": { "2e9072ac": 45, "1a52b79d": 35, "5e9f28c6": 20 },
  /* Kraft (ab 1.25): Kreuzheben 25 · Kniebeugen 25 · Klimmzüge 15 · Dips 15 · Farmers Walk 10 · Überkopfdrücken 10 */
  "8ade31d0": { "181f50d7012026": 100 },
  "181f50d7012026": { "111": 25, "113": 25, "115": 15, "5ec37f29": 15, "112": 10, "114": 10 },
  /* Freiheit (ab 1.21): Finanzen 50 · Freizeit 30 · Autarkie 20 */
  "S2": { "ce6d30ae": 50, "648c0705": 30, "27c9c37e": 20 },
  "ce6d30ae": { "fpassiv1": 40, "05ad260a": 30, "80d926d7": 30 },   // Passiv-Quote · Reichweite Rücklagen · Restschuld Haus
  "648c0705": { "49ace320": 100 },                                    // Arbeitsstunden pro Woche
  "27c9c37e": { "7f675a15": 30, "fd91e183": 30, "284c52b5": 20, "51c9f91f": 20 },  // Wasser · Lebensmittel · Strom · Heizung
  /* Status (ab 1.26, materialistisch): Einkommen 40 · Vermögen 40 · Lebensstandard 20. Level 30 = Median Ost, Level 100 = Top 10 % Ost */
  /* ab 1.30 gestrafft: die Talente sind direkt die Messwerte */
  "fdd59cf2": { "stBrutto": 35, "stNetto1": 35, "stLebSum": 17.5, "stLeist1": 12.5 }   // 2.85: + Softwareanalyse 12,5 % (Pauls Wunsch: berufliche Leistung, 10–15 %); ohne Daten zählt sie nicht (skip), dann wie bisher 40/40/20   // Einkommen (Jahresbrutto inkl. Mehrarbeit) · Vermögen (netto, Log) · Lebensstandard (Haus + Auto + Ausstattung, Log; genutzt zählt)
};

/* Automatische Messwerte (ab 1.21; Arbeitsvertrag am Talent ab 1.23): Wert wird aus dem Verlauf berechnet, nicht eingetippt.
   Arbeitszeit pro Woche inkl. Weg = Wochenstunden laut Vertrag + (ohne Home Office) 5 × Arbeitsweg pro Bürotag
   + Mehrarbeit (Aufgabe „Mehrarbeit“) der letzten 28 Tage ÷ betrachtete Wochen.
   Vertrag, Home Office und Arbeitsweg pflegt Paul einmal am Talent „Freizeit“ (n.work).
   Solange der Verlauf jünger als 28 Tage ist, zählt der Zeitraum seit dem ersten Eintrag (mindestens 7 Tage). */
const WORK_TALENT = "648c0705", WORK_TASK = "ecf7db9a", WORK_DAYS = 5;
const workCfg = () => Object.assign({ hours: 40, ho: false, commute: 1 }, (S.nodes[WORK_TALENT] || {}).work || {});
function autoWorkWeek() {
  const now = Date.now(), DAY = 864e5, c = workCfg();
  let first = Infinity; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.t < first) first = e.t;
  const days = Math.max(7, Math.min(28, first === Infinity ? 7 : (now - first) / DAY));
  let h = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.t >= now - days * DAY && e.k === "task" && e.task === WORK_TASK) h += +e.a || 0;   // auch historische Einträge
  return Math.max(0, (+c.hours || 0) + (c.ho ? 0 : WORK_DAYS * (+c.commute || 0)) + h / (days / 7));
}
/* Freiheit ist abgeschlossen (ab 1.24): keine Bearbeitung von Attribut, Talenten und Messwerten in der App,
   nur neue Einträge. Die Messwerte werden aus echten Angaben (€, Liter, kWh) berechnet – Paul rechnet nichts selbst. */
const FROZEN = ["S2", "S1", "8ade31d0", "fdd59cf2"];   // Freiheit (1.24), Ausdauer und Kraft (1.25), Status (1.26)
function isFrozen(id) { let n = S.nodes[id], g = 0; while (n && g++ < 50) { if (FROZEN.includes(n.id)) return true; n = S.nodes[n.parent]; } return false; }
/* Ausgaben (2.73): 2.152 € Grundkosten = die festen 2.400 € vom 04.12.2026 ohne die damaligen Energiekosten (Strom 89 €, Heizung 159 €)
   + Strom + Heizung (Monatsschnitt) + Kreditrate (Summe der laufenden Kredite, ein abbezahlter Kredit fällt weg).
   Passives Einkommen = Einspeisevergütung PV + sonstiges. PV und PortaSplit zählen zusätzlich in Autarkie (Notfall-Tage), dort geht es nicht um Geld.
   Startwerte: Claudes Prognose vom 14.12.2026 mit PV + PortaSplit (Pauls Prognose 29 € / 119 € / 15 € war beim Gas zu optimistisch, siehe Projekt-Doku). */
let FIN_BASE_EXP = 2152;   // let: die Beispiel-Charaktere der Vorschau bringen eigene Grundkosten mit (3.227)
const FIN_ENERGY_PLAN = { stromkosten: 45, heizkosten: 135, einspeisung: 20 };
const finRate = f => Array.isArray(f.loans) && f.loans.length ? Math.round(f.loans.reduce((s, l) => s + ((+l.b || 0) > 0 ? +l.rate || 0 : 0), 0) * 100) / 100 : (+f.rate || 0);
const finPassiv = f => (+f.passiv || 0) + (+f.einspeisung || 0);
/* Notstrom und Notheizung (ab 1.81): Inverter-Generator ≈ 1,75 kWh Strom je Liter Benzin (Teillast, 1,5–2 kWh/L);
   Propan 12,87 kWh je kg (unterer Heizwert), Gasofen im Raum gibt fast alles als Wärme ab; ein Raum ≈ 2 kW × 12 h = 24 kWh pro Tag */
const KWH_PER_L_BENZIN = 1.75, KWH_PER_KG_GAS = 12.87, HEAT_PER_DAY = 24;
const powerKwh = f => (+f.strom || 0) + (+f.benzin || 0) * KWH_PER_L_BENZIN;
const gasKwh = f => (+f.gas || 0) * KWH_PER_KG_GAS;
let HOUSE_PERS = 2, WATER_PER_DAY = 4;             // 2 Personen × 2 L (BBK)
const POWER_NET_PER_DAY = 1.5;       // Grundbedarf 2,5 kWh − ca. 1 kWh PV bei Winter-Dunkelflaute
const FIN_DEFAULTS = { passiv: 0, rate: 1400, stromkosten: 89, heizkosten: 159, einspeisung: 0,   // Energie: Stand vor PV (ergibt die bisherigen 2.400 €), 2.73 setzt die Prognose
  ruecklagen: 35000, sachwerte: 5500, restschuld: 323000, wasser: 386, strom: 9.6, benzin: 0, gas: 0, heizbasis: 1,
  brutto: 73400, hauswert: 431000, auto: 7000, ausstattung: 1650 };   // Status ab 1.26, Ausstattung ab 1.27
const finCfg = () => Object.assign({}, FIN_DEFAULTS, S.fin || {});
/* Mehrarbeit der letzten 12 Monate in Stunden (Aufgabe „Mehrarbeit“, auch historische Einträge) */
/* Mehrarbeit (+25 %) aus dem Grundgehalt: Stand 04.12.2026 bringen 73.400 € Grundgehalt 37,18 € pro Stunde.
   Steigt das Grundgehalt, steigt der Stundensatz im selben Verhältnis. */
const OT_PER_EURO = 37.18 / 73400;
const otRate = f => (+f.brutto || 0) * OT_PER_EURO;
/* 3.13 (Pauls Wunsch, ersetzt 2.20): Mehrarbeit bringt XP und Gold, wenn die Gesamtbilanz positiv ist. Kurzfristig sinkt Freiheit
   (Arbeitszeit = 28-Tage-Schnitt), das Einkommen zählt dagegen 12 Monate im Status. Darum wird der Freiheits-Verlust nach seiner Wirkdauer
   gewichtet: × 28/365. Die Level zeigen weiter ehrlich den kurzen Freizeit-Abzug; nur die XP (und damit das Gold) des Eintrags rechnen über die ganze Zeit. */
const OT_TIME = 28 / 365;
function otBalance(e) {
  const anc = new Set(); for (let n = S.nodes[WORK_TALENT], g = 0; n && g++ < 20; n = S.nodes[n.parent]) anc.add(n.id);   // Freiheit = Vorfahr der Freizeit
  const raw = e.xa.slice(); e.xa = raw.map(([id, v]) => [id, anc.has(id) && v < 0 ? Math.round(v * OT_TIME) : v]).filter(([, v]) => Math.abs(v) >= 1);
  e.xaRaw = raw; e.xl = e.xa.reduce((a, v) => a + v[1], 0); e.ot = 1; return e;
}
function overtimeYear() { const from = Date.now() - 365 * 864e5; let h = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.t >= from && e.k === "task" && e.task === WORK_TASK) h += +e.a || 0; return h; }
/* 3.99 (Pauls Angabe): Der Dienstwagen kostet 150 € im Monat und steckt schon in den Grundkosten. Ein anderes Auto ändert die Ausgaben
   um (Monatskosten − 150 €), z. B. Mietauto 450 € → +300 € im Monat, solange die Miete läuft. */
let CAR_BASE_RATE = 150;
const finCarExtra = f => { const c = (S && S.fin && S.fin.car) || {}; if (c.until && c.until < Date.now()) return 0; return (f.carrate != null ? +f.carrate : CAR_BASE_RATE) - CAR_BASE_RATE; };
const finExp = f => FIN_BASE_EXP + (+f.stromkosten || 0) + (+f.heizkosten || 0) + finRate(f) + finCarExtra(f);
const INPUTS = {
  "fpassiv1": { fields: [["einspeisung", "Einspeisevergütung PV", "€ / Monat"], ["passiv", "Sonstiges passives Einkommen", "€ / Monat"], ["stromkosten", "Stromkosten", "€ / Monat"], ["heizkosten", "Heizkosten", "€ / Monat"], ["rate", "Kreditrate Haus", "€ / Monat"]],
    uses: ["carrate"], calc: f => finPassiv(f) / finExp(f) * 100,
    how: f => `passiv ${fmtAmt(finPassiv(f))} € ÷ Ausgaben ${fmtAmt(finExp(f))} € (Grundkosten ${fmtAmt(FIN_BASE_EXP)} € + Strom ${fmtAmt(+f.stromkosten || 0)} € + Heizung ${fmtAmt(+f.heizkosten || 0)} € + Rate ${fmtAmt(finRate(f))} €${finCarExtra(f) ? ` + Auto ${fmtAmt(finCarExtra(f))} €` : ""})`,
    note: () => PREVIEW ? "Strom und Heizung als Monatsschnitt: Abschlag oder Jahresabrechnung ÷ 12, Strom ohne Einspeisung." : `Strom und Heizung als Monatsschnitt: Abschlag oder Jahresabrechnung ÷ 12, Strom ohne Einspeisung. Startwerte sind Claudes Prognose mit PV und PortaSplit (Strom ${fmtAmt(FIN_ENERGY_PLAN.stromkosten)} €, Heizung ${fmtAmt(FIN_ENERGY_PLAN.heizkosten)} €, Einspeisung ${fmtAmt(FIN_ENERGY_PLAN.einspeisung)} €; vorher 89 € und 159 €). Korrigiere sie, sobald echte Zahlen da sind.` },
  "05ad260a": { fields: [["ruecklagen", "Rücklagen", "€"], ["sachwerte", "Sachwerte", "€"]], uses: ["einspeisung", "passiv", "stromkosten", "heizkosten", "rate", "carrate"],
    calc: f => { const net = finExp(f) - finPassiv(f); return net > 0 ? ((+f.ruecklagen || 0) + (+f.sachwerte || 0)) / net : 999; },
    how: f => `(${fmtAmt(+f.ruecklagen || 0)} € + ${fmtAmt(+f.sachwerte || 0)} €) ÷ (Ausgaben ${fmtAmt(finExp(f))} € − passiv ${fmtAmt(finPassiv(f))} €)` },
  "80d926d7": { fields: [["restschuld", "Restschuld Haus", "€"]], calc: f => +f.restschuld || 0, how: () => "Summe der Kredite, Tilgung automatisch zu jeder Abbuchung" },
  "7f675a15": { fields: [["wasser", "Trinkwasser und Getränke", "Liter"]], calc: f => (+f.wasser || 0) / WATER_PER_DAY, how: f => `${fmtAmt(+f.wasser || 0)} L ÷ ${WATER_PER_DAY} L pro Tag (${HOUSE_PERS} ${HOUSE_PERS === 1 ? "Person" : "Personen"})` },
  /* ab 1.81: Benzin (Generator) und Gas (Heizofen) werden automatisch in kWh umgerechnet */
  "284c52b5": { fields: [["strom", "Speicher + Powerstation", "kWh"], ["benzin", "Benzin für Generator", "Liter"]],
    calc: f => powerKwh(f) / POWER_NET_PER_DAY,
    how: f => `(${fmtAmt(+f.strom || 0)} kWh + ${fmtAmt(+f.benzin || 0)} L Benzin × ${fmtAmt(KWH_PER_L_BENZIN)} kWh = ${fmtAmt(Math.round(powerKwh(f) * 10) / 10)} kWh) ÷ ${fmtAmt(POWER_NET_PER_DAY)} kWh pro Tag (2,5 kWh Bedarf − ca. 1 kWh PV im Winter)` },
  "51c9f91f": { fields: [["heizbasis", "Ohne Gas", "Tage"], ["gas", "Propan / Butan", "kg"]],
    calc: f => (+f.heizbasis || 0) + gasKwh(f) / HEAT_PER_DAY,
    how: f => `${fmtAmt(+f.heizbasis || 0)} Tage + ${fmtAmt(+f.gas || 0)} kg Gas × ${fmtAmt(KWH_PER_KG_GAS)} kWh = ${fmt(gasKwh(f))} kWh ÷ ${fmtAmt(HEAT_PER_DAY)} kWh pro Tag (ein Raum, Gasofen 2 kW × 12 h)` },
  /* Status (ab 1.26) */
  "stBrutto": { fields: [["brutto", "Grundgehalt pro Jahr", "€ brutto"]],
    calc: f => (+f.brutto || 0) + overtimeYear() * otRate(f),
    how: f => `Grundgehalt ${fmtAmt(+f.brutto || 0)} € + ${fmtAmt(overtimeYear())} h Mehrarbeit (letzte 12 Monate) × ${fmtAmt(Math.round(otRate(f) * 100) / 100)} €` },
  "stNetto1": { fields: [["ruecklagen", "Rücklagen", "€"], ["sachwerte", "Sachwerte", "€"], ["hauswert", "Hauswert", "€"], ["restschuld", "Restschuld Haus", "€"]],
    calc: f => (+f.ruecklagen || 0) + (+f.sachwerte || 0) + (+f.hauswert || 0) - (+f.restschuld || 0),
    how: f => `${fmtAmt(+f.ruecklagen || 0)} € + ${fmtAmt(+f.sachwerte || 0)} € + ${fmtAmt(+f.hauswert || 0)} € − ${fmtAmt(+f.restschuld || 0)} €` },
  "stLebSum": { fields: [["hauswert", "Haus (Kauf + Ausbau)", "€"], ["auto", "Auto (Marktwert)", "€"], ["ausstattung", "Ausstattung (Kaufpreise)", "€"]],   // Ausstattung ab 2.27 aus der Checkliste (03o)
    calc: f => (+f.hauswert || 0) * houseFactor() + (+f.auto || 0) + (+f.ausstattung || 0),   // ab 1.76: Haus zählt nach Hauszustand (25–100 %, Ordnung)
    how: f => `Haus ${fmtAmt(+f.hauswert || 0)} € × ${fmt(houseFactor() * 100)} % (Hauszustand, Schnitt 7 Tage) + Auto ${fmtAmt(+f.auto || 0)} € + Ausstattung ${fmtAmt(+f.ausstattung || 0)} €` }
};
const AUTO_WERT = { "49ace320": autoWorkWeek };
for (const id in INPUTS) AUTO_WERT[id] = () => INPUTS[id].calc(finCfg());
/* 3.90 (Pauls Wunsch): Gewichte schrittweise umstellen statt auf einen Schlag. Freiheit: Freizeit 30 → 20 %, Autarkie 20 → 30 %,
   Tag für Tag über 28 Tage ab 22.12.2026 (≈ 0,36 Prozentpunkte pro Tag, fertig am 18.01.2027). Der Zuwachs (bei Paul ≈ +2,8 Freiheit)
   fließt so langsam ein. Wird in LOCKS eingetragen (applyRamps beim Rendern; neuer Tag → neuer Stand). */
const WEIGHT_RAMPS = [{ parent: "S2", start: "2026-12-22", days: 28, from: { "648c0705": 30, "27c9c37e": 20 }, to: { "648c0705": 20, "27c9c37e": 30 } }];
const rampStart = r => { const [y, m, d] = r.start.split("-").map(Number); return new Date(y, m - 1, d).getTime(); };
const rampStep = (r, t = Date.now()) => clamp(Math.floor((dayStart(t) - rampStart(r)) / DAY + 1e-6) + 1, 0, r.days);
function applyRamps() {
  let ch = false;
  for (const r of WEIGHT_RAMPS) { const L = LOCKS[r.parent]; if (!L) continue; const k = rampStep(r);
    for (const id in r.to) { const w = Math.round((r.from[id] + (r.to[id] - r.from[id]) * k / r.days) * 1000) / 1000; if (L[id] !== w) { L[id] = w; ch = true; } } }
  return ch;
}
function rampNote(parent) {
  const r = WEIGHT_RAMPS.find(x => x.parent === parent); if (!r) return ""; const k = rampStep(r); if (k >= r.days) return "";
  const end = new Date(rampStart(r) + (r.days - 1) * DAY), nm = id => (S.nodes[id] || {}).name || id;
  return `${k === 0 ? "Umstellung beginnt morgen" : `Umstellung läuft (Tag ${k}/${r.days})`}: ${Object.keys(r.to).map(id => `${esc(nm(id))} ${fmt(r.from[id])} → ${fmt(r.to[id])} %`).join(" · ")}, Tag für Tag bis ${end.getDate()}.${end.getMonth() + 1}.`;
}
const lockOf = n => (n && n.parent && LOCKS[n.parent]) || null;
/* Gewicht, mit dem ein Knoten zählt: fest aus LOCKS, sonst das eingestellte */
const effW = n => { const L = lockOf(n); return L ? (L[n.id] ?? 0) : Math.max(0, +n.weight || 0); };
const isLockedNode = n => !!(n && n.parent && LOCKS[n.parent] && LOCKS[n.parent][n.id] != null);

/* ========== Säulen (ab 1.19) ==========
   Das Charakter-Level kommt aus drei festen Säulen. Die Anteile stehen NUR hier im Code.
   In einer Säule bekommt jedes Attribut mindestens das Minimum, der Rest geht an das Attribut
   mit dem höchsten Level. Das Minimum steigt jedes Jahr am 01.01. um 1 (2026: 10, 2027: 11 …),
   bis die Säule gleich verteilt ist. Attribute außerhalb der Säulen zählen nicht zum Level. */
const PILLARS = { base: 10, step: 1, from: 2026, list: [
  { name: "Gesundheit", weight: 30, attrs: [["6bc7c5ac", "Gesundheit"]] },
  { name: "Körperliche Leistung", weight: 30, attrs: [["8ade31d0", "Kraft"], ["S1", "Ausdauer"]] },
  { name: "Erfolg", weight: 40, attrs: [["fdd59cf2", "Status"], ["S2", "Freiheit"]] }
] };
const pillarMin = (year = new Date().getFullYear()) => PILLARS.base + PILLARS.step * Math.max(0, year - PILLARS.from);
/* Attribut einer Säule finden: zuerst über die ID, sonst über den Namen */
function pillarAttr(roots, id, name) {
  return roots.find(r => r.id === id) || roots.find(r => r.name.trim().toLowerCase() === name.toLowerCase()) || null;
}
function pillarWeights(roots, info, year) {
  const used = new Set(), out = { byId: {}, total: 0, list: [], min: pillarMin(year) };
  for (const p of PILLARS.list) {
    const attrs = [];
    for (const [id, name] of p.attrs) { const r = pillarAttr(roots, id, name); if (r && !used.has(r.id)) { used.add(r.id); attrs.push(r); } }
    if (!attrs.length) continue;
    const mn = Math.min(p.weight / attrs.length, out.min);
    attrs.sort((a, b) => info[b.id].level - info[a.id].level || (a.order ?? 0) - (b.order ?? 0));
    const items = attrs.map((r, k) => ({ id: r.id, w: k === 0 ? p.weight - (attrs.length - 1) * mn : mn, pillar: p.name }));
    for (const it of items) out.byId[it.id] = it;
    out.total += p.weight; out.list.push({ name: p.name, weight: p.weight, items });
  }
  if (!out.list.length) return null;
  /* Persönlicher Fokus (ab 1.32): verschobene Prozentpunkte kommen auf die Säulen-Regel obendrauf. Summe bleibt gleich. */
  const off = focusOffsets();
  for (const id in off) { const it = out.byId[id]; if (it) it.w = Math.max(0, it.w + off[id]); }
  for (const p of out.list) p.eff = p.items.reduce((s, it) => s + it.w, 0);
  out.focus = off;
  return out;
}
/* ========== Persönlicher Fokus (ab 1.32) ==========
   Jedes Halbjahr (Jan–Jun, Jul–Dez) darf Paul 1 Prozentpunkt von einem Attribut zu einem anderen verschieben.
   Die Verschiebungen bleiben dauerhaft und addieren sich. Grenzen: je Attribut höchstens ±5 Punkte gegenüber der Säulen-Regel,
   kein Attribut unter 5 %. Im laufenden Halbjahr lässt sich die Verschiebung zurücknehmen. */
const FOCUS = { step: 1, maxOff: 5, minW: 5 };
const halfKey = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + (d.getMonth() < 6 ? "-1" : "-2"); };
const halfLabel = k => { const [y, h] = k.split("-"); return (h === "1" ? "1. Halbjahr " : "2. Halbjahr ") + y; };
const nextHalfStart = (t = Date.now()) => { const d = new Date(t); return d.getMonth() < 6 ? new Date(d.getFullYear(), 6, 1) : new Date(d.getFullYear() + 1, 0, 1); };
function focusOffsets() { const o = {}; for (const f of (S && S.focus) || []) { o[f.from] = (o[f.from] || 0) - f.p; o[f.to] = (o[f.to] || 0) + f.p; } return o; }
const focusThisHalf = () => ((S && S.focus) || []).find(f => f.h === halfKey()) || null;
/* Prüft eine Verschiebung; gibt einen Fehlertext oder null zurück */
function focusCheck(from, to) {
  const P = model().pillars; if (!P) return "Keine Säulen vorhanden.";
  if (focusThisHalf()) return "In diesem Halbjahr ist der Fokus schon verschoben.";
  if (!from || !to || from === to) return "Bitte zwei verschiedene Attribute wählen.";
  const a = P.byId[from], b = P.byId[to]; if (!a || !b) return "Nur Attribute aus den Säulen.";
  const off = P.focus || {};
  if ((off[from] || 0) - FOCUS.step < -FOCUS.maxOff) return `${S.nodes[from].name} hat schon ${FOCUS.maxOff} Punkte abgegeben.`;
  if ((off[to] || 0) + FOCUS.step > FOCUS.maxOff) return `${S.nodes[to].name} hat schon ${FOCUS.maxOff} Punkte dazubekommen.`;
  if (a.w - FOCUS.step < FOCUS.minW) return `${S.nodes[from].name} darf nicht unter ${FOCUS.minW} % fallen.`;
  return null;
}
function questProgress(n) {
  const reqs = n.reqs || []; if (!reqs.length) return 0;
  const cap = Math.max(1, +n.cap || 1);
  return reqs.reduce((s, r) => s + (r.target > 0 ? Math.min(cap, (r.done || 0) / r.target) : 0), 0) / reqs.length;
}
/* Farbe je Klasse (dunkel, hell): E rot → D/D+ orange → C/C+ gelb/limette → B grün → B+ türkis → A blau → A+ violett → S gold → NL magenta */
const CLASS_COLORS = { "E": ["#E5493D", "#B3261E"], "D": ["#F26B3A", "#C2410C"], "D+": ["#F59E3B", "#B45309"], "C": ["#F2D13B", "#8A7A00"], "C+": ["#B7E04B", "#5C8A00"], "B": ["#5BD66F", "#1E8A3C"], "B+": ["#2FD3B0", "#0F7F70"], "A": ["#4DA8FF", "#1F5FBF"], "A+": ["#A98BFF", "#6B46C1"], "S": ["#FFC24A", "#9C620F"], "NL": ["#FF5FD2", "#B0158A"] };
const classColor = letter => { const c = CLASS_COLORS[letter] || CLASS_COLORS.E; return isDark() ? c[0] : c[1]; };
const clsOf = L => { const c = classFor(L); return { letter: c[1], color: classColor(c[1]), quote: c[2] }; };
const clsBadge = (L, sm = true) => { const c = clsOf(L); return `<span class="classgem${sm ? " sm" : ""}" style="--cc:${c.color}" role="img" aria-label="Klasse ${esc(c.letter)}">${esc(c.letter)}</span>`; };
const lvColor = L => (S?.settings?.lvcolor === false ? "" : clsOf(L).color);
const lvStyle = L => { const c = lvColor(L); return c ? ` style="color:${c}"` : ""; };
/* Serie (ab 2.40): Tage in Folge, an denen die Tagesziele im Schnitt die Schwelle erreichen (Standard 50 %), mit Serienschutz.
   Rechnung in goalStreak (03q_fokus.js). Bis 2.39 zählte jeder Tag mit irgendeinem Eintrag. */
function streak() { return typeof goalStreak === "function" ? goalStreak().n : 0; }
const rankFor = L => { let r = S.ranks[0]; for (const x of S.ranks) if (L >= x[0]) r = x; return r; };
const nextRank = L => S.ranks.find(x => x[0] > L);
const classFor = L => S.classes.find(c => L < c[0]) || S.classes[S.classes.length - 1];
/* Bezeichnungen: Ebene 1 = Attribut, Ebene 2 = Talent, darunter Skills */
const isContainer = n => n.kind === "container";
const typeLabel = (n, i) => i.group ? (i.depth === 0 ? "Attribut" : i.depth === 1 ? "Talent" : "Skill-Gruppe")
  : (i.depth === 0 ? "Attribut" : n.kind === "quest" ? "Quest" : n.kind === "wert" ? "Messwert" : i.depth === 1 ? "Talent" : "Skill");
/* Hat ein Attribut genau ein Talent mit eigenen Unterwerten, wird das Talent übersprungen und seine Skills direkt gezeigt. */
const through = id => { const m = model(), i = m.info[id]; if (!i || i.depth !== 0 || i.children.length !== 1) return id; const c = i.children[0]; return m.info[c].group ? c : id; };
const isThrough = id => { const p = S.nodes[id]?.parent; return !!p && S.nodes[p] && through(p) === id; };
const colorOf = id => { const m = model(); const i = m.info[id]; if (!i) return "var(--gold)"; const root = i.path[0] || id; const c = S.nodes[root]?.color; return c ? `var(--p${c})` : "var(--gold)"; };
const nodePath = id => { const i = model().info[id]; return i ? i.path.map(p => S.nodes[p]?.name).concat(S.nodes[id].name).join(" › ") : ""; };
const linkXpPerUnit = l => l.sf > 0 ? 0 : +l.xp || 0;   // Satzfaktor-Verknüpfungen rechnen über den Trainingsreiz
const taskXp = (t, amount) => (t.links || []).reduce((s, l) => { const n = S.nodes[l.node]; return n && !(model().kids[n.id] || []).length && (n.kind || "xp") === "xp" ? s + amount * linkXpPerUnit(l) : s; }, 0) + trainPreviewSum(t, amount);

/* Verlauf */
/* „Historische“ Einträge (e.his) geben XP, zählen aber nicht für Woche, Dailies und Serie */
function entriesSince(t) { const out = []; for (const k in LOGS) for (const e of LOGS[k]) if (e.t >= t && !e.his) out.push(e); return out; }
function allEntries() { const out = []; for (const k in LOGS) out.push(...LOGS[k]); return out.sort((a, b) => b.t - a.t); }

// Inhalt scrollt in #scroller (iOS-Fehler mit fixierter Tab-Leiste). Das Dokument selbst bleibt immer oben.
function scrollTop0() { const sc = document.getElementById("scroller"); if (sc) sc.scrollTop = 0; if (window.scrollY) window.scrollTo(0, 0); }
document.addEventListener("focusout", () => setTimeout(() => { const a = document.activeElement; if ((!a || !a.matches || !a.matches("input,textarea,select")) && (window.scrollY || (window.visualViewport && window.visualViewport.offsetTop))) window.scrollTo(0, 0); }, 60));
window.visualViewport?.addEventListener("resize", () => { const a = document.activeElement; if (window.scrollY && (!a || !a.matches || !a.matches("input,textarea,select"))) window.scrollTo(0, 0); });
