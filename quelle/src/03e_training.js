/* ========== Trainingsreiz: harte Sätze mit abnehmendem Grenznutzen ==========
   Skill mit n.train = { preset: "A"|"B", vol: Volumenbedarf (1 = normal) }.
   Verknüpfung mit l.sf = Satzfaktor (1 = direkt, 0,5 = mitbeteiligt) statt fester XP pro Einheit.
   Einheit = Kalendertag je Skill: effektive Sätze werden der Reihe nach gewichtet (Satzgewichte).
   Woche = Mo–So: Wochenreiz S = Summe der Einheiten, Anteil vom Optimum g = 1 − e^(−S/a).
   Dauer-Level = Basis (nur Grundlagen, z. B. 40) + (100 − Basis) × g.
   XP eines Eintrags = Zuwachs der Wochen-XP W(g) = (XP(Level(g)) − XP(Basis)) × k ÷ Wochen pro Monat,
   k = Verfallskonstante des Skills (prozentualer Verfall). So pendelt sich der Skill genau auf Level(g) ein.
   Jede Änderung (Eintragen, Rückgängig, Datum, Verknüpfung) rechnet die betroffene Woche neu. */
const TRAIN_PRESETS = {
  A: { w: [1, 0.6, 0.35, 0.15, 0.05], sat: 2.258, label: "Steiler Abfall je Einheit: 2×2 gut, 3×3 ≈ 92 %" },
  B: { w: [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1], sat: 5.34, label: "Nah an den Studien: 3×3 ≈ 78 %, 4×5 ≈ 95 %" }
};
/* Volumenbedarf multipliziert die Sättigung a. Die Faktoren sind so gewählt, dass derselbe Reiz wie bei 3×3 (normal)
   mit 2×3 = 6 Sätzen (geringer) bzw. 4×3 = 12 Sätzen (erhöht) erreicht wird. */
const TRAIN_VOLS = [[2 / 3, "geringer", 6, "2×3"], [1, "normal", 9, "3×3"], [4 / 3, "erhöht", 12, "4×3"]];
const volIndex = v => TRAIN_VOLS.reduce((bi, o, i) => Math.abs(o[0] - (v || 1)) < Math.abs(TRAIN_VOLS[bi][0] - (v || 1)) ? i : bi, 1);
const volOptions = v => TRAIN_VOLS.map(([f, l, s, d], i) => `<option value="${f}" ${i === volIndex(v) ? "selected" : ""}>${l} · Referenz ${s} Sätze (${d})</option>`).join("");
/* Erläuterung: Referenz = Sätze pro Woche für den Reiz, den ein normaler Muskel mit 3×3 bekommt */
function volExplainHtml(preset) {
  const p = TRAIN_PRESETS[preset] || TRAIN_PRESETS.A, g = trainShare(3 * sessionValue(3, p.w), p.sat), L = Math.round((S.basis?.target ?? 40) + (100 - (S.basis?.target ?? 40)) * g);
  return `Volumenbedarf: Referenz ist die Zahl harter Sätze pro Woche, mit der ein Muskel ${pct(g)} Reiz erreicht (auf Dauer Level ${L}). Normal: 9 Sätze (3×3). Geringer: 6 Sätze (2×3), z. B. Bizeps, der laut Studien eher weniger Volumen braucht. Erhöht: 12 Sätze (4×3), z. B. Waden.`;
}
const WEEKS_PER_MONTH = MONTH_DAYS / 7;
const isTrainNode = n => !!(n && n.train && isXpLeafId(n.id));
const isTrainLink = l => l.sf > 0 && isTrainNode(S.nodes[l.node]);
function trainCfg(n) {
  const p = TRAIN_PRESETS[n.train?.preset] || TRAIN_PRESETS.A;
  return { w: p.w, a: p.sat * (n.train?.vol || 1), base: clamp(S.basis?.target ?? 40, 0, 99), top: 100 };
}
function sessionValue(c, w) { let v = 0, i = 0; while (c > 1e-9) { v += (i < w.length ? w[i] : 0) * Math.min(1, c); c -= 1; i++; } return v; }
const trainShare = (s, a) => 1 - Math.exp(-s / a);
const trainK = n => { const d = n.decay; return d && d.mode === "rel" && d.rate > 0 && d.rate < 1 ? -Math.log(1 - d.rate) : 0.1416; };
const trainLevel = (n, g) => { const c = trainCfg(n); return c.base + (c.top - c.base) * g; };
const weekXp = (n, g) => Math.max(0, (xpForLevel(trainLevel(n, g)) - xpForLevel(trainCfg(n).base)) * trainK(n) / WEEKS_PER_MONTH);
const sfOf = (t, nid) => (t?.links || []).reduce((s, l) => s + (l.node === nid && l.sf > 0 ? l.sf : 0), 0);
const txOf = (e, nid) => (e.tx || []).reduce((s, p) => s + (p[0] === nid ? p[1] : 0), 0);

/* Trägt die neue Trainings-XP eines Eintrags für einen Skill ein (e.x enthält alles, e.tx nur den Trainingsanteil) */
function setTrainPart(e, nid, gain) {
  const old = txOf(e, nid), d = gain - old;
  e.tx = (e.tx || []).filter(p => p[0] !== nid); if (gain) e.tx.push([nid, gain]); if (!e.tx.length) delete e.tx;
  const x = (e.x || []).find(p => p[0] === nid);
  if (x) x[1] = Math.round((x[1] + d) * 100) / 100; else if (d) (e.x = e.x || []).push([nid, Math.round(d * 100) / 100]);
  e.x = (e.x || []).filter(p => Math.abs(p[1]) >= 0.01);
}

/* Woche eines Skills neu berechnen; gibt die geänderten Monatslogs zurück */
function syncTrainWeek(nid, t0) {
  const n = S.nodes[nid], ws = weekStart(t0), we = ws + 7 * DAY, touched = new Set(); if (!n) return touched;
  const on = isTrainNode(n), cfg = on ? trainCfg(n) : null, list = [];
  for (const k in LOGS) for (const e of LOGS[k]) {
    if (e.k !== "task" || e.t < ws || e.t >= we) continue;
    const sf = on ? sfOf(S.tasks[e.task], nid) : 0;
    if (sf > 0 || txOf(e, nid)) list.push({ e, k, sf });
  }
  list.sort((a, b) => a.e.t - b.e.t || String(a.e.id).localeCompare(String(b.e.id)));
  let s = 0; const day = {};
  for (const it of list) {
    let gain = 0;
    if (cfg && it.sf > 0) {
      const d = dayStart(it.e.t), c0 = day[d] || 0, c1 = c0 + it.e.a * it.sf, s1 = s + sessionValue(c1, cfg.w) - sessionValue(c0, cfg.w);
      gain = Math.round((weekXp(n, trainShare(s1, cfg.a)) - weekXp(n, trainShare(s, cfg.a))) * (it.e.m || 1) * 100) / 100;   // Zufallsfaktor des Eintrags
      day[d] = c1; s = s1;
    }
    const old = txOf(it.e, nid);
    if (Math.abs(gain - old) >= 0.01) { n.xp = Math.max(0, (n.xp || 0) + gain - old); setTrainPart(it.e, nid, gain); touched.add(it.k); }
  }
  return touched;
}
function resyncTrain(nids, times) {
  const touched = new Set(), weeks = new Set(times.map(weekStart));
  for (const nid of new Set(nids)) for (const ws of weeks) syncTrainWeek(nid, ws).forEach(k => touched.add(k));
  touched.forEach(saveLog);
  return touched;
}
/* Alle Wochen neu, in denen eine Aufgabe eingetragen wurde (nach Änderung ihrer Verknüpfungen) */
function resyncTrainTask(taskId, extraNids) {
  const t = S.tasks[taskId], nids = new Set([...(extraNids || []), ...(t?.links || []).filter(l => l.sf > 0).map(l => l.node)]), times = [];
  for (const k in LOGS) for (const e of LOGS[k]) if (e.k === "task" && e.task === taskId) { times.push(e.t); (e.tx || []).forEach(p => nids.add(p[0])); }
  return resyncTrain([...nids], times);
}
/* Alle Wochen eines Skills neu (nach Änderung von Trainingsreiz, Volumenbedarf oder Verfall) */
function resyncTrainNode(nid) {
  const times = [];
  for (const k in LOGS) for (const e of LOGS[k]) if (e.k === "task" && (sfOf(S.tasks[e.task], nid) > 0 || txOf(e, nid))) times.push(e.t);
  return resyncTrain([nid], times);
}

/* Stand der laufenden Woche bis „time“ (für Vorschau und Skill-Seite) */
function trainWeekState(nid, time) {
  const n = S.nodes[nid], cfg = trainCfg(n), ws = weekStart(time), list = [];
  for (const k in LOGS) for (const e of LOGS[k]) if (e.k === "task" && e.t >= ws && e.t <= time) { const sf = sfOf(S.tasks[e.task], nid); if (sf > 0) list.push([e, sf]); }
  list.sort((a, b) => a[0].t - b[0].t);
  let s = 0, sets = 0; const day = {};
  for (const [e, sf] of list) { const d = dayStart(e.t), c0 = day[d] || 0, c1 = c0 + e.a * sf; s += sessionValue(c1, cfg.w) - sessionValue(c0, cfg.w); day[d] = c1; sets += e.a * sf; }
  return { s, sets, days: Object.keys(day).length, today: day[dayStart(time)] || 0, g: trainShare(s, cfg.a), cfg };
}
/* XP, die ein neuer Eintrag jetzt bringen würde: [[Skill, XP], …] */
function trainPreview(t, amount, time) {
  time = time || Date.now(); const out = [];
  for (const nid of new Set((t.links || []).filter(isTrainLink).map(l => l.node))) {
    const n = S.nodes[nid], st = trainWeekState(nid, time), c1 = st.today + amount * sfOf(t, nid);
    const s1 = st.s + sessionValue(c1, st.cfg.w) - sessionValue(st.today, st.cfg.w);
    const g = Math.round((weekXp(n, trainShare(s1, st.cfg.a)) - weekXp(n, trainShare(st.s, st.cfg.a))) * 100) / 100;
    if (g) out.push([nid, g]);
  }
  return out;
}
let trainPrevCache = { ver: -1, m: {} };
function trainPreviewSum(t, amount) {
  if (!(t.links || []).some(isTrainLink)) return 0;
  if (trainPrevCache.ver !== ver) trainPrevCache = { ver, m: {} };
  const key = t.id + "|" + amount;
  if (!(key in trainPrevCache.m)) trainPrevCache.m[key] = sumX(trainPreview(t, amount));
  return trainPrevCache.m[key];
}

/* Beispiel-Tabelle für den Skill-Editor */
function trainExampleHtml(n) {
  const c = trainCfg(n), rows = [[1, 1], [2, 2], [2, 3], [3, 3], [4, 3]];
  return rows.map(([d, k]) => { const g = trainShare(d * sessionValue(k, c.w), c.a); return `${d}×${k}: <b class="num">${pct(g)}</b> → Level ${Math.round(trainLevel(n, g))}`; }).join(" · ");
}
function updateTrainHint() {
  const el = $("#ne-train-hint"); if (!el) return;
  if (!$("#ne-train")?.checked) { el.textContent = "Aus: Verknüpfte Aufgaben geben feste XP pro Einheit."; return; }
  const pseudo = { id: "_", train: { preset: $("#ne-tpre").value, vol: +$("#ne-tvol").value || 1 }, decay: sheetCtx?.id ? S.nodes[sheetCtx.id]?.decay : null };
  el.innerHTML = `Harte Sätze pro Woche (Einheiten × Sätze), auf Dauer: ${trainExampleHtml(pseudo)}<br>${volExplainHtml(pseudo.train.preset)}`;
}

/* Aufgaben mit Einheit „Sätze“ erkennen (auch für Gesundheit › Training und Abzeichen) */
const SET_UNIT_RX = /s(ä|ae)tz|satz|\bsets?\b/i;

/* Skill-Seite: Stand der Woche */
function trainBoxHtml(n) {
  const st = trainWeekState(n.id, Date.now());
  const next = (() => { const c1 = st.today + 1, s1 = st.s + sessionValue(c1, st.cfg.w) - sessionValue(st.today, st.cfg.w); return weekXp(n, trainShare(s1, st.cfg.a)) - weekXp(n, st.g); })();
  return `<div><div class="small muted num">Trainingsreiz diese Woche: <b>${pct(st.g)}</b> · ${fmtAmt(st.sets)} Sätze an ${st.days} ${st.days === 1 ? "Tag" : "Tagen"} → auf Dauer Level ${Math.round(trainLevel(n, st.g))}</div>${bar(st.g, "thin xp")}<div class="small muted num" style="margin-top:4px">Nächster harter Satz heute: +${fmt(next)} XP</div></div>`;
}

/* ========== Zughilfe (3.86, Pauls Wunsch: Ellenbogen-Entzündung, mit Zughilfe schmerzfrei) ==========
   Sätze und Muskelreiz zählen immer voll. Nur der Maximalkraft-Messwert wird gewichtet, je nachdem wie stark der Griff die Übung begrenzt:
   Hex Bar Kreuzheben ×0,95 · Klimmzüge ×0,97 · Farmers Walk: Griff ist der Kern – mit Zughilfe kein Messwert. Kniebeugen, Dips, Überkopf: kein Griff-Limit.
   Schalter bleibt je Übung eingestellt (S.strap[id]), bis er wieder ausgeschaltet wird. */
const STRAP_F = { "111": 0.95, "115": 0.97, "112": 0, "113": 0.97 };
/* 3.88 (Pauls Regel): Hex-Bar-Kniebeugen mit Zughilfe zählen voll, solange das Gewicht nicht über dem liegt, was du beim Kreuzheben ohne
   Zughilfe gehalten hast (bester Wert der letzten 12 Monate) – dann hilft die Zughilfe realistisch nicht. Darüber ×0,97. */
const STRAP_GRIP = { "113": "111" };
function strapGripRef(id) {
  const src = STRAP_GRIP[id], n = src && S.nodes[src]; if (!n) return 0;
  const st = new Set(); for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "wert" && e.node === src && e.strap) st.add(e.t);
  let b = 0; const from = Date.now() - 365 * DAY; for (const [t, v] of n.hist || []) if (t >= from && !st.has(t)) b = Math.max(b, +(Array.isArray(v) ? v[0] : v) || 0); return b;
}
const strapOn = id => !!(S && S.strap && S.strap[id]);
function strapHtml(id) {
  if (STRAP_F[id] == null) return "";
  const on = strapOn(id), f = STRAP_F[id];
  const hint = !on ? `<span class="erk small muted">Mit Zughilfe? Antippen – Sätze zählen trotzdem voll.</span>`
    : f === 0 ? `<span class="small" style="color:var(--warn)">Farmers Walk prüft den Griff – mit Zughilfe gibt es keinen Messwert. Trag die Sätze trotzdem als harte Sätze ein; gemessen wird ohne Zughilfe.</span>`
    : STRAP_GRIP[id] ? `<span class="erk small">Zughilfe an: Bis <b>${fmtAmt(strapGripRef(id))} kg</b> (dein Kreuzheben ohne Zughilfe, 12 Monate) zählt der Messwert voll – da hilft die Zughilfe nicht wirklich. Darüber ×${String(f).replace(".", ",")}.</span>`
    : `<span class="small">Zughilfe an: Der Messwert zählt ×${String(f).replace(".", ",")} (z. B. 120 kg → ${fmtAmt(Math.round(120 * f * 10) / 10)} kg). Sätze zählen voll.</span>`;
  const best = strapBestFree(id);
  return `<div style="display:grid;gap:6px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button type="button" class="btn${on ? " primary" : ""}" style="width:auto;padding:6px 12px;font-size:14px;flex:none" data-act="strap" data-id="${esc(id)}" aria-pressed="${on}">🪢 Zughilfe${on ? " an" : ""}</button>${hint}</div>${best}</div>`;
}
/* Ziel für die Zeit nach der Entzündung: bester Wert ohne Zughilfe gegenüber dem besten mit (Rohwert) */
function strapBestFree(id) {
  let free = 0, raw = 0; const st = new Set(); for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "wert" && e.node === id && e.strap) { raw = Math.max(raw, +e.raw || 0); st.add(e.t); }
  for (const [t, v] of (S.nodes[id] && S.nodes[id].hist) || []) if (!st.has(t)) free = Math.max(free, +(Array.isArray(v) ? v[0] : v) || 0);   // Messungen ohne Zughilfe (auch ältere ohne Eintrag)
  return raw > free && STRAP_F[id] > 0 ? `<span class="small muted">Ohne Zughilfe: noch ${fmtAmt(Math.round((raw - free) * 10) / 10)} kg bis zu deinem Zughilfe-Bestwert (${fmtAmt(raw)} kg).</span>` : "";
}
/* Wert für den Messwert; null = nicht eintragbar */
function strapValue(id, v) { if (!strapOn(id) || STRAP_F[id] == null) return { v }; let f = STRAP_F[id]; if (!f) return null;
  if (STRAP_GRIP[id] && v <= strapGripRef(id) + 1e-9) f = 1;   // Griff hält das ohnehin
  return { v: Math.round(v * f * 10) / 10, extra: { strap: f, raw: v } }; }
document.addEventListener("click", ev => { const b = ev.target.closest('[data-act="strap"]'); if (!b || !S) return; S.strap = S.strap || {}; S.strap[b.dataset.id] = !S.strap[b.dataset.id]; saveState(); render(); });

/* ========== Kraft-Messwerte zählen als harte Sätze (3.87, Pauls Wunsch: Sätze für Messwerte werden nicht extra eingetragen) ==========
   Jede Messung eines Kraft-Messwerts ist ein Versuch nahe am Maximum: ab 90 % des bisherigen Stands = 1 harter Satz, 85–89 % = ½, darunter 0
   (bei 95 % des 1RM sind 2–4 Wdh. möglich, bei 90 % 3–6, bei 85 % 5–9). Gruppe = Hauptgruppe des Messwerts (Kreuzheben → Heben …).
   Zählt für Kraft-Erhalt, Ladung der Kraft-Fähigkeiten, Training (Wochendosis) und Lymphe (Harte Sätze). */
const KRAFT_SET_GROUP = { "111": "heben", "113": "beine", "115": "ziehen", "5ec37f29": "druecken", "114": "druecken", "112": "tragen" };
function kraftSetVal(e) {
  if (!e || e.k !== "wert" || !KRAFT_SET_GROUP[e.node] || e.his) return 0;
  const to = +e.to, fr = +e.from; if (!(to > 0)) return 0; if (!(fr > 0)) return 1;
  const q = to / fr; return q >= 0.9 - 1e-9 ? 1 : q >= 0.85 - 1e-9 ? 0.5 : 0;
}
/* [t, Sätze, Gruppe] aller Messungen (Cache je Datenstand) */
let kraftSetMem = { v: -1 };
function kraftSetList() {
  if (kraftSetMem.v === ver && kraftSetMem.S === S) return kraftSetMem.a;
  const a = []; for (const mk in LOGS) for (const e of LOGS[mk]) { const v = kraftSetVal(e); if (v > 0) a.push([e.t, v, KRAFT_SET_GROUP[e.node]]); }
  kraftSetMem = { v: ver, S, a }; return a;
}
const kraftSetsIn = (from, to) => kraftSetList().reduce((s, [t, v]) => t >= from && t <= to ? s + v : s, 0);
