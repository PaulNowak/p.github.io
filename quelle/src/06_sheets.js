/* ========== Sheets (Dialoge) ========== */
let sheetCtx = null;
/* 3.51 (Pauls Wunsch): Blätter, die aus einem anderen Blatt heraus geöffnet werden, führen beim Schließen dorthin zurück
   (z. B. Fähigkeit → Vergleich, Aufgabe → Bereich wie Gästebad). Rückkehr-fähige Blätter geben ctx.key und ctx.re (Neu-Öffnen) an. */
let sheetHist = [], sheetClick = false;
document.addEventListener("click", e => { sheetClick = !!(e.target.closest && e.target.closest("#scrim")); setTimeout(() => { sheetClick = false; }, 0); }, true);
function openSheet(html, ctx) {
  ctx = ctx || {};
  const prev = sheetCtx, top = sheetHist[sheetHist.length - 1];
  if (ctx.key && top && top.key === ctx.key) sheetHist.pop();   // zurück beim Elternblatt
  else if (sheetClick && prev && prev.re && prev.key !== ctx.key) sheetHist.push({ key: prev.key, re: prev.re, y: $(".sheet")?.scrollTop || 0 });
  else if (!sheetClick && !(prev && prev.key && prev.key === ctx.key)) sheetHist = [];   // von außen geöffnet: neuer Verlauf
  const s0 = $("#scrim"); if (s0) s0.remove();
  sheetCtx = ctx;
  const sc = document.createElement("div");
  sc.className = "scrim"; sc.id = "scrim";
  sc.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  sc.addEventListener("click", e => { if (e.target === sc) sheetBack(); });
  document.body.appendChild(sc);
  const f = sc.querySelector("[autofocus]"); if (f) setTimeout(() => f.focus(), 50);
}
function closeSheet() { const s = $("#scrim"); if (s) s.remove(); sheetCtx = null; sheetHist = []; }
/* Schließen durch den Nutzer: zum Elternblatt zurück, sonst ganz schließen */
function sheetBack() { const h = sheetHist.pop(); if (!h) return closeSheet(); const keep = sheetHist; sheetClick = false; h.re(); sheetHist = keep; const s = $(".sheet"); if (s && h.y) s.scrollTop = h.y; }
const sheetHead = (title, eyebrow) => `<div class="sheet-head"><div style="min-width:0">${eyebrow ? `<div class="eyebrow">${esc(eyebrow)}</div>` : ""}<h2>${esc(title)}</h2></div><button class="iconbtn" data-act="close" aria-label="Schließen">${ICON.x}</button></div>`;
const nodeOptions = (sel, filter) => { const m = model(), out = []; (function rec(p, d) { for (const n of m.kids[p] || []) { if (!filter || filter(n)) out.push(`<option value="${esc(n.id)}"${n.id === sel ? " selected" : ""}>${"  ".repeat(d)}${d ? "└ " : ""}${esc(n.name)}</option>`); rec(n.id, d + 1); } })(null, 0); return out.join(""); };
const isXpLeaf = n => !(model().kids[n.id] || []).length && (n.kind || "xp") === "xp";

/* Verlaufseintrag ändern */
function openEntrySheet(id) {
  const e = allEntries().find(x => x.id === id); if (!e || e.k === "bonus") return;
  const what = e.k === "wert" ? `<div class="small muted">Messwert ${fmtAmt(e.from)} → ${fmtAmt(e.to)} ${esc(e.unit || "")}</div>`
    : e.k === "task" ? `<div class="field"><span class="lbl">Menge in ${esc(e.unit || "Einheiten")}</span><div class="stepper"><button type="button" data-act="enstep" data-d="-1" aria-label="Weniger">−</button><input class="input num" id="en-amt" inputmode="decimal" value="${esc(fmtAmt(e.a))}" aria-label="Menge"><button type="button" data-act="enstep" data-d="1" aria-label="Mehr">+</button></div><span class="erk hint">XP werden für die neue Menge nachgerechnet. Gold und Truhen bleiben wie beim ursprünglichen Eintrag.</span></div>`
    : `<div class="small muted">${fmtAmt(e.a)} ${esc(e.unit || "")}</div>`;
  openSheet(`${sheetHead(e.name, "Eintrag ändern")}
    <form data-form="entry" style="display:grid;gap:14px">
      ${what}
      <div class="field"><label for="en-time">Datum und Uhrzeit</label><input class="input" type="datetime-local" id="en-time" value="${toLocalInput(e.t)}" max="${toLocalInput(Date.now() + 60000)}" required></div>
      ${e.k === "task" ? `<label class="switch"><span><b>Historisch</b><br><span class="erk small muted">Für Nachträge: zählt für die Werte und XP, gibt aber kein Gold, keine Truhe und zählt nicht für die Serie.</span></span><input type="checkbox" id="en-his" ${e.his ? "checked" : ""}></label>` : ""}
      <div class="btnrow"><button class="btn primary" type="submit" style="flex:1">Speichern</button></div>
    </form>`, { kind: "entry", id });
}

/* Aufgabe eintragen */
function openLogSheet(id) {
  const t = S.tasks[id]; if (!t) return;
  const done = t.limit && t.count >= t.limit;
  openSheet(`${sheetHead(t.name, S.tags[t.tag] || "Aufgabe")}
    ${t.desc ? `<div class="desc">${esc(t.desc)}</div>` : ""}
    <form data-form="log" data-id="${esc(id)}" style="display:grid;gap:14px">
      <div class="field"><span class="lbl">Menge in ${esc(t.unit || "Einheiten")}</span>
        <div class="stepper"><button type="button" data-act="step" data-d="-1" aria-label="Weniger">−</button><input class="input num" id="log-amt" inputmode="decimal" value="${esc(fmtAmt(typeof stepOfTask === "function" ? stepOfTask(t.id) : (+t.step || 1)))}" aria-label="Menge"><button type="button" data-act="step" data-d="1" aria-label="Mehr">+</button></div></div>
      <div class="field"><label for="log-time">Zeitpunkt</label><input class="input" type="datetime-local" id="log-time" value="${toLocalInput(Date.now())}" max="${toLocalInput(Date.now() + 60000)}"></div>
      <label class="switch"><span><b>Historisch</b><br><span class="erk small muted">Für Nachträge: zählt für die Werte und XP, gibt aber kein Gold, keine Truhe und zählt nicht für die Serie.</span></span><input type="checkbox" id="log-his"></label>
      <div id="log-preview" class="preview"></div>
      <div class="small muted num">${t.limit ? `Fortschritt ${fmtAmt(t.count)} / ${fmtAmt(t.limit)} ${esc(t.unit || "")}` : `Bisher ${fmtAmt(t.count)} ${esc(t.unit || "")}`}</div>
      <div class="btnrow"><button class="btn primary" type="submit" style="flex:1" ${done ? "disabled" : ""}>${done ? "Limit erreicht" : "Eintragen"}</button><button class="btn" type="button" data-act="edittask" data-id="${esc(id)}">Bearbeiten</button></div>
    </form>`, { kind: "log", id });
  updateLogPreview();
}
function updateLogPreview() {
  const el = $("#log-preview"); if (!el || !sheetCtx) return;
  const t = S.tasks[sheetCtx.id], a = parseNum($("#log-amt").value);
  if (!(a > 0)) { el.innerHTML = `<div class="muted">Gib eine Menge größer als 0 ein.</div>`; return; }
  const rows = t.links.filter(l => S.nodes[l.node] && isXpLeaf(S.nodes[l.node]) && linkXpPerUnit(l)).map(l => [S.nodes[l.node].name, a * linkXpPerUnit(l)])
    .concat(trainPreview(t, a).map(([nid, g]) => [S.nodes[nid].name + " (Satz)", g])).sort((x, y) => y[1] - x[1]);
  const qs = []; for (const n of Object.values(S.nodes)) if (n.kind === "quest") (n.reqs || []).forEach(r => { if (r.task === t.id) qs.push(n.name); });
  const total = rows.reduce((s, r) => s + r[1], 0);
  const lc = luckCfg(), gc = goldCfg();
  const extra = (lc && total ? `<div class="muted"><span>Zufall ${luckRangeText(lc)}</span><span>im Schnitt wie angezeigt</span></div>` : "") + (gc.on ? `<div class="muted"><span>Gold</span><span class="num">≈ ${goldTxt(1 + total / 1000 * gc.rate, true)}</span></div>` : "");
  if (t.ord) { el.innerHTML = ordPreview(t, $("#log-time")?.value); return; }   // Haus & Garten (1.76)
  const hp = healthPreview(t, a, $("#log-time")?.value);   // Gesundheit (ab 1.45)
  if (hp && !rows.length && !qs.length) { el.innerHTML = hp; return; }
  el.innerHTML = (rows.length || qs.length ? `<div><b>Belohnung</b><b class="xpchip num">+${fmt(total)} XP</b></div>${rows.slice(0, 8).map(r => `<div><span>${esc(r[0])}</span><span class="num">+${fmt(r[1])}</span></div>`).join("")}${rows.length > 8 ? `<div class="muted">und ${rows.length - 8} weitere Skills</div>` : ""}${qs.map(q => `<div><span>Quest: ${esc(q)}</span><span class="num">+${fmtAmt(a)}</span></div>`).join("")}`
    : `<div class="muted">Diese Aufgabe ist mit keinem Skill verknüpft und gibt noch keine XP. Über „Bearbeiten“ kannst du sie verknüpfen.</div>`) + extra;
}
function afterLog(res) {
  if (!res) return;
  render();
  const xp = res.xp != null ? res.xp : xpOf(res.entry || {});
  const bx = (res.bonus || []).reduce((s, e) => s + sumX(e.x), 0), perfect = (res.bonus || []).some(e => e.kind === "perfect");
  const e = res.entry, bg = (res.bonus || []).reduce((s, b) => s + (b.g || 0), 0);
  const chests = [...(res.loot?.chests || []), ...(res.bonus || []).flatMap(b => b.ch || [])], badges = res.badges || [];
  const luck = e.r === "krit" ? `<br><b class="luckline krit">⚡ Kritischer Treffer! ${fmtMult(e.m)}</b>` : e.r === "gut" ? `<br><b class="luckline">✦ Glückstreffer ${fmtMult(e.m)}</b>` : "";
  toast(`${esc(e.name)}${e.k === "task" || e.k === "wert" ? `${e.k === "wert" && !e.eq ? " gespeichert" : ""}${xp ? ` · <span class="num" data-cu="${xp}" data-cu-unit=" XP" data-cu-sign="1">${xp > 0 ? "+" : "−"}${fmt(Math.abs(xp))} XP</span>` : ""}${e.g ? " · " + goldTxt(e.g + bg, true) : ""}${lpNote(e) ? `<br>${lpNote(e)}` : ""}${e.wp ? `<br>${wpChip(e.wp)}` : ""}${e.perf ? "<br>✦ Perfekter Tag!" : ""}` : " gespeichert"}${luck}${typeof baToastLine === "function" ? baToastLine(e) : ""}${bx ? `<br>${perfect ? "🔥 Perfekter Tag! " : "Tagesziel erreicht! "}<span class="num">Bonus +${fmt(bx)} XP</span>` : ""}${chests.length ? `<br>🎁 ${chests.length === 1 ? esc(chestName(chests[0])) + " gefunden" : chests.length + " Truhen gefunden"}` : ""}${e.cf ? `<br>✔ <b>Bestwert bestätigt</b> · <span class="num">+${fmt(e.cf.x)} XP</span> Bonus (Bestwert ${fmtAmt(e.cf.b)} ${esc(e.unit || "")})` : ""}${e.fx ? `<br>📈 <b>Fortschritt</b> · über der letzten Messung ${fmtAmt(e.fx.b)} ${esc(e.unit || "")}${e.fx.d > 0 ? ` · +${fmt1(e.fx.d)} Level` : ""}` : ""}${e.pr && e.pr.f ? `<br>🏆 <b>Erster echter Wert!</b> Gilt ab jetzt als Bestwert (vorher Annahme ${fmtAmt(e.pr.b)} ${esc(e.unit || "")})${e.pr.d > 0 ? ` · +${fmt1(e.pr.d)} Level` : ""}` : e.pr ? `<br>🏆 <b>${e.pr.y ? "Neuer Jahresrekord!" : "Neuer Rekord!"}</b> vorher ${fmtAmt(e.pr.b)} ${esc(e.unit || "")}${e.pr.d > 0 ? ` · +${fmt1(e.pr.d)} Level` : ""}` : ""}${badges.length ? `<br>🏅 Abzeichen: ${badges.map(b => esc(b.name)).join(", ")}` : ""}${typeof serieHook === "function" ? serieHook() : ""}`, e.eq || e.tilg ? undefined : e.id);   // Checkliste/Tilgung: kein Rückgängig im Toast (2.27)
  if (e.r === "krit" || e.pr) document.getElementById("toast")?.classList.add("krit");
  if (e.pr && typeof confetti === "function") confetti(90);   // Rekord-Moment (2.40)
  fxCount(document.getElementById("toast"));   // hochzählende XP (2.29)
  if (res.ups && res.ups.length) showLevelUp(res.ups);
}

/* Knoten bearbeiten / anlegen */
function openNodeEditor(id, draft) {
  if ((id && isFrozen(id)) || (!id && draft && draft.parent && isFrozen(draft.parent))) { toast("Dieser Bereich ist fest. Neue Werte trägst du auf der Seite des Messwerts ein."); return; }
  const isNew = !id;
  const n = isNew ? Object.assign({ name: "", weight: 10, xp: 0 }, draft) : S.nodes[id];
  const m = model(), i = isNew ? null : m.info[id];
  const leaf = isNew || !(m.kids[id] || []).length;
  const parent = n.parent || null, depth = parent ? (m.info[parent]?.depth ?? 0) + 1 : 0;
  const label = depth === 0 ? "Attribut" : depth === 1 ? "Talent" : n.kind === "quest" ? "Quest" : "Skill";
  const excl = new Set(isNew ? [] : [id, ...descendants(id)]);
  const sibW = (m.kids[parent] || []).filter(s => s.id !== id).reduce((s, c) => s + (+c.weight || 0), 0);
  const fixed = !!(parent && LOCKS[parent]), lockedHere = !isNew && isLockedNode(n);
  const kind = n.kind || (depth <= 1 ? "container" : "xp");   // neue Attribute/Talente bestehen standardmäßig aus Skills
  let h = sheetHead(isNew ? `${label} anlegen` : n.name, isNew ? (parent ? "In " + S.nodes[parent].name : "Charakter") : typeLabel(n, i));
  h += `<form data-form="node" style="display:grid;gap:14px">
    <div class="field"><label for="ne-name">Name</label><input class="input" id="ne-name" value="${esc(n.name)}" required autofocus></div>
    <div class="grid2">${depth === 0 && m.pillars ? `<div class="field"><span class="lbl">Anteil am Level</span><div class="input num" style="opacity:.75;display:flex;align-items:center">${i && i.pillar ? pct(i.share) : "0 %"}</div><input type="hidden" id="ne-weight" value="${esc(fmtAmt(n.weight))}"></div>` : (fixed ? `<div class="field"><span class="lbl">Anteil (fest)</span><div class="input num" style="opacity:.75;display:flex;align-items:center">${i ? pct(i.share) : "0 %"}</div><input type="hidden" id="ne-weight" value="${esc(fmtAmt(n.weight))}"></div>` : `<div class="field"><label for="ne-weight">Gewicht</label><input class="input num" id="ne-weight" inputmode="decimal" value="${esc(fmtAmt(n.weight))}"></div>`)}
      <div class="field"><label for="ne-parent">Gehört zu</label><select class="input" id="ne-parent"${lockedHere ? " disabled" : ""}><option value="">Charakter (Attribut)</option>${nodeOptions(parent, x => !excl.has(x.id) && x.kind !== "quest")}</select></div></div>
    <div class="erk hint small muted" id="ne-share">${depth === 0 && m.pillars ? (i && i.pillar ? `Fest über die Säule „${esc(i.pillar)}“: mindestens ${fmt1(m.pillars.min)}, der Rest der Säule geht an das stärkere Attribut. Das Minimum steigt jedes Jahr am 01.01. um 1. Dazu kommt dein persönlicher Fokus (Profil).` : "Dieses Attribut gehört zu keiner Säule und zählt nicht zum Charakter-Level.") : fixed ? (lockedHere ? "Anteil fest im Regelwerk. Er lässt sich in der App nicht ändern, auch Verschieben und Löschen sind gesperrt." : "Die Anteile hier sind fest im Regelwerk. Ein neuer Eintrag zählt hier mit 0 % zum Level.") : `Geschwister zusammen: ${fmt1(sibW)}. ${S.settings.normalize !== false ? "Gewichte werden automatisch auf 100 % umgerechnet." : "Gewichte zählen als Prozent."}`}</div>
    ${id === WORK_TALENT ? (() => { const c = workCfg(); return `<div class="sheetcard small" style="display:grid;gap:12px"><div class="eyebrow">Arbeitsvertrag</div>
      <div class="grid2"><div class="field"><label for="ne-wh">Wochenstunden laut Vertrag</label><input class="input num" id="ne-wh" inputmode="decimal" value="${esc(fmtAmt(c.hours))}"></div>
      <div class="field"><label for="ne-wc">Arbeitsweg pro Bürotag (h)</label><input class="input num" id="ne-wc" inputmode="decimal" value="${esc(fmtAmt(c.commute))}"></div></div>
      <label class="switch"><span><b>Home Office</b><br><span class="erk small muted">Kein Arbeitsweg. Mehrarbeit trägst du weiter als Aufgabe ein.</span></span><input type="checkbox" id="ne-who" ${c.ho ? "checked" : ""}></label></div>`; })() : ""}
    <div class="field"><label for="ne-desc">Beschreibung / Ziel</label><textarea class="input" id="ne-desc">${esc(n.desc || "")}</textarea></div>`;
  if (!parent || depth === 0) h += `<div class="field"><span class="lbl">Farbe des Attributs</span><div class="btnrow" role="radiogroup">${[1, 2, 3, 4, 5, 6, 7, 8].map(c => `<label style="display:inline-flex"><input type="radio" name="ne-color" value="${c}" ${(+n.color || 7) === c ? "checked" : ""} style="position:absolute;opacity:0"><span data-act="pickcolor" data-c="${c}" style="width:34px;height:34px;border-radius:10px;background:var(--p${c});display:block;outline:${(+n.color || 7) === c ? "3px solid var(--ink)" : "none"};outline-offset:2px;cursor:pointer" aria-label="Farbe ${c}"></span></label>`).join("")}</div></div>`;
  if (leaf) {
    h += `<div class="field"><span class="lbl">Wie wächst das Level?</span><div class="seg" role="group">${[["container", "Besteht aus Skills"], ["xp", "XP aus Aufgaben"], ["wert", "Messwert"], ["quest", "Quest"]].map(([k, v]) => `<button type="button" data-act="kind" data-kind="${k}" aria-pressed="${kind === k}">${v}</button>`).join("")}</div></div>
      <input type="hidden" id="ne-kind" value="${kind}">
      <div id="ne-k-container" class="erk hint small muted" ${kind === "container" ? "" : "hidden"}>Das Level ergibt sich aus den Skills darunter, jeder mit eigenem Gewicht. ${isNew ? "Nach dem Anlegen kannst du gleich den ersten Skill hinzufügen." : "Den nächsten Skill fügst du auf der Seite dieses Eintrags hinzu."}</div>
      <div id="ne-k-xp" ${kind === "xp" ? "" : "hidden"} style="display:grid;gap:12px">
        <div class="grid2"><div class="field"><label for="ne-level">Level</label><input class="input num" id="ne-level" inputmode="decimal" value="${esc(fmt1(levelForXp(n.xp || 0)))}"><span class="hint">Setzt die XP passend</span></div>
        <div class="field"><label for="ne-week">Wochenziel XP</label><input class="input num" id="ne-week" inputmode="decimal" value="${n.week ? esc(fmtAmt(n.week)) : ""}" placeholder="optional"></div></div>
        <div class="grid2"><div class="field"><label for="ne-dr">Verfall % pro Monat</label><input class="input num" id="ne-dr" inputmode="decimal" value="${n.decay?.rate ? esc(fmtAmt(n.decay.rate * 100)) : ""}" placeholder="0"></div>
        <div class="field"><label for="ne-dm">Bezogen auf</label><select class="input" id="ne-dm"><option value="abs" ${n.decay?.mode !== "rel" ? "selected" : ""}>Level 100 (fest)</option><option value="rel" ${n.decay?.mode === "rel" ? "selected" : ""}>aktuellen Stand</option></select></div></div>
        <label class="switch"><span><b>Trainingsreiz (harte Sätze)</b><br><span class="erk small muted">Satz-Aufgaben zählen mit abnehmendem Grenznutzen pro Tag und Woche statt fester XP.</span></span><input type="checkbox" id="ne-train" ${n.train ? "checked" : ""}></label>
        <div class="grid2"><div class="field"><label for="ne-tpre">Modell</label><select class="input" id="ne-tpre">${Object.entries(TRAIN_PRESETS).map(([k, p]) => `<option value="${k}" ${(n.train?.preset || "A") === k ? "selected" : ""}>${k}: ${k === "A" ? "steil" : "Studien"}</option>`).join("")}</select></div>
        <div class="field"><label for="ne-tvol">Volumenbedarf</label><select class="input" id="ne-tvol">${volOptions(n.train?.vol)}</select></div></div>
        <div class="hint small muted" id="ne-train-hint"></div>
      </div>
      <div id="ne-k-wert" ${kind === "wert" ? "" : "hidden"} style="display:grid;gap:12px">
        <div class="grid2"><div class="field"><label for="ne-cur">Aktueller Wert</label><input class="input num" id="ne-cur" inputmode="decimal" value="${n.cur != null ? esc(fmtAmt(n.cur)) : ""}"${AUTO_WERT[n.id] ? " readonly" : ""}>${AUTO_WERT[n.id] ? `<span class="erk hint">Wird automatisch aus dem Verlauf berechnet</span>` : ""}</div>
        <div class="field"><label for="ne-unit">Einheit</label><input class="input" id="ne-unit" value="${esc(n.unit || "")}" placeholder="kg, s, €"></div></div>
        <div class="grid2"><div class="field"><label for="ne-ref">Referenz (Level 30)</label><input class="input num" id="ne-ref" inputmode="decimal" value="${n.ref != null ? esc(fmtAmt(n.ref)) : ""}"></div>
        <div class="field"><label for="ne-goal">Ziel (Level 100)</label><input class="input num" id="ne-goal" inputmode="decimal" value="${n.goal != null ? esc(fmtAmt(n.goal)) : ""}"></div></div>
        <span class="erk hint small muted">Ist das Ziel kleiner als die Referenz (z. B. Laufzeit), gilt: niedriger ist besser.</span>
        <div class="grid2"><div class="field"><label for="ne-wdr">Verfall % pro Monat</label><input class="input num" id="ne-wdr" inputmode="decimal" value="${n.kind === "wert" && n.decay?.rate ? esc(fmtAmt(n.decay.rate * 100)) : ""}" placeholder="0 = aus"></div>
        <div class="field"><label for="ne-wdm">Bezogen auf</label><select class="input" id="ne-wdm"><option value="abs" ${n.decay?.mode !== "rel" ? "selected" : ""}>Spanne Referenz → Ziel</option><option value="rel" ${n.decay?.mode === "rel" ? "selected" : ""}>erreichten Fortschritt</option></select></div></div>
        <span class="erk hint small muted">Der Wert fällt langsam zurück Richtung Referenz (Level 30), nie darunter. Ein neuer Eintrag setzt ihn wieder auf den echten Stand.</span>
      </div>
      <div id="ne-k-quest" ${kind === "quest" ? "" : "hidden"} style="display:grid;gap:12px">
        <div class="grid2"><div class="field"><label for="ne-start">Start</label><input class="input" type="date" id="ne-start" value="${esc(n.start || "")}"></div><div class="field"><label for="ne-end">Ende</label><input class="input" type="date" id="ne-end" value="${esc(n.end || "")}"></div></div>
        <div class="field"><label for="ne-cap">Max. Übererfüllung je Anforderung in %</label><input class="input num" id="ne-cap" inputmode="decimal" value="${esc(fmtAmt((+n.cap || 1) * 100))}"><span class="erk hint">100 % heißt: mehr als das Ziel zählt nicht extra.</span></div>
        <div class="field"><span class="lbl">Anforderungen (Aufgabe · Ziel · schon erledigt)</span><div id="ne-reqs" style="display:grid;gap:6px">${(n.reqs || []).map(reqRow).join("")}</div><button type="button" class="btn" data-act="addreq">+ Anforderung</button></div>
      </div>`;
  } else h += `<div class="erk small muted">Das Level ergibt sich aus ${i.children.length} Teil-Eigenschaften und ihrer Gewichtung.</div>`;
  h += `<div class="btnrow"><button class="btn primary" type="submit" style="flex:1">${isNew ? "Anlegen" : "Speichern"}</button>${isNew || lockedHere ? "" : `<button class="btn danger" type="button" data-act="delnode" data-id="${esc(id)}">Löschen</button>`}</div></form>`;
  openSheet(h, { kind: "node", id, draft: isNew ? n : null });
  updateTrainHint();
}
const taskOptions = sel => Object.values(S.tasks).sort((a, b) => a.name.localeCompare(b.name)).map(t => `<option value="${esc(t.id)}"${t.id === sel ? " selected" : ""}>${esc(t.name)}${t.unit ? ` (${esc(t.unit)})` : ""}</option>`).join("");
const reqRow = r => `<div class="linkrow" data-req><select class="input" aria-label="Aufgabe">${taskOptions(r.task)}</select><input class="input num" inputmode="decimal" aria-label="Zielmenge" placeholder="Ziel" value="${r.target != null ? esc(fmtAmt(r.target)) : ""}"><input class="input num" inputmode="decimal" aria-label="Schon erledigt" placeholder="erledigt" value="${esc(fmtAmt(r.done || 0))}"><button type="button" class="x" data-act="rmrow" aria-label="Entfernen">×</button></div>`;

function saveNodeForm() {
  const ctx = sheetCtx, get = id => $("#" + id);
  const name = get("ne-name").value.trim(); if (!name) { toast("Bitte gib einen Namen ein."); return; }
  const parent = get("ne-parent").value || null;
  const data = { name, weight: Math.max(0, parseNum(get("ne-weight").value) || 0), parent, desc: get("ne-desc").value.trim() };
  const col = document.querySelector('input[name="ne-color"]:checked'); if (col && !parent) data.color = +col.value;
  if (get("ne-wh")) { const wh = parseNum(get("ne-wh").value), wc = parseNum(get("ne-wc").value); data.work = { hours: wh >= 0 ? wh : 40, commute: wc >= 0 ? wc : 0, ho: get("ne-who").checked }; }
  const kindEl = get("ne-kind");
  if (kindEl) {
    const kind = kindEl.value; data.kind = kind;
    if (kind === "container") { data.xp = 0; data.week = 0; data.decay = null; }
    else if (kind === "xp") {
      const lv = parseNum(get("ne-level").value), wk = parseNum(get("ne-week").value), dr = parseNum(get("ne-dr").value);
      const old = ctx.id ? S.nodes[ctx.id] : null;
      if (isFinite(lv) && (!old || Math.abs(levelForXp(old.xp || 0) - lv) > 0.05)) data.xp = xpForLevel(lv);
      data.week = wk > 0 ? wk : 0;
      data.decay = dr > 0 ? { rate: dr / 100, mode: get("ne-dm").value } : null;
      data.train = get("ne-train")?.checked ? { preset: get("ne-tpre").value, vol: +get("ne-tvol").value || 1 } : null;
    } else if (kind === "wert") {
      const cur = parseNum(get("ne-cur").value), ref = parseNum(get("ne-ref").value), goal = parseNum(get("ne-goal").value);
      if (!isFinite(ref) || !isFinite(goal) || ref === goal) { toast("Referenz und Ziel müssen Zahlen sein und sich unterscheiden."); return; }
      Object.assign(data, { ref, goal, unit: get("ne-unit").value.trim() });
      const old = ctx.id ? S.nodes[ctx.id] : null;
      const wr = parseNum(get("ne-wdr").value);
      data.decay = wr > 0 ? { rate: Math.min(wr, 100) / 100, mode: get("ne-wdm").value } : null;
      if (isFinite(cur)) { data.cur = cur; if (!old || old.cur !== cur) data.hist = ((old && old.hist) || []).concat([[Date.now(), cur]]).slice(-80); }
    } else {
      const cap = parseNum(get("ne-cap").value);
      Object.assign(data, { start: get("ne-start").value || "", end: get("ne-end").value || "", cap: cap > 0 ? Math.max(1, cap / 100) : 1,
        reqs: [...document.querySelectorAll("#ne-reqs [data-req]")].map(r => { const [s, a, b] = r.querySelectorAll("select,input"); return { task: s.value, target: parseNum(a.value), done: parseNum(b.value) || 0 }; }).filter(r => r.task && r.target > 0) });
    }
  }
  let id = ctx.id;
  if (id) {
    const n = S.nodes[id];
    if (n.parent !== parent) { const sib = model().kids[parent] || []; n.order = sib.length ? Math.max(...sib.map(s => s.order || 0)) + 1 : 0; }
    const trainBefore = JSON.stringify([n.train || null, n.decay || null]);
    Object.assign(n, data); if (data.decay === null) delete n.decay; if (data.train === null) delete n.train;
    if (trainBefore !== JSON.stringify([n.train || null, n.decay || null])) resyncTrainNode(id);   // Trainings-XP der bisherigen Wochen anpassen
    saveState();
  } else { if (data.decay === null) delete data.decay; if (data.train === null) delete data.train; id = addNode(parent, data).id; }
  closeSheet();
  if (UI.tab === "held" && ctx.id == null) {
    const top = UI.stack[UI.stack.length - 1];
    // Neuer Unterpunkt einer geöffneten Seite: dort bleiben und die Liste sehen. Neue „Besteht aus Skills“-Einträge öffnen sich, damit gleich Skills folgen können.
    if (S.nodes[id].kind === "container" || !top || (parent !== top && through(top) !== parent)) UI.stack.push(id);
  }
  render(); toast("Gespeichert");
  if (ctx.id == null && S.nodes[id].kind === "container") openNodeEditor(null, { parent: id, weight: 10 });   // gleich den ersten Skill anlegen
}

/* Aufgabe bearbeiten / anlegen */
function openTaskEditor(id, preNode) {
  const isNew = !id;
  const t = isNew ? { name: "", tag: UI.cat !== "all" && UI.cat !== "prio" && S.tags[UI.cat] ? UI.cat : "ohne", desc: "", unit: "Mal", step: 1, limit: null, prio: true, count: 0, links: preNode ? [{ node: preNode, xp: 100, units: 1000 }] : [] } : S.tasks[id];
  let h = sheetHead(isNew ? "Aufgabe anlegen" : t.name, "Aufgabe");
  h += `<form data-form="task" style="display:grid;gap:14px">
    <div class="field"><label for="te-name">Name</label><input class="input" id="te-name" value="${esc(t.name)}" required autofocus></div>
    <div class="grid2"><div class="field"><label for="te-tag">Kategorie</label><select class="input" id="te-tag">${Object.entries(S.tags).map(([k, v]) => `<option value="${esc(k)}"${k === t.tag ? " selected" : ""}>${esc(v)}</option>`).join("")}<option value="__new">+ Neue Kategorie …</option></select></div>
      <div class="field"><label for="te-newtag">Neue Kategorie</label><input class="input" id="te-newtag" placeholder="nur bei „Neue“"></div></div>
    <div class="grid2"><div class="field"><label for="te-unit">Einheit</label><input class="input" id="te-unit" value="${esc(t.unit || "")}" placeholder="Mal, Min, g"></div>
      <div class="field"><label for="te-step">Standardmenge</label><input class="input num" id="te-step" inputmode="decimal" value="${esc(fmtAmt(t.step))}"></div></div>
    <div class="grid2"><div class="field"><label for="te-limit">Limit gesamt</label><input class="input num" id="te-limit" inputmode="decimal" value="${t.limit ? esc(fmtAmt(t.limit)) : ""}" placeholder="unbegrenzt"><span class="erk hint">Mit Limit wird es ein Meilenstein.</span></div>
      <div class="field"><label for="te-count">Bisher erledigt</label><input class="input num" id="te-count" inputmode="decimal" value="${esc(fmtAmt(t.count || 0))}"></div></div>
    ${dailyEditor(t)}
    <label class="switch"><span>Priorität (oben unter ★)</span><input type="checkbox" id="te-prio" ${t.prio ? "checked" : ""}></label>
    <div class="field"><label for="te-desc">Beschreibung</label><textarea class="input" id="te-desc">${esc(t.desc || "")}</textarea></div>
    <div class="field"><span class="lbl">XP an Skills (Skill · Anteil % · Einheiten bis voll)</span>
      <div id="te-links" style="display:grid;gap:6px">${t.links.map(linkRow).join("")}</div>
      <div class="hint" id="te-linkhint"></div>
      <button type="button" class="btn" data-act="addlink">+ Skill verknüpfen</button>
      <span class="erk hint">Beispiel: 9 % Anteil, voll nach 50.000 g → 1,8 XP pro g. Der Anteil ist der Teil der XP bis Level 100, den diese Aufgabe beisteuern kann.</span>
      ${id ? `<label class="switch" style="margin-top:4px"><span><b>Bisher Erledigtes neu bewerten</b><br><span class="small muted" id="te-rebase-hint" style="font-weight:400"></span></span><input type="checkbox" id="te-rebase" checked></label>` : ""}</div>
    <div class="btnrow"><button class="btn primary" type="submit" style="flex:1">${isNew ? "Anlegen" : "Speichern"}</button>${isNew ? "" : `<button class="btn danger" type="button" data-act="deltask" data-id="${esc(id)}">Löschen</button>`}</div></form>`;
  openSheet(h, { kind: "task", id });
  updateLinkHint();
}
const linkRow = l => isTrainNode(S.nodes[l.node]) && !l.fixed && !(l.xp > 0 && !(l.sf > 0)) ? trainLinkRow(l) : `<div class="linkrow" data-link${l.xp && l.units ? ` data-xp="${l.xp}" data-units="${l.units}" data-node="${esc(l.node)}"` : ""}><select class="input" aria-label="Skill">${nodeOptions(l.node, n => isXpLeaf(n) || (model().kids[n.id] || []).length)}</select><input class="input num" inputmode="decimal" aria-label="Anteil in Prozent" placeholder="%" value="${l.xp && l.units ? esc(fmtAmt(l.xp * l.units / MAX_XP * 100)) : ""}"><input class="input num" inputmode="decimal" aria-label="Einheiten bis voll" placeholder="Einheiten" value="${l.units ? esc(fmtAmt(l.units)) : ""}"><button type="button" class="x" data-act="rmrow" aria-label="Entfernen">×</button></div>`;
const trainLinkRow = l => `<div class="linkrow train" data-link data-train${l.xp && l.units ? ` data-xp="${l.xp}" data-units="${l.units}"` : ""}><select class="input" aria-label="Skill">${nodeOptions(l.node, n => isXpLeaf(n) || (model().kids[n.id] || []).length)}</select><select class="input" aria-label="Satzfaktor" style="grid-column:span 2">${[["1", "zählt als 1 Satz"], ["0.5", "zählt als ½ Satz"], ["fix", "feste XP pro Einheit"]].map(([v, t]) => `<option value="${v}" ${String(l.sf > 0 ? l.sf : 1) === v ? "selected" : ""}>${t}</option>`).join("")}</select><button type="button" class="x" data-act="rmrow" aria-label="Entfernen">×</button></div>`;
function readLinks() {
  return [...document.querySelectorAll("#te-links [data-link]")].map(r => { if (r.dataset.train != null) { const [s, f] = r.querySelectorAll("select"); const keep = r.dataset.xp ? { xp: +r.dataset.xp, units: +r.dataset.units } : {};   // feste Werte bleiben gespeichert, falls „feste XP“ später wieder gewählt wird
      return f.value === "fix" ? { node: s.value, xp: keep.xp || 0, units: keep.units || 0 } : Object.assign({ node: s.value, sf: +f.value }, keep); }
    const [s, p, u] = r.querySelectorAll("select,input"); const share = parseNum(p.value) / 100, units = parseNum(u.value);
    // Unveränderte Zeile: exakte gespeicherte Werte behalten (die Anzeige ist gerundet)
    if (r.dataset.xp && s.value === r.dataset.node && p.value === p.defaultValue && u.value === u.defaultValue) return { node: s.value, xp: +r.dataset.xp, units: +r.dataset.units };
    return { node: s.value, xp: share > 0 && units > 0 ? Math.round(share * MAX_XP / units * 100) / 100 : 0, units: units > 0 ? units : 0 }; });
}
function updateLinkHint() {
  const el = $("#te-linkhint"); if (!el) return;
  const ls = readLinks(); const unit = ($("#te-unit")?.value || "Einheit").trim();
  const bad = ls.filter(l => S.nodes[l.node] && !isXpLeaf(S.nodes[l.node])).length;
  updateRebaseHint();
  el.innerHTML = ls.length ? ls.map(l => l.sf > 0 ? `${esc(S.nodes[l.node]?.name || "?")}: <b class="num">${l.sf === 1 ? "1 Satz" : fmtAmt(l.sf) + " Satz"}</b> pro ${esc(unit)} (Trainingsreiz)` : `${esc(S.nodes[l.node]?.name || "?")}: <b class="num">${fmtAmt(l.xp)} XP</b> pro ${esc(unit)}`).join(" · ") + (bad ? `<br><span style="color:var(--warn)">Gruppen sammeln keine XP direkt. Wähle einen Skill ohne Unterpunkte.</span>` : "") : "Noch kein Skill verknüpft.";
}
function saveTaskForm() {
  const ctx = sheetCtx, g = id => $("#" + id);
  const name = g("te-name").value.trim(); if (!name) { toast("Bitte gib einen Namen ein."); return; }
  let tag = g("te-tag").value;
  if (tag === "__new") { const nt = g("te-newtag").value.trim(); if (!nt) { toast("Bitte gib einen Namen für die neue Kategorie ein."); return; } tag = "k" + uid(); S.tags[tag] = nt; }
  const step = parseNum(g("te-step").value), limit = parseNum(g("te-limit").value), count = parseNum(g("te-count").value);
  const data = { name, tag, unit: g("te-unit").value.trim(), step: step > 0 ? step : 1, limit: limit > 0 ? limit : null, count: count >= 0 ? count : 0, prio: g("te-prio").checked, desc: g("te-desc").value.trim(), links: readLinks().filter(l => l.node && (l.xp > 0 || l.sf > 0)), daily: readDaily(step > 0 ? step : 1) };
  data.synced = true;   // Skill-XP spiegeln die aktuellen Verknüpfungen (für den Abgleich mit Startdaten)
  const delta = ctx.id && $("#te-rebase")?.checked ? rebaseDelta(ctx.id, S.tasks[ctx.id].links, S.tasks[ctx.id].count, data.links, data.count) : null;
  if (ctx.id) {
    const oldTrain = S.tasks[ctx.id].links.filter(l => l.sf > 0).map(l => l.node);
    Object.assign(S.tasks[ctx.id], data);
    if (delta) applyRebase(ctx.id, delta);
    resyncTrainTask(ctx.id, oldTrain);
  } else { const id = uid(); S.tasks[id] = Object.assign({ id, order: Object.keys(S.tasks).length, since: Date.now() }, data); }   // since: zählt in Gesundheits-Schnitten erst ab heute (2.64)
  syncBonuses(Date.now());
  saveState(); closeSheet(); render(); toast("Gespeichert");
}
