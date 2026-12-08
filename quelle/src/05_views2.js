/* Aufgaben */
function taskRow(t, subOverride, showTag) {
  const done = t.limit && t.count >= t.limit;
  const xp = taskXp(t, t.step || 1);
  const sub = subOverride || (showTag ? `<span class="tag">${esc(S.tags[t.tag] || "Ohne Kategorie")}</span>` : "") + (isDaily(t) ? `<span class="tag xp">${esc(dailyDaysLabel(t))}</span>` : "") + [`${fmtAmt(t.step)} ${esc(t.unit || "")}`, xp ? `<span class="xpchip">+${fmt(xp)} XP</span>` : "", t.limit ? `${fmtAmt(t.count)} / ${fmtAmt(t.limit)}` : `${fmtAmt(t.count)} ${esc(t.unit || "")} gesamt`].filter(Boolean).join(" · ");
  return `<div class="task${done ? " done" : ""}"><button class="main" data-act="logsheet" data-id="${esc(t.id)}"><div class="title">${t.prio ? '<span class="star" aria-label="Priorität">★</span> ' : ""}${esc(t.name)}</div><div class="sub">${sub}</div></button>
    <button class="plus" data-act="quick" data-id="${esc(t.id)}" ${done ? "disabled" : ""} aria-label="${esc(t.name)} eintragen">${done ? ICON.check : ICON.plus}</button></div>`;
}

function viewTasksOld() {   // bis 1.40, ersetzt durch viewTasks in 03g_health.js
  let h = topbar(`<h2>Erledigen</h2>`);
  const tags = Object.entries(S.tags).filter(([k]) => Object.values(S.tasks).some(t => t.tag === k));
  h += `<div class="searchbar"><input class="input" id="q" type="search" placeholder="Aufgabe suchen" value="${esc(UI.q)}" autocomplete="off"><button class="iconbtn" data-act="newtask" aria-label="Neue Aufgabe">${ICON.plus}</button></div>`;
  h += `<div class="chips" role="group" aria-label="Filter"><button data-act="cat" data-cat="prio" aria-pressed="${UI.cat === "prio"}">★ Priorität</button><button data-act="cat" data-cat="all" aria-pressed="${UI.cat === "all"}">Alle</button>${Object.values(S.tasks).some(isDaily) ? `<button data-act="cat" data-cat="daily" aria-pressed="${UI.cat === "daily"}">Täglich</button>` : ""}${tags.map(([k, v]) => `<button data-act="cat" data-cat="${esc(k)}" aria-pressed="${UI.cat === k}">${esc(v)}</button>`).join("")}</div>`;
  h += `<div class="sortrow"><span class="small muted">Sortieren</span><div class="seg" role="group" aria-label="Sortierung">${[["group", "Kategorie"], ["xpdesc", "XP ↓"], ["xpasc", "XP ↑"], ["name", "A–Z"]].map(([k, v]) => `<button type="button" data-act="sort" data-sort="${k}" aria-pressed="${UI.sort === k}">${v}</button>`).join("")}</div></div>`;
  const q = UI.q.trim().toLowerCase();
  let list = Object.values(S.tasks).filter(t => (!q || t.name.toLowerCase().includes(q) || (t.desc || "").toLowerCase().includes(q)));
  if (!q) list = list.filter(t => UI.cat === "all" ? true : UI.cat === "prio" ? t.prio : UI.cat === "daily" ? isDaily(t) : t.tag === UI.cat);
  // Heute geplante Dailies stehen oben bei „Heute“ und nicht noch einmal in der Liste
  const showToday = !q && UI.cat !== "daily" && dailyCfg().on;
  if (showToday) { h += todayBlock(); list = list.filter(t => dailyTarget(t, Date.now()) == null); }
  const open = list.filter(t => !(t.limit && t.count >= t.limit)), closed = list.filter(t => t.limit && t.count >= t.limit);
  const groups = {};
  for (const t of open) (groups[t.tag] = groups[t.tag] || []).push(t);
  h += `<div style="display:grid;gap:18px;margin-top:10px">`;
  if (!open.length) h += `<div class="empty">${q ? "Keine Aufgabe gefunden." : "Hier ist nichts offen."}</div>`;
  const sortFlat = (a, b) => UI.sort === "name" ? a.name.localeCompare(b.name) : (taskXp(b, b.step || 1) - taskXp(a, a.step || 1)) * (UI.sort === "xpasc" ? -1 : 1) || a.name.localeCompare(b.name);
  if (UI.sort !== "group" && open.length) h += `<div class="list">${[...open].sort(sortFlat).map(t => taskRow(t, null, true)).join("")}</div>`;
  else for (const [tag, ts] of Object.entries(groups).sort((a, b) => (S.tags[a[0]] || "").localeCompare(S.tags[b[0]] || ""))) {
    ts.sort((a, b) => (b.prio - a.prio) || (a.order ?? 0) - (b.order ?? 0));
    h += `<div><div class="eyebrow" style="margin-bottom:8px">${esc(S.tags[tag] || "Ohne Kategorie")}</div><div class="list">${ts.map(t => taskRow(t)).join("")}</div></div>`;
  }
  if (closed.length) h += `<div><button class="link" data-act="toggledone">${UI.showDone ? "Abgeschlossene ausblenden" : `${closed.length} abgeschlossene anzeigen`}</button>${UI.showDone ? `<div class="list" style="margin-top:8px">${closed.map(t => taskRow(t)).join("")}</div>` : ""}</div>`;
  return h + `</div>`;
}

/* Ziele: Quests + Meilensteine */
function viewGoals() {
  let h = topbar(`<h2>Ziele</h2>`);
  const quests = Object.values(S.nodes).filter(n => n.kind === "quest" && !(model().kids[n.id] || []).length);
  h += `<section style="margin-top:6px"><div class="sechead"><h3>Quests</h3><button class="link" data-act="newquest">+ Quest</button></div>`;
  h += quests.length ? quests.map(n => questBlock(n, false)).join("") : `<div class="empty">Eine Quest ist ein Ziel mit Anforderungen, z. B. „200 Sätze Latzug bis 31.12.“. Ihr Erfüllungsgrad ist ihr Level und zählt in ihr Talent ein.<br><br><button class="btn primary" data-act="newquest">Quest anlegen</button></div>`;
  h += `</section>`;
  const ms = Object.values(S.tasks).filter(t => t.limit);
  const reached = ms.filter(t => t.count >= t.limit), open = ms.filter(t => t.count < t.limit);
  h += `<section><div class="sechead"><h3>Meilensteine</h3><span class="small muted">${reached.length} von ${ms.length} erreicht</span></div>`;
  if (!ms.length) h += `<div class="empty">Aufgaben mit einem Limit (z. B. „1 Mal“) erscheinen hier als Meilensteine.</div>`;
  else {
    if (open.length) h += `<div class="eyebrow" style="margin:4px 0 8px">Offen</div><div class="list">${open.map(t => taskRow(t)).join("")}</div>`;
    if (reached.length) h += `<div class="eyebrow" style="margin:16px 0 8px">Erreicht</div><div class="list">${reached.map(t => `<div class="row" style="--pc:var(--gold)"><span class="swatch"></span><span class="main"><span class="title">${esc(t.name)}</span><span class="sub">${fmtAmt(t.count)} / ${fmtAmt(t.limit)} ${esc(t.unit || "")}${t.links.length ? " · " + t.links.map(l => esc(S.nodes[l.node]?.name || "")).join(", ") : ""}</span></span><span class="lvbox" style="color:var(--gold)">${ICON.check.replace("<svg", '<svg width="26" height="26"')}</span></div>`).join("")}</div>`;
  }
  return h + `</section>`;
}

/* Verlauf */
function viewLog() {
  let h = topbar(subTop("log")) + subSwitch("log");
  const ws = weekStart(Date.now()), days = [];
  for (let d = 0; d < 7; d++) days.push({ t: ws + d * DAY, xp: 0 });
  for (const e of entriesSince(ws)) { const i = Math.floor((dayStart(e.t) - ws) / DAY); if (days[i]) days[i].xp += xpOf(e); }
  const max = Math.max(1, ...days.map(d => Math.abs(d.xp))), total = days.reduce((s, d) => s + d.xp, 0), today = dayStart(Date.now());
  h += `<div class="hero" style="gap:6px"><div class="sechead" style="margin:0"><h3>Diese Woche</h3><b class="num xpchip">${fmt(total)} XP</b></div>
    <div class="week" role="img" aria-label="XP pro Tag in dieser Woche">${days.map(d => `<div><b class="num">${d.xp ? fmt(d.xp) : ""}</b><i class="${d.t === today ? "today" : ""}" style="height:${(Math.max(0, d.xp) / max * 80).toFixed(0)}px"></i><span>${new Date(d.t).toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "")}</span></div>`).join("")}</div></div>`;
  const every = allEntries(), lq = (UI.lq || "").trim().toLowerCase();
  /* Suche (ab 2.21): nach Aufgabe bzw. Name des Eintrags; Vorschläge aus allen Namen im Verlauf */
  const all = lq ? every.filter(e => String(e.name || "").toLowerCase().includes(lq)) : every;
  h += `<section><div class="sechead"><h3>Einträge</h3><span class="small muted">${lq ? `${all.length} Treffer` : `${every.length} gesamt`}</span></div>`;
  if (every.length) { const names = [...new Set(every.map(e => e.name).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de")).slice(0, 300);
    h += `<div class="searchbar" style="margin-bottom:6px"><input class="input" id="lq" type="search" placeholder="Aufgabe suchen" value="${esc(UI.lq || "")}" autocomplete="off" list="lqlist" aria-label="Verlauf nach Aufgabe durchsuchen"><datalist id="lqlist">${names.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div>`;
    if (lq && all.length) { const sx = all.reduce((a, e) => a + xpOf(e), 0), sg = all.reduce((a, e) => a + (+e.g || 0), 0), sa = all.filter(e => e.k === "task").reduce((a, e) => a + (+e.a || 0), 0), u = all.find(e => e.k === "task")?.unit || "";
      h += `<div class="small muted" style="margin:2px 0 4px">Zusammen: ${sa ? `${fmtAmt(sa)} ${esc(u)} · ` : ""}<span class="xpchip">${sx > 0 ? "+" : sx < 0 ? "−" : ""}${fmt(Math.abs(sx))} XP</span>${sg ? " · " + goldTxt(sg, true) : ""}</div>`; } }
  if (!every.length) return h + `<div class="empty">Noch nichts eingetragen. Erledigte Aufgaben und neue Messwerte erscheinen hier und lassen sich rückgängig machen.</div></section>`;
  if (!all.length) return h + `<div class="empty">Kein Eintrag passt zu „${esc(UI.lq)}“.</div></section>`;
  let lastDay = null;
  for (const e of all.slice(0, UI.logLimit)) {
    const d = dayStart(e.t);
    if (d !== lastDay) { h += `<div class="eyebrow" style="margin:14px 0 2px">${esc(fmtDay(e.t))}</div>`; lastDay = d; }
    const xp = xpOf(e);
    const extra = (e.g > 0 ? " · " + goldTxt(e.g, true) : "") + (e.ch || []).map(c => ` · <span class="tag xp">${c.open ? "Truhe geöffnet" : "Truhe"}</span>`).join("");
    if (e.k === "bonus") { h += `<div class="entry bonus"><div class="main"><div style="font-weight:700;overflow-wrap:anywhere">${e.kind === "perfect" ? "🔥 Perfekter Tag" : "Tagesziel: " + esc(e.name)}</div><div class="small muted">Bonus +${fmt1(e.pct)} % · <span class="xpchip">+${fmt(xp)} XP</span>${extra}</div></div><time class="num">${fmtTime(e.t)}</time><span class="small muted" style="width:86px;text-align:center">automatisch</span></div>`; continue; }
    if (e.k === "perk" || e.k === "zins") { h += `<div class="entry buy"><div class="main"><div style="font-weight:700;overflow-wrap:anywhere">${e.k === "perk" ? "✚ Talent: " : "◉ "}${esc(e.name)}</div><div class="small muted">${e.k === "perk" ? "Talentbaum" : `Zinsen${e.days > 1 ? ` für ${e.days} Tage` : ""}`} · ${goldTxt(e.g, true)}</div></div><time class="num">${fmtTime(e.t)}</time>${e.k === "perk" ? `<button class="btn" style="padding:7px 10px;font-size:13px" data-act="undo" data-id="${esc(e.id)}">Rückgängig</button>` : `<span class="small muted" style="width:86px;text-align:center">automatisch</span>`}</div>`; continue; }
    if (e.k === "buy") { h += `<div class="entry buy"><div class="main"><div style="font-weight:700;overflow-wrap:anywhere">♥ ${esc(e.name)}</div><div class="small muted">Belohnung · ${e.v ? "Gutschein eingelöst" : goldTxt(e.g)}</div></div><time class="num">${fmtTime(e.t)}</time><button class="btn" style="padding:7px 10px;font-size:13px" data-act="undo" data-id="${esc(e.id)}">Rückgängig</button></div>`; continue; }
    if (e.k === "wert" && e.tilg) { h += `<div class="entry bonus"><div class="main"><div style="font-weight:700;overflow-wrap:anywhere">🏠 ${esc(e.name)}</div><div class="small muted">Tilgung <b>${fmtAmt(e.tilg.t)} €</b> · Zinsen ${fmtAmt(e.tilg.z)} € · Restschuld gesamt ${fmtAmt(e.tilg.s ?? e.to)} €${xp ? ` · <span class="xpchip">${xp > 0 ? "+" : "−"}${fmt(Math.abs(xp))} XP</span>` : ""}</div></div><time class="num">${fmtTime(e.t)}</time><span class="small muted" style="width:86px;text-align:center">automatisch</span></div>`; continue; }   // Hauskredite (2.26)
    if (e.k === "wert" && e.eq) { h += `<div class="entry bonus"><div class="main"><div style="font-weight:700;overflow-wrap:anywhere">✚ ${esc(e.name)}</div><div class="small muted">Ausstattung ${e.eq.d >= 0 ? "+" : "−"}${fmt(Math.abs(e.eq.d))} € · jetzt ${fmt(e.eq.s)} €${xp ? ` · <span class="xpchip">${xp > 0 ? "+" : "−"}${fmt(Math.abs(xp))} XP</span>` : ""}</div></div><time class="num">${fmtTime(e.t)}</time><span class="small muted" style="width:86px;text-align:center">Checkliste</span></div>`; continue; }   // Ausstattung (2.27)
    const what = e.k === "wert" ? `Messwert: ${fmtAmt(e.from)} → <b>${fmtAmt(e.to)}</b> ${esc(e.unit || "")}${xp ? ` · <span class="xpchip">${xp > 0 ? "+" : "−"}${fmt(Math.abs(xp))} XP</span>` : ""}` : `${fmtAmt(e.a)} ${esc(e.unit || "")}${xp ? ` · <span class="xpchip">${xp > 0 ? "+" : "−"}${fmt(Math.abs(xp))} XP</span>` : ""}${e.r ? " " + luckTag(e) : ""}${extra}`;
    h += `<div class="entry"><div class="main"><div style="font-weight:700;overflow-wrap:anywhere">${esc(e.name)}</div><div class="small muted">${what}${e.by ? ' · <span class="tag">von anderen erledigt</span>' : e.his ? ' · <span class="tag">Historisch</span>' : ""}</div></div><time class="num">${fmtTime(e.t)}</time><div style="display:grid;gap:6px"><button class="btn" style="padding:7px 10px;font-size:13px" data-act="editentry" data-id="${esc(e.id)}">Ändern</button><button class="btn" style="padding:7px 10px;font-size:13px" data-act="undo" data-id="${esc(e.id)}">Rückgängig</button></div></div>`;
  }
  if (all.length > UI.logLimit) h += `<button class="btn block" style="margin-top:12px" data-act="more">Ältere anzeigen</button>`;
  return h + `</section>`;
}

/* Erster Start */
function viewOnboarding() {
  return `<div class="topbar"><div class="brand">Grind</div></div>
  <div class="hero" style="margin-top:20px"><div class="eyebrow">Willkommen</div><h1 style="font-size:40px">Dein Leben als Charakterbogen</h1>
  <p class="muted" style="margin:0">Erledigte Aufgaben geben XP, XP lässt Skills wachsen, Skills heben Talente, Talente heben Attribute und Attribute deinen Charakter. Alles bleibt offline auf diesem Gerät.</p>
  <div class="field"><label for="ob-file">Startdaten oder Backup laden</label><input class="input" type="file" id="ob-file" accept="application/json,.json"><span class="hint">Wähle die Datei „grind-startdaten.json“, um deinen Charakter aus der Tabelle zu übernehmen.</span></div>
  <div style="display:flex;align-items:center;gap:10px;color:var(--muted);font-size:13px"><span style="flex:1;height:1px;background:var(--line)"></span>oder<span style="flex:1;height:1px;background:var(--line)"></span></div>
  <form class="field" data-form="newchar"><label for="ob-name">Neu beginnen</label><div class="stepper"><input class="input" id="ob-name" placeholder="Name deines Charakters" required><button class="btn primary" type="submit" style="width:auto;font-size:15px">Anlegen</button></div></form>
  </div>`;
}
