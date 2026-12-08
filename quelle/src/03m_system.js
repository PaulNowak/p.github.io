/* ========== System (2.23, Pauls Wunsch „mehr Solo-Leveling-Gefühl“) ==========
   1. System-Fenster: Meldungen, Level-up und Status als leuchtende Fenster (Einstellungen → Design, Standard an).
   2. Statusfenster: Name, Level, Klasse, Titel, Rang und Werte aus den echten Attributen – keine erfundenen Punkte.
   3. Schattenarmee: überholte Rivalen lassen sich als Schatten erwecken. Grad nach ihrem Level beim Erwecken,
      jeder Schatten gibt etwas mehr Gold (höchstens +10 %), nie XP. S.shadow = {c: {id: t}, s: {id: {t, g, L}}, seeded}.
   4. Tägliche Quest: 3 Tagesziele bis Mitternacht. Geschafft = Truhe. Verpasst = kurze Straf-Quest am nächsten Tag;
      solange sie offen ist, gibt es keine Quest-Truhe. Nichts geht verloren. S.dq = {start, chk, won: {Tag: 1}, pen}.
   Begriffe im Code allgemein; eigene Namen und Bilder der Rivalen bleiben auf dem Gerät. */
const sysNum = (v, d) => (+v || 0).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const sysOn = () => !S || !S.settings || S.settings.sys !== false;
const sysHead = (txt, bang = true) => `<div class="syshead">${bang ? `<span class="sysbang" aria-hidden="true">!</span>` : ""}<span>${esc(txt)}</span></div>`;

/* ---------- Werte aus den Attributen ---------- */
const STAT_MAP = [[/kraft|stärke/i, "STR"], [/ausdauer|kondition/i, "AGI"], [/gesund|vital/i, "VIT"], [/status|wissen|geist|finanz|karriere/i, "INT"], [/freiheit|wahrnehm|sinn/i, "PER"]];
const STAT_ORDER = ["STR", "AGI", "VIT", "INT", "PER"];
function sysStats(now = Date.now()) {
  const m = model(), H = S.hist || {}, old = H[toDateInput(now - 7 * DAY)], out = [];
  for (const r of m.roots) {
    if (!((m.info[r.id].share || 0) > 0)) continue;
    const s = STAT_MAP.find(x => x[0].test(r.name || "")), L = m.info[r.id].level, L7 = old && old.a ? old.a[r.id] : null;
    out.push({ id: r.id, ab: s ? s[1] : (r.name || "?").slice(0, 3).toUpperCase(), name: r.name, L, d7: L7 == null ? null : L - L7 });
  }
  return out.sort((a, b) => (STAT_ORDER.indexOf(a.ab) + 1 || 9) - (STAT_ORDER.indexOf(b.ab) + 1 || 9));
}
const sysDelta = d => d == null || Math.abs(d) < 0.05 ? `<span class="small muted num">±0</span>` : `<span class="small num" style="color:${d > 0 ? "#6CF0B0" : "#FF9A7A"}">${d > 0 ? "▲" : "▼"}${fmt1(Math.abs(d))}</span>`;
function sysStatsHtml() {
  return `<div class="sysstats">${sysStats().map(s => `<div class="sysstat"><span><b>${esc(s.ab)}</b><span class="small muted" style="display:block">${esc(s.name)}</span></span><span style="text-align:right"><span class="num" style="font-size:20px;font-weight:800">${fmt1(s.L)}</span><br>${sysDelta(s.d7)}</span></div>`).join("")}</div>`;
}

/* ---------- Statusfenster ---------- */
function openStatus() {
  const m = model(), L = m.level, cls = classFor(L), lg = leagueOf(L), mod = leagueMod(L), title = S.character.title || rankFor(L)[1];
  const sh = shadowInfo(), q = dqState(dayStart(Date.now()));
  const row = (k, v) => `<dt>${esc(k)}</dt><dd class="num" style="margin:0">${v}</dd>`;
  const h = `<div class="syswin sysin">${sysHead("Status")}
    <dl class="sysrow" style="margin:0">${row("Name", `<b>${esc(S.character.name)}</b>`)}${row("Level", `<b style="font-size:20px">${sysNum(L, 2)}</b>`)}${row("Klasse", `${esc(cls[1])} · <span class="muted">${esc(cls[2])}</span>`)}${row("Titel", esc(title))}${row("Rang", `<b>${esc(lg[0] === "L" ? "Legende" : lg[0] + mod)}</b> · <span class="muted">${esc(lg[1])}</span>`)}</dl>
    <div class="sysline"></div>${sysStatsHtml()}
    <div class="sysline"></div>
    <dl class="sysrow" style="margin:0">${row("Schatten", `${sh.n}${sh.n ? ` · Gold +${fmt1(sh.gold)} %` : ""}${sh.cand ? ` · <span style="color:#7fd6ff">${sh.cand} warten</span>` : ""}`)}${row("Quest", q.ids.length ? `${q.done ? "✓ geschafft" : `${q.n} / ${q.ids.length}`}${S.dq && S.dq.pen && !S.dq.pen.done && S.dq.pen.day === dayStart(Date.now()) ? ` · <span style="color:#FF9A7A">Strafzone</span>` : ""}` : "–")}</dl>
    <p class="small muted" style="margin:12px 0 0">Die Werte kommen aus deinen Attributen (▲▼ = letzte 7 Tage). Steigern kannst du sie nur durch echte Aufgaben.</p>
    <button class="sysbtn block" style="margin-top:14px" data-act="close">Schließen</button></div>`;
  openSheet(h, { kind: "status" });
}

/* ---------- Level-up als System-Fenster ---------- */
function sysLevelUpHtml(ups) {
  const top = ups[0], rest = ups.slice(1, 5);
  return `<div class="card syswin sysin">${sysHead("Benachrichtigung")}<div class="sysbig">LEVEL UP!</div>
    <p style="margin:6px 0 0">${top.char ? `Du hast <b>Level ${top.level}</b> erreicht.` : `${esc(top.name)} hat <b>Level ${top.level}</b> erreicht.`}</p>
    ${top.char ? `<p class="small muted" style="margin:4px 0 12px">Rang: ${esc(rankFor(top.level)[1])}</p>${sysStatsHtml()}` : ""}
    ${rest.length ? `<p class="small muted" style="margin:12px 0 0">${rest.map(u => `${esc(u.name)} → Level ${u.level}`).join("<br>")}</p>` : ""}
    <button class="sysbtn block" style="margin-top:16px" data-act="closelevel">Bestätigen</button></div>`;
}

/* ---------- Schattenarmee ---------- */
const SHADOW_GRADES = [[0, "Soldat", 0.05], [40, "Elite", 0.1], [55, "Ritter", 0.25], [65, "Elite-Ritter", 0.5], [80, "Kommandant", 1], [90, "Marschall", 2]];
const shadowGradeIdx = L => SHADOW_GRADES.reduce((k, g, i) => L >= g[0] ? i : k, 0);
const SHADOW_CAP = 10;
function shadowEnsure() { S.shadow = S.shadow || { c: {}, s: {} }; S.shadow.c = S.shadow.c || {}; S.shadow.s = S.shadow.s || {}; return S.shadow; }
function shadowCand(id, now = Date.now()) { const X = shadowEnsure(); if (!X.s[id] && !X.c[id]) X.c[id] = now; }
/* Einmalig: alle Rivalen, die du schon überholt hast und die unter dir stehen, warten aufs Erwecken */
function shadowSeed(L, now = Date.now()) {
  const X = shadowEnsure(); if (X.seeded) return; X.seeded = now;
  for (const r of RIVALS) if (!isArch(r) && S.rivals && S.rivals.passed && S.rivals.passed[r[0]] && rivalLevel(r, now) < L) shadowCand(r[0], now);
}
function shadowGold() { const X = S && S.shadow; if (!X || !X.s) return 0; let g = 0; for (const id in X.s) g += (SHADOW_GRADES[X.s[id].g] || SHADOW_GRADES[0])[2]; return Math.min(SHADOW_CAP, g); }
function shadowInfo() { const X = S.shadow || { c: {}, s: {} }; return { n: Object.keys(X.s || {}).length, cand: Object.keys(X.c || {}).filter(id => RIVALS.some(r => r[0] === id)).length, gold: shadowGold() }; }
function arise(ids) {
  const X = shadowEnsure(), now = Date.now(), done = [];
  for (const id of ids) { const r = RIVALS.find(x => x[0] === id); if (!r || X.s[id]) { delete X.c[id]; continue; }
    const L = rivalLevel(r, now), g = shadowGradeIdx(L); X.s[id] = { t: now, g, L: Math.round(L * 10) / 10 }; delete X.c[id]; done.push([r, g]); }
  if (!done.length) return;
  saveState(); render();
  const best = done.slice().sort((a, b) => b[1] - a[1])[0];
  const el = document.createElement("div"); el.className = "levelup"; el.id = "levelup";
  el.innerHTML = `<div class="card syswin sysin">${sysHead("Erwecken")}<div class="sysbig arise">ERHEBE DICH</div>
    <p style="margin:8px 0 0">${done.length === 1 ? `<b>${esc(rivalName(best[0]))}</b> dient dir jetzt als Schatten.` : `<b>${done.length} Schatten</b> haben sich erhoben.`}</p>
    <p class="small muted" style="margin:4px 0 0">${done.length === 1 ? `Grad: ${esc(SHADOW_GRADES[best[1]][1])}` : `Stärkster: ${esc(rivalName(best[0]))} (${esc(SHADOW_GRADES[best[1]][1])})`} · Armee: ${shadowInfo().n} · Gold +${fmt1(shadowGold())} %</p>
    <button class="sysbtn block" style="margin-top:16px" data-act="closelevel">Bestätigen</button></div>`;
  el.addEventListener("click", e => { if (e.target === el) el.remove(); });
  document.body.appendChild(el);
}
function shadowPic(r) { const img = rivalImg(r); return `<span class="ravatar shadowpic" aria-hidden="true">${img ? `<img src="${img}" alt="">` : rivalSvg(r[0], "#45c4ff")}</span>`; }
function viewArmy() {
  const X = shadowEnsure(), now = Date.now(), info = shadowInfo();
  const cands = Object.keys(X.c).map(id => RIVALS.find(r => r[0] === id)).filter(Boolean).sort((a, b) => rivalLevel(b, now) - rivalLevel(a, now));
  const mine = Object.keys(X.s).map(id => [RIVALS.find(r => r[0] === id), X.s[id]]).filter(x => x[0]).sort((a, b) => b[1].g - a[1].g || b[1].L - a[1].L);
  const counts = SHADOW_GRADES.map((g, i) => [g[1], mine.filter(x => x[1].g === i).length]).filter(x => x[1]).reverse();
  let h = `<div class="syswin">${sysHead("Schattenarmee", false)}
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px"><div><div class="sysbig" style="font-size:44px;text-align:left">${info.n}</div><div class="small muted">Schatten</div></div>
      <div style="text-align:right"><div class="num" style="font-size:20px;font-weight:800">+${fmt1(info.gold)} %</div><div class="small muted">Gold (höchstens +${SHADOW_CAP} %)</div></div></div>
    ${counts.length ? `<div class="small" style="margin-top:10px;display:flex;flex-wrap:wrap;gap:4px 12px">${counts.map(c => `<span><b class="num">${c[1]}</b> <span class="muted">${esc(c[0])}</span></span>`).join("")}</div>` : ""}
    <p class="small muted" style="margin:10px 0 0">Überholst du einen Rivalen, kannst du ihn als Schatten erwecken. Sein Grad richtet sich nach seinem Level: Soldat, Elite (ab 40), Ritter (55), Elite-Ritter (65), Kommandant (80), Marschall (90). Schatten bringen nur Gold, nie XP.</p></div>`;
  if (cands.length) {
    h += `<section><div class="sechead"><h3>Bereit zum Erwecken</h3>${cands.length > 1 ? `<button class="sysbtn" style="min-height:36px;padding:6px 12px" data-act="ariseall">Alle erwecken</button>` : ""}</div><div class="rlist">`;
    h += cands.map(r => { const L = rivalLevel(r, now), g = SHADOW_GRADES[shadowGradeIdx(L)]; return `<div class="rrow shadowrow">${shadowPic(r)}<span class="rmain"><b>${esc(rivalName(r))}</b><span class="small muted">würde ${esc(g[1])} · Level ${fmt1(L)}</span></span><button class="sysbtn" style="min-height:40px;padding:6px 12px" data-act="arise" data-id="${esc(r[0])}">Erwecken</button></div>`; }).join("");
    h += `</div></section>`;
  }
  h += `<section><div class="sechead"><h3>Deine Schatten</h3><span class="small muted">${info.n ? "stärkste zuerst" : ""}</span></div>`;
  h += mine.length ? `<div class="rlist">${mine.map(([r, s]) => `<div class="rrow shadowrow">${shadowPic(r)}<span class="rmain"><b>${esc(rivalName(r))}</b><span class="small muted">${esc(SHADOW_GRADES[s.g][1])} · erweckt bei Level ${fmt1(s.L)} · ${esc(fmtShort(s.t))}</span></span><span class="small num" style="color:#7fd6ff">+${sysNum(SHADOW_GRADES[s.g][2], 2)} %</span></div>`).join("")}</div>`
    : `<div class="empty">Noch keine Schatten. Überhole einen Rivalen und erwecke ihn.</div>`;
  return h + `</section>`;
}
function shadowLineHtml() {
  const c = S.shadow ? shadowInfo().cand : 0; if (!c) return "";
  return `<button class="lgsys small" data-act="rankopen" data-id="armee"><span class="sysbang" aria-hidden="true">!</span><span><b>${c === 1 ? "1 Schatten wartet" : c + " Schatten warten"}</b> <span class="muted">aufs Erwecken</span></span></button>`;
}

/* ---------- Tägliche Quest ---------- */
const DQ_DEF = ["ghLymph1", "ghEiweis", "ghWasser"];
const DQ_PEN = ["20 Kniebeugen", "15 Liegestütze", "10 Minuten zügig gehen", "10 Minuten aufräumen", "3 × 30 Sekunden Unterarmstütz"];
const dqCfg = () => Object.assign({ on: true, ids: DQ_DEF }, (S && S.settings.dq) || {});
function dqIds() {
  const all = dayGoals(dayStart(Date.now())).map(g => g[0]), want = dqCfg().ids.filter(id => all.includes(id));
  for (const id of all) { if (want.length >= 3) break; if (!want.includes(id) && id !== "ghClean1" && id !== "ghKoffe1") want.push(id); }
  return want.slice(0, 3);
}
function dqState(t0) {
  if (!S || !dqCfg().on) return { ids: [], f: [], n: 0, done: false };
  const g = Object.fromEntries(dayGoals(t0)), ids = dqIds().filter(id => g[id] != null), f = ids.map(id => clamp(g[id], 0, 1)), n = f.filter(v => v >= 0.999).length;
  return { ids, f, n, done: ids.length > 0 && n === ids.length };
}
const dqPenOpen = (now = Date.now()) => !!(S.dq && S.dq.pen && !S.dq.pen.done && S.dq.pen.day === dayStart(now));
function dqTick(now = Date.now()) {
  if (!S || !S.createdAt || !dqCfg().on) return null;
  const today = dayStart(now), msgs = [];
  if (!S.dq) { S.dq = { start: today, chk: today, won: {} }; saveState(); return null; }
  if (S.dq.chk < today) {
    const y = today - DAY;
    if (y >= S.dq.start && !dqState(y).done && !S.dq.won[y]) {
      const task = DQ_PEN[Math.floor(hashStr("pen" + today) * DQ_PEN.length)];
      S.dq.pen = { day: today, task, done: false };
      msgs.push(`<b>Strafzone</b><br>Die tägliche Quest von gestern wurde nicht abgeschlossen.<br>Straf-Quest heute: <b>${esc(task)}</b>`);
    }
    S.dq.chk = today; for (const k of Object.keys(S.dq.won)) if (+k < today - 40 * DAY) delete S.dq.won[k];
    saveState();
  }
  if (!S.dq.won[today] && !dqPenOpen(now) && dqState(today).done) {
    S.dq.won[today] = 1; if (goldCfg().on) addChest(S, 1, "Tägliche Quest");
    msgs.push(`<b>Tägliche Quest abgeschlossen</b>${goldCfg().on ? "<br>Belohnung: Truhe" : ""}`); saveState();
  }
  return msgs.length ? msgs : null;
}
function dqTickToast() { try { const m = dqTick(); if (m) setTimeout(() => toast(m.join("<br><br>")), 900); } catch (e) {} }
const dqLeft = (now = Date.now()) => { const ms = dayStart(now) + DAY - now, h = Math.floor(ms / 3600e3), mi = Math.floor(ms % 3600e3 / 60e3); return h ? `${h} h ${mi} min` : `${mi} min`; };
function dqBodyHtml(full) {
  const now = Date.now(), q = dqState(dayStart(now)), pen = dqPenOpen(now) ? S.dq.pen : null, won = S.dq && S.dq.won[dayStart(now)];
  let h = `<div class="small muted" style="text-align:center;margin:-4px 0 10px">Training für den Aufstieg</div>`;
  if (pen) h += `<div class="syspen"><b>Strafzone</b><span class="small">Straf-Quest: <b>${esc(pen.task)}</b></span><span class="small muted">Erst danach gibt es die Truhe der heutigen Quest.</span><button class="sysbtn" style="min-height:40px" data-act="dqpen">Straf-Quest erledigt</button></div>`;
  h += `<div style="display:grid;gap:10px">${q.ids.map((id, k) => `<div><div style="display:flex;justify-content:space-between;gap:10px"><span>${esc(S.nodes[id]?.name || id)}</span><span class="num${q.f[k] >= 0.999 ? "" : " muted"}">${q.f[k] >= 0.999 ? "✓" : fmt(q.f[k] * 100) + " %"}</span></div><div class="sysbar"><i style="width:${(q.f[k] * 100).toFixed(1)}%"></i></div></div>`).join("")}</div>`;
  h += `<div class="small" style="margin-top:12px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${won ? "✓ Abgeschlossen" : `Noch <b class="num">${dqLeft(now)}</b>`}</span><span class="muted">Belohnung: Truhe</span></div>`;
  if (!won && full) h += `<p class="small" style="margin:10px 0 0;color:#FF9A7A">Achtung: Wird die Quest bis Mitternacht nicht abgeschlossen, folgt morgen eine Straf-Quest.</p>`;
  return h;
}
function dqCardHtml() {
  if (!S || !dqCfg().on || !dqState(dayStart(Date.now())).ids.length) return "";
  return `<div class="syswin" style="margin-bottom:14px">${sysHead("Tägliche Quest")}${dqBodyHtml(false)}<button class="link" style="margin-top:8px;color:#7fd6ff" data-act="dqopen">Details</button></div>`;
}
function openDq() {
  openSheet(`<div class="syswin sysin">${sysHead("Tägliche Quest")}${dqBodyHtml(true)}<div class="btnrow" style="margin-top:14px"><button class="sysbtn" data-act="close">Schließen</button><button class="link" style="color:#7fd6ff" data-act="dqcfg">Quest-Ziele ändern</button></div></div>`, { kind: "dq" });
}
function dqLineHtml() {
  if (!S || !dqCfg().on) return "";
  const now = Date.now(), q = dqState(dayStart(now)); if (!q.ids.length) return "";
  const pen = dqPenOpen(now), won = S.dq && S.dq.won[dayStart(now)];
  return `<button class="lgsys small${pen ? " pen" : ""}" data-act="dqopen"><span class="sysbang" aria-hidden="true">${pen ? "!" : won ? "✓" : "!"}</span><span>${pen ? `<b>Strafzone:</b> ${esc(S.dq.pen.task)}` : won ? `<b>Tägliche Quest geschafft</b>` : `<b>Tägliche Quest</b> <span class="num">${q.n} / ${q.ids.length}</span> <span class="muted">· noch ${dqLeft(now)}</span>`}</span></button>`;
}
function dqSettingsHtml() {
  const c = dqCfg(), goals = dayGoals(dayStart(Date.now())).map(g => g[0]).filter(id => S.nodes[id]), ids = dqIds();
  const sel = k => `<select class="input" id="st-dq-${k}">${goals.map(id => `<option value="${esc(id)}"${ids[k] === id ? " selected" : ""}>${esc(S.nodes[id].name)}</option>`).join("")}</select>`;
  return `<div style="display:grid;gap:8px"><h3>Tägliche Quest</h3>
    <label class="switch"><span><b>Tägliche Quest</b><br><span class="small muted">3 Tagesziele bis Mitternacht = Truhe. Verpasst: am nächsten Tag eine kurze Straf-Quest, ohne Verlust.</span></span><input type="checkbox" id="st-dq-on" ${c.on ? "checked" : ""}></label>
    ${goals.length ? `<div class="grid2" style="grid-template-columns:minmax(0,1fr)">${[0, 1, 2].map(sel).join("")}</div>` : ""}</div>`;
}

/* ---------- Ereignisse ---------- */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act;
  if (a === "sysstatus") openStatus();
  else if (a === "arise") arise([b.dataset.id]);
  else if (a === "ariseall") { if (b.dataset.armed) arise(Object.keys(shadowEnsure().c)); else { b.dataset.armed = "1"; b.textContent = "Wirklich alle?"; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = "Alle erwecken"; } }, 4000); } }
  else if (a === "dqopen") openDq();
  else if (a === "dqcfg") { closeSheet(); openSettings("game"); setTimeout(() => document.getElementById("st-dq-on")?.scrollIntoView({ block: "center" }), 80); }
  else if (a === "dqpen") { if (S.dq && S.dq.pen) { S.dq.pen.done = Date.now(); saveState(); closeSheet(); render(); toast("<b>Strafzone verlassen</b><br>Die Straf-Quest ist erledigt."); dqTickToast(); } }
});
document.addEventListener("change", e => {
  const t = e.target; if (!t || !t.id || !S) return;
  if (t.id === "st-sys") { S.settings.sys = t.checked; saveState(); render(); }
  else if (t.id === "st-dq-on") { S.settings.dq = Object.assign({}, S.settings.dq || {}, { on: t.checked }); saveState(); render(); }
  else if (/^st-dq-[012]$/.test(t.id)) { const ids = [0, 1, 2].map(k => document.getElementById("st-dq-" + k)?.value).filter(Boolean); S.settings.dq = Object.assign({}, S.settings.dq || {}, { ids: [...new Set(ids)] }); saveState(); render(); }
});
