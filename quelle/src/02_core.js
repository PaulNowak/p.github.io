"use strict";
/* ========== Grundlagen ========== */
const APP_VERSION = "1.18";
const MAX_XP = 1000000;               // XP für Level 100
const DAY = 86400000, MONTH_DAYS = 30.4375;
const KEY_STATE = "grind.state.v1", KEY_AVATAR = "grind.avatar.v1", KEY_LOG = "grind.log.", KEY_UI = "grind.ui.v1";

const $ = (s, el = document) => el.querySelector(s);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(16).slice(2, 10);
const clone = o => JSON.parse(JSON.stringify(o));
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
const levelForValue = n => { const span = (n.goal ?? 0) - (n.ref ?? 0); if (!span || n.cur == null || n.cur === "") return 0; return Math.max(0, 30 + 70 * (Number(n.cur) - n.ref) / span); };

/* Datum */
const monthKey = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0"); };
const prevMonthKey = t => { const d = new Date(t); d.setDate(1); d.setMonth(d.getMonth() - 1); return monthKey(d); };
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
  const nodes = S.nodes, kids = {}, info = {};
  for (const n of Object.values(nodes)) {
    const p = n.parent && nodes[n.parent] ? n.parent : null;
    (kids[p] = kids[p] || []).push(n);
  }
  /* Überall nach Gewicht absteigend, bei Gleichstand nach Reihenfolge und Name */
  for (const k in kids) kids[k].sort((a, b) => (+b.weight || 0) - (+a.weight || 0) || (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name));
  // Wochen-XP pro Knoten aus dem Verlauf
  const ws = weekStart(Date.now()), wxp = {};
  for (const e of entriesSince(ws)) for (const [nid, x] of (e.x || [])) wxp[nid] = (wxp[nid] || 0) + x;
  const norm = S.settings.normalize !== false;
  function calc(n, depth, path) {
    const ch = kids[n.id] || [];
    const i = { id: n.id, depth, path, children: ch.map(c => c.id) };
    info[n.id] = i;
    if (ch.length) {
      const tw = ch.reduce((s, c) => s + Math.max(0, +c.weight || 0), 0);
      let L = 0, W = 0;
      for (const c of ch) {
        const ci = calc(c, depth + 1, path.concat(n.id));
        const w = Math.max(0, +c.weight || 0);
        ci.share = norm ? (tw ? w / tw : 0) : w / 100;
        L += ci.level * ci.share; W += ci.week * ci.share;
      }
      i.level = L; i.week = W; i.group = true;
    } else {
      i.group = false;
      if (n.kind === "wert") i.level = levelForValue(n);
      else if (n.kind === "quest") { const q = questProgress(n); i.level = q * 100; i.quest = q; }
      else i.level = levelForXp(n.xp || 0);
      i.week = wxp[n.id] || 0;
    }
    return i;
  }
  const roots = kids[null] || [];
  const tw = roots.reduce((s, c) => s + Math.max(0, +c.weight || 0), 0);
  let L = 0;
  for (const r of roots) { const ri = calc(r, 0, []); ri.share = norm ? (tw ? Math.max(0, +r.weight || 0) / tw : 0) : (+r.weight || 0) / 100; L += ri.level * ri.share; }
  CACHE = { kids, info, roots, level: L };
  return CACHE;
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
/* Serie: aufeinanderfolgende Tage mit mindestens einem Eintrag (heute noch offen zählt nicht als Bruch) */
function streak() {
  const days = new Set(allEntries().filter(e => !e.his && e.k !== "buy").map(e => dayStart(e.t)));
  let d = dayStart(Date.now()), n = 0; if (!days.has(d)) d -= DAY;
  while (days.has(d)) { n++; d -= DAY; } return n;
}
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
