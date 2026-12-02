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

/* ===== Einrichtungs-Assistent: Trainingsreiz für Muskel-Skills ===== */
const SET_UNIT_RX = /s(ä|ae)tz|satz|\bsets?\b/i;
function trainCandidates() {
  const bas = new Set(Object.values(S.tasks).filter(t => t.basis || (t.basis !== false && BASIS_RX.test(t.name || ""))).map(t => t.id));
  const ids = new Set(S.basis?.skills || []);
  for (const n of Object.values(S.nodes)) if (n.train) ids.add(n.id);
  for (const t of Object.values(S.tasks)) if (SET_UNIT_RX.test(t.unit || "")) for (const l of t.links || []) if (isXpLeafId(l.node)) ids.add(l.node);
  return { ids: [...ids].filter(isXpLeafId), bas };
}
/* Vorschlag Satzfaktor: Satz-Aufgaben zählen für ihren Haupt-Skill (größter Anteil) voll, für alle anderen halb */
function suggestSf(t, l, skillIds) {
  if (l.sf > 0) return String(l.sf);
  if (!SET_UNIT_RX.test(t.unit || "")) return "fix";
  const share = x => (+x.xp || 0) * (+x.units || 0);
  const max = Math.max(...(t.links || []).filter(x => skillIds.includes(x.node)).map(share));
  return share(l) >= max ? "1" : "0.5";
}
const suggestVol = n => /wade/i.test(n.name) ? 4 / 3 : /bizeps/i.test(n.name) ? 2 / 3 : 1;
function openTrainSetup() {
  const { ids, bas } = trainCandidates();
  let h = `${sheetHead("Trainingsreiz", "Einrichten")}
  <form data-form="trainsetup" style="display:grid;gap:16px">
    <p class="small muted" style="margin:0">Nur harte Sätze zählen. Pro Tag bringt der erste Satz am meisten, jeder weitere weniger; pro Woche flacht der Nutzen ab. Grundlagen (Schlaf, Ernährung) bleiben feste XP und halten den Skill bei Level ${S.basis?.target ?? 40}.</p>
    <div class="field"><label for="ts-pre">Modell für alle gewählten Skills</label><select class="input" id="ts-pre">${Object.entries(TRAIN_PRESETS).map(([k, p]) => `<option value="${k}">${k}: ${esc(p.label)}</option>`).join("")}</select></div>
    <p class="small muted" style="margin:0" id="ts-volhint">${volExplainHtml("A")}</p>`;
  if (!ids.length) h += `<p class="small muted">Keine passenden Skills gefunden. Aktiviere den Trainingsreiz einzeln im Skill-Editor.</p>`;
  const pre = nid => S.nodes[nid].train ? 2 : (S.basis?.skills || []).includes(nid) ? 1 : 0;   // gewählte zuerst
  for (const nid of ids.sort((a, b) => pre(b) - pre(a) || S.nodes[a].name.localeCompare(S.nodes[b].name))) {
    const n = S.nodes[nid], vol = n.train?.vol || suggestVol(n), on = n.train ? true : (S.basis?.skills || []).includes(nid);
    const rows = Object.values(S.tasks).filter(t => !bas.has(t.id)).flatMap(t => (t.links || []).filter(l => l.node === nid).map(l => [t, l]));
    h += `<section class="tsblock" style="display:grid;gap:4px"><label class="rsrow skill" style="border-top:0"><span class="nm" style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-ts="on" data-id="${esc(nid)}" ${on ? "checked" : ""}><span><b>${esc(n.name)}</b><span class="small muted">${rows.length} Übungen · ${(S.basis?.skills || []).includes(nid) ? "Grundlagen kalibriert" : "Grundlagen nicht kalibriert"}</span></span></span></label>
      <div class="field"><label>Volumenbedarf</label><select class="input" data-ts="vol" data-id="${esc(nid)}">${volOptions(vol)}</select></div>`;
    for (const [t, l] of rows) {
      const v = suggestSf(t, l, ids);
      h += `<div class="rsrow tsrow"><span class="nm"><b>${esc(t.name)}</b><span class="small muted">${esc(t.unit || "")}${l.xp ? ` · bisher ${fmtAmt(l.xp)} XP pro ${esc(t.unit || "Einheit")}` : ""}</span></span>
        <select class="input" data-ts="sf" data-task="${esc(t.id)}" data-id="${esc(nid)}" aria-label="Satzfaktor ${esc(t.name)}"><option value="1" ${v === "1" ? "selected" : ""}>1 Satz</option><option value="0.5" ${v === "0.5" ? "selected" : ""}>½ Satz</option><option value="fix" ${v === "fix" ? "selected" : ""}>fest</option></select></div>`;
    }
    h += `</section>`;
  }
  h += `<p class="small muted" style="margin:0">„1 Satz“: Hauptübung für diesen Muskel. „½ Satz“: mitbeteiligt. „fest“: zählt wie bisher mit XP pro Einheit (z. B. Klettern in Minuten).</p>
    <button class="btn primary" type="submit">Übernehmen</button></form>`;
  openSheet(h, { kind: "trainsetup" });
}
function saveTrainSetup() {
  const pre = $("#ts-pre").value; let on = 0; const changed = new Set(), tasks = new Set();
  document.querySelectorAll('[data-ts="on"]').forEach(cb => {
    const n = S.nodes[cb.dataset.id]; if (!n) return;
    const vol = +document.querySelector(`[data-ts="vol"][data-id="${cb.dataset.id}"]`)?.value || 1;
    if (cb.checked) { n.train = { preset: pre, vol }; on++; } else delete n.train;
    changed.add(n.id);
  });
  document.querySelectorAll('[data-ts="sf"]').forEach(sel => {
    const t = S.tasks[sel.dataset.task]; if (!t) return;
    const skillOn = document.querySelector(`[data-ts="on"][data-id="${sel.dataset.id}"]`)?.checked;
    for (const l of t.links) if (l.node === sel.dataset.id) {
      // Skill ohne Trainingsreiz: Satzfaktor entfernen, die bisherigen festen XP gelten wieder
      if (!skillOn || sel.value === "fix") { if (l.sf) { delete l.sf; tasks.add(t.id); } }
      else { const v = +sel.value; if (l.sf !== v) { l.sf = v; tasks.add(t.id); } }
    }
  });
  changed.forEach(resyncTrainNode);
  tasks.forEach(id => resyncTrainTask(id));
  saveState(); closeSheet(); render();
  toast(`Trainingsreiz aktiv für ${on} ${on === 1 ? "Skill" : "Skills"}.`);
}

/* Skill-Seite: Stand der Woche */
function trainBoxHtml(n) {
  const st = trainWeekState(n.id, Date.now());
  const next = (() => { const c1 = st.today + 1, s1 = st.s + sessionValue(c1, st.cfg.w) - sessionValue(st.today, st.cfg.w); return weekXp(n, trainShare(s1, st.cfg.a)) - weekXp(n, st.g); })();
  return `<div><div class="small muted num">Trainingsreiz diese Woche: <b>${pct(st.g)}</b> · ${fmtAmt(st.sets)} Sätze an ${st.days} ${st.days === 1 ? "Tag" : "Tagen"} → auf Dauer Level ${Math.round(trainLevel(n, st.g))}</div>${bar(st.g, "thin xp")}<div class="small muted num" style="margin-top:4px">Nächster harter Satz heute: +${fmt(next)} XP</div></div>`;
}
