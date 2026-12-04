/* ========== Neustart-Assistent ==========
   Alle Skill-Level und Messwerte auf einer Seite einstellen, Zähler zurücksetzen, Verfall ab heute.
   Grundlagen-Kalibrierung: Für Skills, die von Grundlagen-Aufgaben (Schlaf, Kalorien, Eiweiß …) gespeist werden,
   wird ein prozentualer Verfall gesetzt, sodass die Grundlagen allein den Skill bei einem Ziel-Level halten.
   Gleichgewicht bei prozentualem Verfall siehe basisRate. */
const BASIS_RX = /schlaf|kalorien|eiwei|protein|essen nach training/i;
const BASIS_DEFAULTS = [[/schlaf/i, 7.5], [/kalorien/i, 2800], [/eiwei|protein/i, 150], [/essen nach training/i, 0.5]];
const isBasisCandidate = t => t.basis === true || (t.basis !== false && BASIS_RX.test(t.name || ""));

/* Typische Menge pro Tag: gespeicherte Angabe, sonst Dailies-Plan (Woche ÷ 7), sonst letzte 4 Wochen, sonst Vorschlag */
function basisPerDay(t) {
  if (S.basis && S.basis.perDay && S.basis.perDay[t.id] != null) return S.basis.perDay[t.id];
  if (t.daily) { const sum = Object.values(t.daily).reduce((s, v) => s + (+v || 0), 0); if (sum > 0) return Math.round(sum / 7 * 100) / 100; }
  const since = Date.now() - 28 * DAY; let a = 0;
  for (const k in LOGS) for (const e of LOGS[k]) if (e.k === "task" && e.task === t.id && e.t >= since) a += e.a;
  if (a > 0) return Math.round(a / 28 * 100) / 100;
  for (const [rx, v] of BASIS_DEFAULTS) if (rx.test(t.name)) return v;
  return t.step || 1;
}

/* Zufluss pro Monat je Skill aus den gewählten Grundlagen */
function basisInflow(sel) {
  const out = {};
  for (const [tid, perDay] of Object.entries(sel)) {
    const t = S.tasks[tid]; if (!t) continue;
    for (const l of t.links || []) { const n = S.nodes[l.node]; if (!n || !isXpLeaf(n)) continue; out[l.node] = (out[l.node] || 0) + (+l.xp || 0) * perDay * MONTH_DAYS; }
  }
  return out;
}
/* Anteil der Grundlagen am Skill (Summe ihrer „Anteil %“, z. B. Schlaf 15 % + Kalorien 10 % + Eiweiß 9 %) */
function basisShare(nid, sel) {
  let b = 0;
  for (const t of Object.values(S.tasks)) if (sel[t.id] != null) for (const l of t.links || []) if (l.node === nid) b += (+l.xp || 0) * (+l.units || 0) / MAX_XP;
  return b;
}
/* Der Verfall läuft täglich als (1 − r)^(Tage/Monat), der Zufluss täglich gleichmäßig.
   Gleichgewicht: XP = Zufluss ÷ (−ln(1 − r))  →  r = 1 − e^(−Zufluss ÷ XP(Ziel)) */
const basisRate = (inflow, target) => clamp(1 - Math.exp(-inflow / Math.max(1, xpForLevel(target))), 0.005, 0.6);

/* Sammelt alle einstellbaren Blätter in Baum-Reihenfolge (nach Gewicht) mit Pfad */
function restartLeaves() {
  const m = model(), out = [];
  (function rec(p, path) {
    for (const n of m.kids[p] || []) {
      const kids = m.kids[n.id] || [];
      if (kids.length) rec(n.id, path.concat(n.name));
      else if (!isContainer(n) && ((n.kind || "xp") === "xp" || n.kind === "wert")) out.push({ n, path });
    }
  })(null, []);
  return out;
}

function openRestart() {
  const m = model(), leaves = restartLeaves(), target = S.basis?.target ?? 40;
  let h = `${sheetHead("Neustart", "Daten")}
  <form data-form="restart" style="display:grid;gap:18px">
    <p class="small muted" style="margin:0">Stell hier einmal alle Level ein und starte ab heute neu. Speichere vorher ein Backup. Nicht veränderte Felder bleiben exakt wie sie sind.</p>
    <button type="button" class="btn" data-act="export">Vorher Backup speichern</button>
    <section style="display:grid;gap:4px"><h3>1. Level einstellen</h3>`;
  let root = null;
  for (const { n, path } of leaves) {
    if (path[0] !== root) { root = path[0]; h += `<div class="eyebrow" style="margin-top:12px">${esc(root || "Ohne Attribut")}</div>`; }
    const sub = path.slice(1).join(" › ");
    if (n.kind === "wert") {
      const v = n.cur == null || n.cur === "" ? "" : fmtAmt(n.cur);
      h += `<div class="rsrow"><span class="nm"><b>${esc(n.name)}</b><span class="small muted">${sub ? esc(sub) + " · " : ""}Messwert, Referenz ${fmtAmt(refOf(n))} → Ziel ${fmtAmt(goalOf(n))} ${esc(n.unit || "")}</span></span>
        <input class="input num" inputmode="decimal" data-rs="cur" data-id="${esc(n.id)}" data-orig="${esc(v)}" value="${esc(v)}" aria-label="${esc(n.name)} aktueller Wert" placeholder="${esc(n.unit || "Wert")}"></div>`;
    } else {
      const L = Math.round(m.info[n.id].level);
      h += `<div class="rsrow"><span class="nm"><b>${esc(n.name)}</b>${sub ? `<span class="small muted">${esc(sub)}</span>` : ""}</span>
        <input class="input num" inputmode="decimal" data-rs="lvl" data-id="${esc(n.id)}" data-orig="${L}" value="${L}" aria-label="${esc(n.name)} Level"></div>`;
    }
  }
  h += `</section>
    <section style="display:grid;gap:8px"><h3>2. Grundlagen</h3>
      <p class="small muted" style="margin:0">Schlaf und Ernährung erhalten eine Grundmuskulatur, aber nicht mehr. Für jeden gewählten Skill wird ein prozentualer Verfall gesetzt, sodass deine Grundlagen allein ihn beim Ziel-Level halten. Training bringt ihn darüber, ohne Training sinkt er langsam auf dieses Level zurück.</p>
      <div class="field"><label for="rs-target">Ziel-Level nur mit Grundlagen</label><input class="input num" id="rs-target" data-rs="target" inputmode="decimal" value="${target}"></div>
      <div class="lbl">Grundlagen-Aufgaben und typische Menge pro Tag</div>`;
  const cands = Object.values(S.tasks).filter(t => isBasisCandidate(t) && (t.links || []).length).sort((a, b) => a.name.localeCompare(b.name));
  if (!cands.length) h += `<p class="small muted" style="margin:0">Keine Aufgaben wie Schlafen, Kalorien oder Eiweiß gefunden.</p>`;
  for (const t of cands) {
    const on = S.basis?.perDay ? S.basis.perDay[t.id] != null : true;
    h += `<div class="rsrow basis"><label class="nm" style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-rs="btask" data-id="${esc(t.id)}" ${on ? "checked" : ""}><span><b>${esc(t.name)}</b><span class="small muted">${esc(t.unit || "Einheiten")} pro Tag</span></span></label>
      <input class="input num" inputmode="decimal" data-rs="bamt" data-id="${esc(t.id)}" value="${fmtAmt(basisPerDay(t))}" aria-label="${esc(t.name)} pro Tag"></div>`;
  }
  h += `<div class="lbl" style="margin-top:6px">Skills mit Grundlagen-Verfall</div><div id="rs-skills"></div></section>
    <section style="display:grid;gap:10px"><h3>3. Neustart</h3>
      <label class="switch"><span><b>Wiederkehrende Zähler auf 0</b><br><span class="small muted">„Bisher erledigt“ beginnt neu. Meilensteine (Aufgaben mit Limit) bleiben erledigt.</span></span><input type="checkbox" id="rs-counts" checked></label>
      <label class="switch"><span><b>Verlauf leeren</b><br><span class="small muted">Alle bisherigen Einträge und Boni werden gelöscht. XP und Level bleiben so, wie du sie oben einstellst.</span></span><input type="checkbox" id="rs-log"></label>
      <p class="small muted" style="margin:0">Der Verfall zählt ab heute. Lücken vor dem Neustart ziehen nichts mehr ab.</p>
      <button class="btn primary" type="submit">Neustart durchführen</button>
    </section>
  </form>`;
  openSheet(h, { kind: "restart" });
  updateRestartPreview(true);
}

/* Liest die Grundlagen-Auswahl aus dem Formular */
function readBasisSel() {
  const sel = {};
  document.querySelectorAll('[data-rs="btask"]').forEach(cb => { if (!cb.checked) return; const amt = parseNum(document.querySelector(`[data-rs="bamt"][data-id="${cb.dataset.id}"]`)?.value); if (amt > 0) sel[cb.dataset.id] = amt; });
  return sel;
}
/* Skill-Liste mit neuer Verfallsrate neu zeichnen; Häkchen der Nutzerin/des Nutzers bleiben erhalten */
function updateRestartPreview(first) {
  const box = $("#rs-skills"); if (!box) return;
  const prev = {}; box.querySelectorAll('[data-rs="bskill"]').forEach(cb => { prev[cb.dataset.id] = cb.checked; });
  const sel = readBasisSel(), inflow = basisInflow(sel), target = clamp(parseNum($("#rs-target")?.value) || 0, 1, 100);
  const ids = Object.keys(inflow).sort((a, b) => basisShare(b, sel) - basisShare(a, sel) || S.nodes[a].name.localeCompare(S.nodes[b].name));
  if (!ids.length) { box.innerHTML = `<p class="small muted" style="margin:0">Wähle oben mindestens eine Grundlagen-Aufgabe mit Menge.</p>`; return; }
  box.innerHTML = ids.map(id => {
    const n = S.nodes[id], share = basisShare(id, sel), r = basisRate(inflow[id], target);
    const saved = S.basis?.skills ? S.basis.skills.includes(id) : null;
    const on = id in prev ? prev[id] : saved != null ? saved : share >= 0.3;
    const old = n.decay && n.decay.rate > 0 ? `bisher ${fmt1(n.decay.rate * 100)} % ${n.decay.mode === "rel" ? "vom Stand" : "fest"}` : "bisher kein Verfall";
    return `<label class="rsrow skill"><span class="nm" style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-rs="bskill" data-id="${esc(id)}" ${on ? "checked" : ""}><span><b>${esc(n.name)}</b><span class="small muted">Grundlagen-Anteil ${pct(share)} · ${fmt(inflow[id])} XP/Monat · ${old}</span></span></span><b class="num" style="text-align:right">${fmt1(r * 100)} %</b></label>`;
  }).join("") + `<p class="small muted" style="margin:6px 0 0">Neuer Verfall pro Monat, prozentual vom aktuellen Stand.</p>`;
}

function saveRestartForm() {
  const now = Date.now(), m = model();
  let lv = 0, cur = 0, dec = 0, cnt = 0;
  // 1. Level
  document.querySelectorAll('[data-rs="lvl"]').forEach(inp => {
    if (inp.value.trim() === inp.dataset.orig) return;
    const v = parseNum(inp.value), n = S.nodes[inp.dataset.id];
    if (!n || !isFinite(v) || v < 0) return;
    n.xp = Math.round(xpForLevel(Math.min(v, 150)) * 100) / 100; lv++;
  });
  document.querySelectorAll('[data-rs="cur"]').forEach(inp => {
    if (inp.value.trim() === inp.dataset.orig) return;
    const v = parseNum(inp.value), n = S.nodes[inp.dataset.id];
    if (!n || !isFinite(v)) return;
    n.cur = v; n.hist = (n.hist || []).concat([[now, v]]); cur++;
  });
  // 2. Grundlagen
  const sel = readBasisSel(), inflow = basisInflow(sel), target = clamp(parseNum($("#rs-target")?.value) || 40, 1, 100), skills = [];
  document.querySelectorAll('[data-rs="bskill"]').forEach(cb => {
    if (!cb.checked || !inflow[cb.dataset.id]) return;
    const n = S.nodes[cb.dataset.id]; n.decay = { rate: Math.round(basisRate(inflow[n.id], target) * 10000) / 10000, mode: "rel" }; skills.push(n.id); dec++;
    if (n.train) resyncTrainNode(n.id);   // Trainings-XP hängen am Verfall
  });
  document.querySelectorAll('[data-rs="btask"]').forEach(cb => { const t = S.tasks[cb.dataset.id]; if (t) t.basis = cb.checked; });
  S.basis = { target, perDay: sel, skills };
  // 3. Neustart
  for (const t of Object.values(S.tasks)) {
    t.synced = true;   // kein späterer Abgleich mit den alten Startdaten
    if ($("#rs-counts")?.checked && !t.limit && t.count) { t.count = 0; cnt++; }
  }
  if ($("#rs-log")?.checked) { carryRewards(); for (const k of Object.keys(LOGS)) { delete LOGS[k]; store.del(KEY_LOG + k); } touch(); }
  S.decayAt = now; S.restartAt = now;
  saveState(); closeSheet(); render();
  toast([`Neustart erledigt.`, lv + cur ? `${lv + cur} ${lv + cur === 1 ? "Wert" : "Werte"} eingestellt.` : "", dec ? `${dec} Skills mit Grundlagen-Verfall.` : "", cnt ? `${cnt} Zähler auf 0.` : ""].filter(Boolean).join(" "));
}
