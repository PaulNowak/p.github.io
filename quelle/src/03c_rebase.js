/* ========== Rückwirkende Neubewertung ==========
   Ändert man an einer Aufgabe die Verteilung (Anteil %, Einheiten bis voll, Skills) oder „Bisher erledigt“,
   wird die Differenz rückwirkend auf die Skills übertragen: alter Beitrag raus, neuer Beitrag rein.
   Beitrag einer Aufgabe = Startmenge × XP pro Einheit + jeder Verlaufseintrag × XP pro Einheit.
   Verlaufseinträge werden auf die neuen Werte umgeschrieben, damit „Rückgängig“ danach stimmt. */
const isXpLeafId = nid => { const n = S.nodes[nid]; return !!n && !(model().kids[nid] || []).length && (n.kind || "xp") === "xp"; };
const taskEntries = taskId => { const out = []; for (const k in LOGS) for (const e of LOGS[k]) if (e.k === "task" && e.task === taskId) out.push(e); return out; };
const xpByNode = links => { const m = {}; for (const l of links || []) if (l.node && !(l.sf > 0)) m[l.node] = (m[l.node] || 0) + (+l.xp || 0); return m; };   // ohne Satzfaktor-Verknüpfungen

/* XP-Änderung je Skill, wenn eine Aufgabe von (alte Links, alte Menge) auf (neue Links, neue Menge) wechselt */
function rebaseDelta(taskId, oldLinks, oldCount, newLinks, newCount) {
  const ents = taskEntries(taskId), logged = ents.reduce((s, e) => s + e.a, 0);
  const oldBase = Math.max(0, (+oldCount || 0) - logged), newBase = Math.max(0, (+newCount || 0) - logged);
  const ox = xpByNode(oldLinks), nx = xpByNode(newLinks), d = {};
  const add = (n, v) => { if (isXpLeafId(n)) d[n] = (d[n] || 0) + v; };
  for (const n in ox) add(n, -oldBase * ox[n]);
  for (const n in nx) add(n, newBase * nx[n]);
  for (const e of ents) {
    const got = {}; for (const [n, g] of e.x || []) got[n] = (got[n] || 0) + g; for (const [n, g] of e.tx || []) got[n] = (got[n] || 0) - g;   // Trainingsanteil nicht neu bewerten
    for (const n of new Set([...Object.keys(got), ...Object.keys(nx)])) add(n, e.a * (nx[n] || 0) * (e.m || 1) - (got[n] || 0));   // Zufallsfaktor des Eintrags bleibt
  }
  for (const n in d) { d[n] = Math.round(d[n] * 100) / 100; if (Math.abs(d[n]) < 0.01) delete d[n]; }
  return d;
}
/* Änderung anwenden: Skill-XP anpassen, Verlauf umschreiben, Boni neu rechnen */
function applyRebase(taskId, delta) {
  for (const [n, v] of Object.entries(delta)) S.nodes[n].xp = Math.max(0, (S.nodes[n].xp || 0) + v);
  const nx = xpByNode(S.tasks[taskId].links), touched = new Set();
  for (const k in LOGS) for (const e of LOGS[k]) if (e.k === "task" && e.task === taskId) {
    const fixed = {}; for (const [n, x] of Object.entries(nx)) if (isXpLeafId(n)) fixed[n] = Math.round(e.a * x * (e.m || 1) * 100) / 100;
    for (const [n, g] of e.tx || []) fixed[n] = Math.round(((fixed[n] || 0) + g) * 100) / 100;   // Trainingsanteil bleibt
    e.x = Object.entries(fixed).filter(p => p[1]);
    touched.add(k);
  }
  recalcBonuses(touched);
  touched.forEach(saveLog);
}
/* Boni an die aktuellen Verknüpfungen anpassen */
function recalcBonuses(touched) {
  for (const k in LOGS) for (const e of LOGS[k]) {
    if (e.k !== "bonus") continue;
    let x;
    if (e.kind === "daily") { const t = S.tasks[e.task]; if (!t) continue; const g = e.target ?? dailyTarget(t, e.day) ?? 0; x = linkParts(t, g, e.pct / 100); }
    else { const agg = {}; for (const t of dailiesOn(e.day)) for (const [n, g] of linkParts(t, dailyTarget(t, e.day), e.pct / 100)) agg[n] = Math.round(((agg[n] || 0) + g) * 100) / 100; x = Object.entries(agg); }
    const old = {}; for (const [n, g] of e.x || []) old[n] = (old[n] || 0) + g;
    const neu = {}; for (const [n, g] of x) neu[n] = (neu[n] || 0) + g;
    let ch = false;
    for (const n of new Set([...Object.keys(old), ...Object.keys(neu)])) { const v = (neu[n] || 0) - (old[n] || 0); if (Math.abs(v) >= 0.01 && S.nodes[n]) { S.nodes[n].xp = Math.max(0, (S.nodes[n].xp || 0) + v); ch = true; } }
    if (ch) { e.x = x; touched && touched.add(k); }
  }
}
/* Vorschau im Aufgaben-Editor */
function rebasePreviewHtml(d) {
  const ks = Object.keys(d); if (!ks.length) return "Keine rückwirkende Änderung.";
  return "Rückwirkend: " + ks.map(n => { const x0 = S.nodes[n].xp || 0, x1 = Math.max(0, x0 + d[n]), l0 = Math.floor(levelForXp(x0)), l1 = Math.floor(levelForXp(x1));
    return `${esc(S.nodes[n].name)} <b class="num" style="color:${d[n] < 0 ? "#E5493D" : "var(--gold)"}">${d[n] > 0 ? "+" : "−"}${fmt(Math.abs(d[n]))} XP</b>${l0 !== l1 ? ` (Level ${l0} → ${l1})` : ""}`; }).join(" · ");
}
function updateRebaseHint() {
  const el = $("#te-rebase-hint"); if (!el || !sheetCtx || !sheetCtx.id) return;
  const t = S.tasks[sheetCtx.id], cnt = parseNum($("#te-count")?.value);
  const d = rebaseDelta(t.id, t.links, t.count, readLinks().filter(l => l.node && l.xp > 0), cnt >= 0 ? cnt : 0);
  el.innerHTML = rebasePreviewHtml(d);
}
