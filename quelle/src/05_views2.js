/* Aufgaben */
function taskRow(t, subOverride, showTag) {
  const done = t.limit && t.count >= t.limit;
  const xp = taskXp(t, t.step || 1);
  const sub = subOverride || (showTag ? `<span class="tag">${esc(S.tags[t.tag] || "Ohne Kategorie")}</span>` : "") + (isDaily(t) ? `<span class="tag xp">${esc(dailyDaysLabel(t))}</span>` : "") + [`${fmtAmt(t.step)} ${esc(t.unit || "")}`, xp ? `<span class="xpchip">+${fmt(xp)} XP</span>` : "", t.limit ? `${fmtAmt(t.count)} / ${fmtAmt(t.limit)}` : `${fmtAmt(t.count)} ${esc(t.unit || "")} gesamt`].filter(Boolean).join(" · ");
  return `<div class="task${done ? " done" : ""}"><button class="main" data-act="logsheet" data-id="${esc(t.id)}"><div class="title">${t.prio ? '<span class="star" aria-label="Priorität">★</span> ' : ""}${esc(t.name)}</div><div class="sub">${sub}</div></button>
    <button class="plus" data-act="quick" data-id="${esc(t.id)}" ${done ? "disabled" : ""} aria-label="${esc(t.name)} eintragen">${done ? ICON.check : ICON.plus}</button></div>`;
}



/* Verlauf */
function viewLog() {
  let h = topbar(subTop("log")) + subSwitch("log");
  const ws = weekStart(Date.now()), days = [];
  for (let d = 0; d < 7; d++) days.push({ t: ws + d * DAY, xp: 0 });
  for (const e of entriesSince(ws)) { const i = Math.floor((dayStart(e.t) - ws) / DAY); if (days[i]) days[i].xp += weekXpOf(e); }
  const max = Math.max(1, ...days.map(d => Math.abs(d.xp))), total = days.reduce((s, d) => s + d.xp, 0), today = dayStart(Date.now());
  h += `<div class="hero" style="gap:6px"><div class="sechead" style="margin:0"><h3>Diese Woche</h3><b class="num xpchip">${fmt(total)} XP</b></div>
    <div class="week" role="img" aria-label="XP pro Tag in dieser Woche">${days.map(d => `<div><b class="num">${d.xp ? fmt(d.xp) : ""}</b><i class="${d.t === today ? "today" : ""}" style="height:${(Math.max(0, d.xp) / max * 80).toFixed(0)}px"></i><span>${new Date(d.t).toLocaleDateString("de-DE", { weekday: "short" }).replace(".", "")}</span></div>`).join("")}</div></div>`;
  const every = allEntries(), lq = (UI.lq || "").trim().toLowerCase();
  /* Suche (ab 2.21): nach Aufgabe bzw. Name des Eintrags; Vorschläge aus allen Namen im Verlauf */
  const all = lq ? every.filter(e => String(e.name || "").toLowerCase().includes(lq)) : every;
  h += `<section><div class="sechead"><h3>Einträge</h3><span class="small muted">${lq ? `${all.length} Treffer` : `${every.length} gesamt`}</span></div>`;
  if (every.length) { const names = [...new Set(every.map(e => e.name).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de")).slice(0, 300);
    h += `<div class="searchbar" style="margin-bottom:6px"><input class="input" id="lq" type="search" placeholder="Aufgabe suchen" value="${esc(UI.lq || "")}" autocomplete="off" list="lqlist" aria-label="Verlauf nach Aufgabe durchsuchen"><datalist id="lqlist">${names.map(n => `<option value="${esc(n)}">`).join("")}</datalist></div>`;
    if (lq && all.length) { const sx = all.reduce((a, e) => a + weekXpOf(e), 0), sg = all.reduce((a, e) => a + (+e.g || 0), 0), sa = all.filter(e => e.k === "task").reduce((a, e) => a + (+e.a || 0), 0), u = all.find(e => e.k === "task")?.unit || "";
      h += `<div class="small muted" style="margin:2px 0 4px">Zusammen: ${sa ? `${fmtAmt(sa)} ${esc(u)} · ` : ""}<span class="xpchip">${sx > 0 ? "+" : sx < 0 ? "−" : ""}${fmt(Math.abs(sx))} XP</span>${sg ? " · " + goldTxt(sg, true) : ""}</div>`; } }
  if (!every.length) return h + `<div class="empty">Noch nichts eingetragen. Erledigte Aufgaben und neue Messwerte erscheinen hier und lassen sich rückgängig machen.</div></section>`;
  if (!all.length) return h + `<div class="empty">Kein Eintrag passt zu „${esc(UI.lq)}“.</div></section>`;
  let lastDay = null;
  for (const e of all.slice(0, UI.logLimit)) {
    const d = dayStart(e.t);
    if (d !== lastDay) { h += `<div class="eyebrow" style="margin:14px 0 2px">${esc(fmtDay(e.t))}</div>`; lastDay = d; }
    const xp = xpOf(e), xpc = xp ? ` · <span class="xpchip">${xp > 0 ? "+" : "−"}${fmt(Math.abs(xp))} XP</span>` : "";
    const extra = (e.k === "task" && typeof TIME_KIND === "function" && TIME_KIND(e.task) === "caf" && cafLabel(+e.a) ? ` · ${cafLabel(+e.a)}` : "") + (e.juice ? " · 🥕 Saft" : "") + (e.strap ? ` · 🪢 Zughilfe: ${fmtAmt(e.raw)} kg ${e.strap === 1 ? "zählt voll (Griff hält)" : "×" + String(e.strap).replace(".", ",")}` : "") + (e.mg && typeof setGroup === "function" && setGroup(e.mg) ? ` · ${setGroup(e.mg)[1]} ${esc(setGroup(e.mg)[2])}` : "") + (e.run ? " · 🏃 Joggen" : "") + (e.hi ? " · 🔥 intensiv ×2" : "") + (e.cl ? " · ☁️ bewölkt" : "") + (e.win ? " · 🪟 am Fenster" : "") + (typeof baXpOf === "function" && baXpOf(e) ? ` · <span class="xpchip">★ +${fmt(baXpOf(e))} XP</span>` : "")+ (e.lp ? ` · ${lpChip(e.lp)}` : "") + (e.wp ? ` · ${wpChip(e.wp)}` : "") + (e.g > 0 ? " · " + goldTxt(e.g, true) : "") + (e.ch || []).map(c => ` · <span class="tag xp">${c.open ? "Truhe geöffnet" : "Truhe"}</span>`).join("");
    if (e.k === "bonus") { h += logRow(e, "bonus", e.kind === "perfect" ? "🔥 Perfekter Tag" : "Tagesziel: " + esc(e.name), `Bonus +${fmt1(e.pct)} % · <span class="xpchip">+${fmt(xp)} XP</span>${extra}`, [], "automatisch"); continue; }
    if (e.k === "tour") { h += logRow(e, "bonus", `⚔ ${esc(e.name)}`, `${e.g ? goldTxt(e.g, true) : e.raid ? "Raid" : e.wd ? "Wochenduell" : "Turnier"}${e.upset ? " · Überraschungssieg" : ""}${e.rev ? " · Revanche" : ""}${extra.replace(" · " + goldTxt(e.g, true), "")}`, [], "automatisch"); continue; }   // Turnier (2.46)
    if (e.k === "gear") { h += logRow(e, "buy", `${e.kind === "hall" ? "🏆" : e.kind === "plus" ? "✦" : "⚔"} ${esc(e.name)}`, `${e.kind === "hall" ? "Ruhmeshalle" : "Waffenkammer"} · ${goldTxt(e.g, true)}`, ["undo"], ""); continue; }   // Waffenkammer (2.48), Veredeln/Ruhmeshalle (2.92)
    if (e.k === "pktrain") { h += logRow(e, "buy", `🏋️ ${esc(e.name)}`, `Raid · ${goldTxt(e.g, true)}`, pkTrainUndoOk(e) ? ["undo"] : [], ""); continue; }   // 3.239
    if (e.k === "skslot") { h += logRow(e, "buy", `✦ ${esc(e.name)}`, `Fähigkeiten · ${goldTxt(e.g, true)}`, ["undo"], ""); continue; }   // 3.23
    if (e.k === "skreset") { h += logRow(e, "buy", `♻ ${esc(e.name)}`, `Fähigkeiten · ${goldTxt(e.g, true)}`, [], ""); continue; }   // 3.165: nicht rückgängig
    if (e.k === "ba") { h += logRow(e, "buy", `${esc(e.name)}`, `Bonus-Attribut · ${goldTxt(e.g, true)}`, typeof baUndoOk === "function" && baUndoOk(e) ? ["undo"] : [], ""); continue; }   // ★ Bonus-Attribut (3.15)
    if (e.k === "bet") { const b = ((S.bets) || []).find(x => x.id === e.bet), st = !b ? "" : b.done ? (b.win ? " · gewonnen" : " · verloren") : " · läuft"; h += logRow(e, "buy", `💰 ${esc(e.name)}`, `Einsatz · ${goldTxt(e.g, true)}${st}`, typeof betUndoOk === "function" && betUndoOk(e) ? ["undo"] : [], ""); continue; }   // Einsatz (2.92)
    if (e.k === "perk" && e.back) { h += logRow(e, "buy", `✚ Vorteil: ${esc(e.name)}`, `Testphase, zurückgenommen · ${goldTxt(e.g, true)} · nicht erstattet`, [], ""); continue; }
    if (e.k === "perk" || e.k === "zins") { h += logRow(e, "buy", `${e.k === "perk" ? "✚ Vorteil: " : "◉ "}${esc(e.name)}`, `${e.k === "perk" ? "Vorteile" : `Zinsen${e.days > 1 ? ` für ${e.days} Tage` : ""}`} · ${goldTxt(e.g, true)}${e.g0 ? ` · Preis gesenkt, vorher ${fmt(-e.g0)}` : ""}`, e.k === "perk" ? ["undo"] : [], e.k === "perk" ? "" : "automatisch"); continue; }
    if (e.k === "buy") { h += logRow(e, "buy", `♥ ${esc(e.name)}`, `Belohnung · ${e.v ? "Gutschein eingelöst" : goldTxt(e.g)}`, ["undo"]); continue; }
    if (e.k === "mark") { const p = typeof markPts === "function" ? markPts(e) : null, d = typeof markDef === "function" ? markDef(e.m) : null; h += logRow(e, "", `🩺 ${esc(e.name)}`, `${typeof markFmt === "function" ? markFmt(e) : ""}${d && d.every ? (p != null ? ` · ${Math.round(p)} Punkte` : " · zählt nicht") : " · nur Verlauf"}${xpc}`, ["undo"]); continue; }   // Körperwerte (2.65)
    if (e.k === "wert" && e.tilg) { h += logRow(e, "bonus", `🏠 ${esc(e.name)}`, `Tilgung <b>${fmtAmt(e.tilg.t)} €</b> · Zinsen ${fmtAmt(e.tilg.z)} € · Restschuld gesamt ${fmtAmt(e.tilg.s ?? e.to)} €${xpc}`, [], "automatisch"); continue; }   // Hauskredite (2.26)
    if (e.k === "wert" && e.energy) { h += logRow(e, "bonus", `⚡ ${esc(e.name)}`, `${fmtAmt(e.from)} → <b>${fmtAmt(e.to)}</b> ${esc(e.unit || "")} · Strom ${fmtAmt(e.energy.s)} € · Heizung ${fmtAmt(e.energy.h)} € · Einspeisung ${fmtAmt(e.energy.e)} €${xpc}`, [], "automatisch"); continue; }   // Energiekosten (2.73)
    if (e.k === "wert" && e.eq) { h += logRow(e, "bonus", `✚ ${esc(e.name)}`, `Ausstattung ${e.eq.d >= 0 ? "+" : "−"}${fmt(Math.abs(e.eq.d))} € · jetzt ${fmt(e.eq.s)} €${xpc}`, [], "Checkliste"); continue; }   // Ausstattung (2.27)
    const what = e.k === "wert" ? `Messwert: ${fmtAmt(e.from)} → <b>${fmtAmt(e.to)}</b> ${esc(e.unit || "")}${xpc}${e.pr ? ` · <span class="tag xp">🏆 ${e.pr.f ? "Erster echter Wert" : "Rekord"}</span>` : ""}${e.est ? ' · <span class="tag">Annahme</span>' : ""}${e.cf ? ' · <span class="tag xp">✔ Bestätigt</span>' : e.fx ? ' · <span class="tag xp">📈 Fortschritt</span>' : ""}${extra}` : `${fmtAmt(e.a)} ${esc(e.unit || "")}${xpc}${e.r ? " " + luckTag(e) : ""}${extra}`;
    h += logRow(e, "", (e.pr ? "🏆 " : "") + esc(e.name), what + (e.by ? ' · <span class="tag">von anderen erledigt</span>' : e.his ? ' · <span class="tag">Historisch</span>' : ""), ["editentry", "undo"]);
  }
  if (all.length > UI.logLimit) h += `<button class="btn block" style="margin-top:12px" data-act="more">Ältere anzeigen</button>`;
  return h + `</section>`;
}

/* Eine Zeile im Verlauf (2.29: kompakt). Ändern/Rückgängig erscheinen erst nach Antippen der Zeile.
   acts = ["editentry", "undo"] o. Ä.; note = kurzer Hinweis für automatische Einträge (statt einer eigenen Spalte). */
const LOG_ACTS = { editentry: "Ändern", undo: "Rückgängig" };
function logRow(e, cls, title, sub, acts, note) {
  const open = acts.length > 0 && UI.logOpen === e.id;
  const inner = `<span class="main"><span class="entry-title">${title}</span><span class="small muted">${sub}${note ? ` · <span class="tag">${esc(note)}</span>` : ""}</span></span><time class="num">${fmtTime(e.t)}</time>`;
  return `<div class="entry${cls ? " " + cls : ""}${open ? " open" : ""}">${acts.length
    ? `<button class="entry-tap" data-act="logopen" data-id="${esc(e.id)}" aria-expanded="${open}">${inner}<span class="entry-more" aria-hidden="true">${open ? "▴" : "▾"}</span></button>`
    : `<div class="entry-tap">${inner}</div>`}${open ? `<div class="entry-acts">${acts.map(a => `<button class="btn" data-act="${a}" data-id="${esc(e.id)}">${LOG_ACTS[a]}</button>`).join("")}</div>` : ""}</div>`;
}

/* Erster Start */
function viewOnboarding() {
  return `<div class="topbar"><div class="brand">Grind</div></div>
  <div class="hero" style="margin-top:20px"><div class="eyebrow">Willkommen</div><h1 style="font-size:40px">Dein Leben als Charakterbogen</h1>
  <p class="erk muted" style="margin:0">Erledigte Aufgaben geben XP, XP lässt Skills wachsen, Skills heben Talente, Talente heben Attribute und Attribute deinen Charakter. Alles bleibt offline auf diesem Gerät.</p>
  <div class="field"><label for="ob-file">Startdaten oder Backup laden</label><input class="input" type="file" id="ob-file" accept="application/json,.json"><span class="hint">Wähle die Datei „grind-startdaten.json“, um deinen Charakter aus der Tabelle zu übernehmen.</span></div>
  <div style="display:flex;align-items:center;gap:10px;color:var(--muted);font-size:13px"><span style="flex:1;height:1px;background:var(--line)"></span>oder<span style="flex:1;height:1px;background:var(--line)"></span></div>
  <form class="field" data-form="newchar"><label for="ob-name">Neu beginnen</label><div class="stepper"><input class="input" id="ob-name" placeholder="Name deines Charakters" required><button class="btn primary" type="submit" style="width:auto;font-size:15px">Anlegen</button></div></form>
  </div>`;
}
