/* ========== System (2.23, Pauls Wunsch „mehr Solo-Leveling-Gefühl“) ==========
   1. System-Fenster: Meldungen, Level-up und Status als leuchtende Fenster (Einstellungen → Design, Standard an).
   2. Statusfenster: Name, Level, Klasse, Titel, Rang und Werte aus den echten Attributen – keine erfundenen Punkte.
   3. Schattenarmee: überholte Rivalen lassen sich als Schatten erwecken. Grad nach ihrem Level beim Erwecken,
      jeder Schatten gibt etwas mehr Gold (höchstens +10 %), nie XP. S.shadow = {c: {id: t}, s: {id: {t, g, L}}, seeded}.
   4. Tägliche Quest: 3 Tagesziele bis Mitternacht. Geschafft = Truhe. Verpasst = kurze Straf-Quest am nächsten Tag;
      solange sie offen ist, gibt es keine Quest-Truhe. Nichts geht verloren. S.dq = {start, chk, won: {Tag: 1}, pen}.
   5. (2.24) Prüfungen & Titel: je Attribut 5 Stufen (ab Level 40/55/65/80/90). Das System stellt eine 7-Tage-Prüfung,
      bestanden = Titel + Wappen + epische Truhe. S.job = {got: {Attribut: Stufe}, act, next, title}.
   Alle System-Funktionen lassen sich unter Einstellungen → System einzeln oder gemeinsam abschalten (S.settings.sl).
   Begriffe im Code allgemein; eigene Namen und Bilder der Rivalen bleiben auf dem Gerät. */
const SL_FEATS = [["win", "System-Fenster", "Meldungen, Level-up und Fenster im leuchtenden System-Stil."], ["status", "Statusfenster", "Knopf STATUS auf der Charakterkarte."], ["army", "Schattenarmee", "Überholte Rivalen als Schatten erwecken. Kleiner Gold-Bonus, nie XP."], ["dq", "Tägliche Quest", "Feste Tagesziele bis Mitternacht, sonst Strafzone am nächsten Tag."], ["job", "Prüfungen & Titel", "Prüfungsquests je Attribut mit Titeln und Wappen."], ["gate", "Tore", "Alle 1–2 Tage ein Tor (Rang E–S, selten rot) mit Zeitlimit und Truhe."], ["secret", "Geheime Quests", "Versteckte Aufgaben, die das System erst verrät, wenn du sie erfüllst."]];
function slCfg() { const st = (S && S.settings) || {}, c = Object.assign({ on: true }, st.sl || {}); if (!st.sl) { if (st.sys === false) c.win = false; if (st.dq && st.dq.on === false) c.dq = false; } return c; }
const slOn = k => { if (!S) return false; const c = slCfg(); return c.on !== false && c[k] !== false; };
const sysNum = (v, d) => (+v || 0).toLocaleString("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d });
const sysOn = () => slOn("win");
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
const sysDelta = d => d == null || Math.abs(d) < 0.1 ? "" : `<span class="small" style="color:${d > 0 ? "#6CF0B0" : "#FF9A7A"}" title="${d > 0 ? "steigt" : "sinkt"} (7 Tage)">${d > 0 ? "▲" : "▼"}</span>`;
function sysStatsHtml() {
  return `<div class="sysstats">${sysStats().map(s => `<div class="sysstat"><span><b>${esc(s.ab)}</b><span class="small muted" style="display:block">${esc(typeof duelRole === "function" && duelRole(s.ab) || s.ab)}</span></span><span class="num" style="font-size:24px;font-weight:800;white-space:nowrap">${sysDelta(s.d7)} ${Math.floor(s.L)}</span></div>`).join("")}${typeof baSysStatHtml === "function" ? baSysStatHtml() : ""}</div>`;
}

/* ---------- Statusfenster ---------- */
function openStatus() {
  const m = model(), L = m.level, R = archRef(), lg = leagueOf(R), mod = leagueMod(R), title = S.character.title || rankFor(L)[1], now = Date.now();
  const row = (k, v) => `<dt>${esc(k)}</dt><dd style="margin:0">${v}</dd>`, jt = slOn("job") ? jobTitle() : null, J = S.job && S.job.act;
  let rows2 = "";
  if (slOn("army")) { const sh = shadowInfo(); rows2 += row("Schatten", `${sh.n}${sh.cand ? ` · <span style="color:#7fd6ff">${sh.cand} warten</span>` : ""}`); }
  if (slOn("dq")) { const q = dqState(dayStart(now)); if (q.ids.length) rows2 += row("Quest", dqPenOpen(now) ? `<span style="color:#FF9A7A">Strafzone</span>` : q.done ? "abgeschlossen" : `${q.n} von ${q.ids.length}`); }
  if (slOn("gate") && S.gate && S.gate.cur) { const c = S.gate.cur; rows2 += row("Tor", `<button class="link" data-act="gateopen" style="color:${gateCol(c)}">${esc(gateName(c))}</button>${c.open ? "" : " · offen"}`); }   // 2.31
  if (slOn("secret")) rows2 += row("Geheim", `<button class="link" data-act="secretopen" style="color:#7fd6ff">${SECRETS.filter(q => (S.secret || {})[q.id]).length} / ${SECRETS.length} entdeckt</button>`);
  if (slOn("job") && J) rows2 += row("Prüfung", `${esc(jobLine(J.ab).t[J.st])} · ${now < J.t0 ? "beginnt morgen" : `noch ${Math.max(1, Math.ceil((J.t1 - now) / DAY))} Tage`}`);
  const h = `<div class="syswin sysin">${sysHead("Status")}
    <dl class="sysrow" style="margin:0">${row("Name", `<b>${esc(S.character.name)}</b>`)}${row("Level", `<b class="num" style="font-size:26px">${Math.floor(L)}</b>`)}${slOn("job") ? row("Job", jt ? `<span style="display:inline-flex;align-items:center;gap:8px">${jobEmblem(jt.ab, jt.st, 26)}<b>${esc(jt.name)}</b></span>` : `<span class="muted">Keiner</span>`) : ""}${row("Titel", esc(title))}${row("Rang", `<b>${esc(lg[0] === "L" ? "Legende" : lg[0] + mod)}</b>`)}</dl>
    <div class="sysline"></div>${sysStatsHtml()}
    ${rows2 ? `<div class="sysline"></div><dl class="sysrow" style="margin:0">${rows2}</dl>` : ""}
    <p class="small muted" style="margin:12px 0 0">Die Werte wachsen nur durch echte Aufgaben.</p>
    <div class="btnrow" style="margin-top:14px">${slOn("job") ? `<button class="sysbtn" data-act="jobopen">Prüfungen & Titel</button>` : ""}<button class="sysbtn" data-act="close">Schließen</button></div></div>`;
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
function shadowGold() { if (!slOn("army")) return 0; const X = S && S.shadow; if (!X || !X.s) return 0; let g = 0; for (const id in X.s) g += (SHADOW_GRADES[X.s[id].g] || SHADOW_GRADES[0])[2]; return Math.min(SHADOW_CAP, g); }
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
  const c = S.shadow && slOn("army") ? shadowInfo().cand : 0; if (!c) return "";
  return `<button class="lgsys small" data-act="rankopen" data-id="armee"><span class="sysbang" aria-hidden="true">!</span><span><b>${c === 1 ? "1 Schatten wartet" : c + " Schatten warten"}</b> <span class="muted">aufs Erwecken</span></span></button>`;
}

/* ---------- Tägliche Quest ---------- */
const DQ_DEF = ["ghLymph1", "ghEiweis", "ghWasser"];
const DQ_PEN = ["20 Kniebeugen", "15 Liegestütze", "10 Minuten zügig gehen", "10 Minuten aufräumen", "3 × 30 Sekunden Unterarmstütz"];
const dqOn = () => slOn("dq");   // 2.24: Ziele legt das System fest, keine Auswahl
/* Belohnung nach Serie (2.25, Pauls Wunsch: je anspruchsvoller, desto mehr lohnt sich die Truhe). Die Ziele sind jeden Tag gleich,
   anspruchsvoll ist das Durchhalten: Wert ×1 am ersten Tag, +0,1 je Tag in Folge bis ×2 (ab Tag 11);
   jeder 7. Tag in Folge eine seltene, jeder 30. eine epische Truhe. */
function dqStreakBefore(today) {
  const D = S.dq || {};
  if (D.sd != null) return D.sd === today - DAY ? D.sn || 0 : D.sd === today ? Math.max(0, (D.sn || 1) - 1) : 0;
  let n = 0; for (let d = today - DAY; D.won && D.won[d]; d -= DAY) n++;   // vor 2.25: aus den letzten 40 Tagen
  return n;
}
const dqReward = n => ({ tier: n % 30 === 0 ? 3 : n % 7 === 0 ? 2 : 1, m: 1 + 0.1 * Math.min(Math.max(0, n - 1), 10) });
function dqRewardTxt(n) {
  const r = dqReward(n), nx = [7, 30].map(k => Math.ceil((n + 1) / k) * k).filter(v => v > n), next = Math.min(...nx);
  return { now: `${["", "Truhe", "Seltene Truhe", "Epische Truhe"][r.tier]}${r.m > 1.001 ? " ×" + fmtAmt(Math.round(r.m * 10) / 10) : ""}`, next: next === n ? "" : `Tag ${next}: ${next % 30 === 0 ? "epische" : "seltene"} Truhe` };
}
function dqIds() {
  const all = dayGoals(dayStart(Date.now())).map(g => g[0]), want = DQ_DEF.filter(id => all.includes(id));
  for (const id of all) { if (want.length >= 3) break; if (!want.includes(id) && id !== "ghClean1" && id !== "ghKoffe1") want.push(id); }
  return want.slice(0, 3);
}
function dqState(t0) {
  if (!S || !dqOn()) return { ids: [], f: [], n: 0, done: false };
  const g = Object.fromEntries(dayGoals(t0)), ids = dqIds().filter(id => g[id] != null), f = ids.map(id => clamp(g[id], 0, 1)), n = f.filter(v => v >= 0.999).length;
  return { ids, f, n, done: ids.length > 0 && n === ids.length };
}
const dqPenOpen = (now = Date.now()) => !!(S.dq && S.dq.pen && !S.dq.pen.done && S.dq.pen.day === dayStart(now));
function dqTick(now = Date.now()) {
  if (!S || !S.createdAt || !dqOn()) return null;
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
    const n = dqStreakBefore(today) + 1, rw = dqReward(n), sn0 = S.dq.sn, sd0 = S.dq.sd;
    S.dq.won[today] = 1; S.dq.sn = n; S.dq.sd = today;
    const c = goldCfg().on ? addChest(S, rw.tier, `Tägliche Quest · Tag ${n} in Folge`, rw.m) : null;
    if (c) c.re = { k: "dq", day: today, sn0, sd0 };   // Rücknahme (2.59)
    msgs.push(`<b>Tägliche Quest abgeschlossen</b>${n > 1 ? `<br>Quest-Serie: <b class="num">${n}</b> Tage` : ""}${c ? `<br>Belohnung: ${esc(chestName(c))}` : ""}`); saveState();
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
  h += `<div class="small" style="margin-top:12px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${won ? "✓ Abgeschlossen" : `Noch <b class="num">${dqLeft(now)}</b>`}</span><span class="muted">Belohnung: ${esc(dqRewardTxt(won ? S.dq.sn || 1 : dqStreakBefore(dayStart(now)) + 1).now)}</span></div>`;
  { const n = won ? S.dq.sn || 1 : dqStreakBefore(dayStart(now)) + 1, t = dqRewardTxt(n); h += `<div class="small muted" style="margin-top:4px">${won ? `Quest-Serie: <b class="num">${n}</b> ${n === 1 ? "Tag" : "Tage"}` : n > 1 ? `Quest-Serie läuft: heute Tag <b class="num">${n}</b>` : "Quest-Serie startet heute"}${t.next ? ` · ${esc(t.next)}` : ""}${full ? `<br>Jeder Tag in Folge macht die Truhe wertvoller (+10 % je Tag, bis ×2).` : ""}</div>`; }
  if (!won && full) h += `<p class="small" style="margin:10px 0 0;color:#FF9A7A">Achtung: Wird die Quest bis Mitternacht nicht abgeschlossen, folgt morgen eine Straf-Quest.</p>`;
  return h;
}
function dqCardHtml() {
  if (!S || !dqOn() || !dqState(dayStart(Date.now())).ids.length) return "";
  return `<div class="syswin" style="margin-bottom:14px">${sysHead("Tägliche Quest")}${dqBodyHtml(false)}<button class="link" style="margin-top:8px;color:#7fd6ff" data-act="dqopen">Details</button></div>`;
}
function openDq() {
  openSheet(`<div class="syswin sysin">${sysHead("Tägliche Quest")}${dqBodyHtml(true)}<button class="sysbtn block" style="margin-top:14px" data-act="close">Schließen</button></div>`, { kind: "dq" });
}
function dqLineHtml() {
  if (!S || !dqOn()) return "";
  const now = Date.now(), q = dqState(dayStart(now)); if (!q.ids.length) return "";
  const pen = dqPenOpen(now), won = S.dq && S.dq.won[dayStart(now)];
  return `<button class="lgsys small${pen ? " pen" : ""}" data-act="dqopen"><span class="sysbang" aria-hidden="true">${pen ? "!" : won ? "✓" : "!"}</span><span>${pen ? `<b>Strafzone:</b> ${esc(S.dq.pen.task)}` : won ? `<b>Tägliche Quest geschafft</b>` : `<b>Tägliche Quest</b> <span class="num">${q.n} / ${q.ids.length}</span> <span class="muted">· noch ${dqLeft(now)}</span>`}</span></button>`;
}

/* ---------- Ereignisse ---------- */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act;
  if (a === "sysstatus") openStatus();
  else if (a === "arise") arise([b.dataset.id]);
  else if (a === "ariseall") { if (b.dataset.armed) arise(Object.keys(shadowEnsure().c)); else { b.dataset.armed = "1"; b.textContent = "Wirklich alle?"; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = "Alle erwecken"; } }, 4000); } }
  else if (a === "dqopen") openDq();
  else if (a === "dqpen") { if (S.dq && S.dq.pen) { S.dq.pen.done = Date.now(); saveState(); closeSheet(); render(); toast("<b>Strafzone verlassen</b><br>Die Straf-Quest ist erledigt."); dqTickToast(); } }
});
document.addEventListener("change", e => {
  const t = e.target; if (!t || !t.id || !S) return;
  const mm = /^st-sl-(\w+)$/.exec(t.id); if (!mm) return;
  const c = slCfg(); c[mm[1]] = t.checked; S.settings.sl = c; delete S.settings.sys;
  saveState(); render(); const p = document.querySelector('[data-panel="sys"]'); if (p) p.innerHTML = slSettingsHtml();
});
function slSettingsHtml() {
  const c = slCfg(), sw = (k, name, txt, dis) => `<label class="switch"><span><b>${esc(name)}</b><br><span class="small muted">${esc(txt)}</span></span><input type="checkbox" id="st-sl-${k}" ${c[k] !== false ? "checked" : ""}${dis ? " disabled" : ""}></label>`;
  return `<p class="small muted" style="margin:0">Funktionen im Stil eines Spiel-Systems: Fenster, die mit dir sprechen, Quests, Schatten und Prüfungen. Neue System-Funktionen erscheinen ebenfalls hier.</p>
    ${sw("on", "System aktiv", "Hauptschalter für alle Funktionen unten.")}
    <div style="display:grid;gap:14px;${c.on === false ? "opacity:.5" : ""}">${SL_FEATS.map(f => sw(f[0], f[1], f[2], c.on === false)).join("")}</div>`;
}

/* ---------- Prüfungen & Titel (2.24, Pauls Wunsch: Jobwechsel-Prüfung; Titel und Wappen je Attribut in Stufen) ----------
   Stufe I–V ab Attribut-Level 40/55/65/80/90 (wie die Ränge C, B, A, S, Legende). Ist eine Stufe erreichbar, stellt das System
   die Prüfung (keine Wahl): Beginn am nächsten Morgen, 7 Tage. Ziel: XP in diesem Attribut (Ø-Woche der letzten 4 Wochen
   × 1,15 + 0,1 je Stufe, mindestens 3.000 + 1.500 je Stufe) an mindestens 4 aktiven Tagen. Bestanden (auch vorzeitig) =
   Titel + Wappen + Truhe, der neue Titel wird getragen. Truhe ab 2.25 nach Schwierigkeit: Stufe I–II episch, III–IV legendär,
   V mythisch; Wert ×1 bis ×3 nach Ziel ÷ übliche Woche (Ø der 4 Wochen vor der Prüfung, mindestens 1.000 XP). Nicht bestanden = neue Prüfung frühestens nach 3 Tagen. */
const JOB_AT = [40, 55, 65, 80, 90], ROMAN = ["I", "II", "III", "IV", "V"], JOB_DAYS = 7, JOB_MINDAYS = 4;
const JOB_LINES = {
  STR: { t: ["Krieger", "Berserker", "Klingenmeister", "Kriegsherr", "Titan"], q: "Kraft" },
  AGI: { t: ["Läufer", "Späher", "Assassine", "Schattenläufer", "Sturmläufer"], q: "Ausdauer" },
  VIT: { t: ["Zäher", "Wächter", "Paladin", "Unzerstörbarer", "Unsterblicher"], q: "Gesundheit" },
  INT: { t: ["Magier", "Stratege", "Erzmagier", "Großmeister", "Weiser"], q: "Status" },
  PER: { t: ["Wanderer", "Fährtenleser", "Jäger", "Meisterjäger", "Herr der Jagd"], q: "Freiheit" }
};
const JOB_COL = ["#C8874A", "#C9D3DE", "#E3AE4A", "#A98BFF", "#45C4FF"];
const jobLine = ab => JOB_LINES[ab] || { t: ["Novize", "Adept", "Experte", "Meister", "Großmeister"], q: ab };
function jobEnsure() { S.job = S.job || { got: {}, act: null, next: 0, title: null }; S.job.got = S.job.got || {}; return S.job; }
/* Wappen: Schild mit Zeichen des Attributs, Farbe und Ziffer nach Stufe (st = 0–4) */
function jobEmblem(ab, st, size = 40, locked) {
  const c = locked ? "#4A5568" : JOB_COL[st] || JOB_COL[0], g = "#E6F5FF";
  const sym = {
    STR: `<path d="M22 46 L42 22 M38 20 L44 26 M20 40 L26 46 M19 49 l4 -4" stroke="${g}" stroke-width="3.2" stroke-linecap="round" fill="none"/>`,
    AGI: `<path d="M19 42 C26 40 32 33 34 22 C37 30 41 36 46 38 C40 40 34 44 30 50 M24 47 C29 45 33 43 36 40" stroke="${g}" stroke-width="2.8" stroke-linecap="round" fill="none"/>`,
    VIT: `<path d="M32 48 C22 41 18 36 18 30 C18 25 22 22 26 22 C29 22 31 24 32 26 C33 24 35 22 38 22 C42 22 46 25 46 30 C46 36 42 41 32 48 Z" fill="${g}"/>`,
    INT: `<path d="M20 24 L32 28 L44 24 L44 44 L32 48 L20 44 Z M32 28 L32 48" stroke="${g}" stroke-width="2.6" fill="none" stroke-linejoin="round"/>`,
    PER: `<path d="M17 35 C22 27 27 24 32 24 C37 24 42 27 47 35 C42 43 37 46 32 46 C27 46 22 43 17 35 Z" stroke="${g}" stroke-width="2.6" fill="none"/><circle cx="32" cy="35" r="5" fill="${g}"/>`
  }[ab] || `<circle cx="32" cy="35" r="9" fill="${g}"/>`;
  return `<svg class="jobemb${!locked && st >= 4 ? " glow" : ""}" width="${size}" height="${Math.round(size * 1.125)}" viewBox="0 0 64 72" aria-hidden="true"><path d="M32 3 L58 12 V34 C58 52 46 63 32 69 C18 63 6 52 6 34 V12 Z" fill="#0B1B36" stroke="${c}" stroke-width="4"/>${locked ? `<path d="M26 34 V29 a6 6 0 0 1 12 0 V34 M24 34 H40 V45 H24 Z" stroke="#7A8599" stroke-width="2.6" fill="none"/>` : sym}<text x="32" y="63" text-anchor="middle" font-size="10" font-weight="800" fill="${c}">${locked ? "" : ROMAN[st]}</text></svg>`;
}
/* Attribute mit Zuordnung (STR, AGI, VIT, INT, PER) */
const jobAttrs = () => sysStats().filter(s => JOB_LINES[s.ab]);
function jobXp(aid, t0, t1) {
  let x = 0; const days = new Set();
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.his || e.t < t0 || e.t >= t1) continue; for (const [id, v] of e.xa || []) if (id === aid) { x += v; if (v > 0) days.add(dayStart(e.t)); } }
  return { x, days: days.size };
}
function jobGoal(aid, st, now) { const avg = jobXp(aid, now - 28 * DAY, now).x / 4; return Math.max(3000 + 1500 * st, Math.round(avg * (1.15 + 0.1 * st) / 500) * 500); }
const JOB_TIER = [3, 3, 4, 4, 5];
function jobNorm(A) { if (A.norm == null) A.norm = Math.max(0, jobXp(A.id, (A.at || A.t0) - 28 * DAY, A.at || A.t0).x / 4); return A.norm; }
function jobReward(A) { const r = A.goal / Math.max(1000, jobNorm(A)); return { tier: JOB_TIER[A.st] || 3, m: clamp(Math.round(r * 10) / 10, 1, 3), r: A.goal / Math.max(1, jobNorm(A)) }; }
const jobRewardName = A => { const w = jobReward(A); return chestName({ tier: w.tier, m: w.m }); };
function jobTitle() {
  const J = S && S.job; if (!J || !J.title) return null; const [aid, st] = J.title.split(":"), a = jobAttrs().find(x => x.id === aid);
  if (!a || !(J.got[aid] > +st)) return null; return { id: aid, ab: a.ab, st: +st, name: jobLine(a.ab).t[+st] };
}
const jobTitleName = () => (slOn("job") && jobTitle() ? jobTitle().name : "");
function jobTick(now = Date.now()) {
  if (!S || !S.createdAt || !slOn("job")) return null;
  const J = jobEnsure(), msgs = [];
  if (J.act) {
    const A = J.act, r = jobXp(A.id, A.t0, Math.min(now, A.t1)), line = jobLine(A.ab);
    if (now >= A.t0 && r.x >= A.goal && r.days >= JOB_MINDAYS) {
      const re = { k: "job", act: JSON.parse(JSON.stringify(A)), got: J.got[A.id] || 0, title: J.title, next: J.next };   // Rücknahme (2.59)
      J.got[A.id] = A.st + 1; J.title = `${A.id}:${A.st}`; J.act = null; J.next = dayStart(now) + DAY;
      const rw = jobReward(A), c = goldCfg().on ? addChest(S, rw.tier, `Prüfung bestanden: ${line.t[A.st]}`, rw.m) : null; if (c) c.re = re;
      msgs.push(`<b>Prüfung bestanden</b><br>Neuer Titel: <b>${esc(line.t[A.st])}</b> (${esc(A.ab)} ${ROMAN[A.st]})${c ? `<br>Belohnung: ${esc(chestName(c))}` : ""}`);
    } else if (now >= A.t1) {
      J.act = null; J.next = now + 3 * DAY;
      msgs.push(`<b>Prüfung nicht bestanden</b><br>${esc(line.t[A.st])}: ${fmt(Math.max(0, r.x))} von ${fmt(A.goal)} XP, ${r.days} von ${JOB_MINDAYS} Tagen.<br>Das System stellt frühestens in 3 Tagen eine neue Prüfung.`);
    }
  }
  if (!J.act && now >= (J.next || 0)) {
    const c = jobAttrs().map(a => ({ a, st: J.got[a.id] || 0 })).filter(x => x.st < 5 && x.a.L >= JOB_AT[x.st]).sort((p, q) => p.st - q.st || q.a.L - p.a.L)[0];
    if (c) {
      const t0 = dayStart(now) + DAY, line = jobLine(c.a.ab);
      J.act = { id: c.a.id, ab: c.a.ab, st: c.st, t0, t1: t0 + JOB_DAYS * DAY, goal: jobGoal(c.a.id, c.st, now), at: now, norm: Math.max(0, jobXp(c.a.id, now - 28 * DAY, now).x / 4) };
      msgs.push(`<b>Prüfungsquest</b><br>Der Weg zum Titel <b>${esc(line.t[c.st])}</b> (${esc(c.a.ab)} ${ROMAN[c.st]}).<br>Beginnt morgen · 7 Tage · ${fmt(J.act.goal)} XP in ${esc(line.q)}${goldCfg().on ? `<br>Belohnung: ${esc(jobRewardName(J.act))}` : ""}`);
    }
  }
  if (msgs.length) saveState();
  return msgs.length ? msgs : null;
}
function jobTickToast() { try { const m = jobTick(); if (m) setTimeout(() => toast(m.join("<br><br>")), 1400); } catch (e) {} }
function jobActHtml(full) {
  const A = S.job && S.job.act; if (!A) return "";
  const now = Date.now(), line = jobLine(A.ab), r = jobXp(A.id, A.t0, Math.min(now, A.t1)), started = now >= A.t0;
  const px = clamp(r.x / A.goal, 0, 1), pd = clamp(r.days / JOB_MINDAYS, 0, 1), left = Math.max(0, A.t1 - now);
  return `<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">${jobEmblem(A.ab, A.st, 44)}<div><div class="small muted">Prüfung · ${esc(A.ab)} ${ROMAN[A.st]}</div><b style="font-size:18px">${esc(line.t[A.st])}</b></div></div>
    <div style="display:grid;gap:10px"><div><div style="display:flex;justify-content:space-between;gap:10px"><span>XP in ${esc(line.q)}</span><span class="num">${fmt(Math.max(0, r.x))} / ${fmt(A.goal)}</span></div><div class="sysbar"><i style="width:${(px * 100).toFixed(1)}%"></i></div></div>
      <div><div style="display:flex;justify-content:space-between;gap:10px"><span>Aktive Tage</span><span class="num">${r.days} / ${JOB_MINDAYS}</span></div><div class="sysbar"><i style="width:${(pd * 100).toFixed(1)}%"></i></div></div></div>
    <div class="small" style="margin-top:10px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>${started ? `Noch <b class="num">${Math.floor(left / DAY)} Tage ${Math.floor(left % DAY / 3600e3)} h</b>` : "Beginnt morgen um 0 Uhr"}</span>${goldCfg().on ? `<span class="muted">Belohnung: <b style="color:${CHEST_TIERS[jobReward(A).tier].color}">${esc(jobRewardName(A))}</b></span>` : ""}</div>
    ${full && goldCfg().on ? `<p class="small muted" style="margin:8px 0 0">${(() => { const w = jobReward(A), nm = jobNorm(A); return `Die Stufe bestimmt die Truhe (I–II episch, III–IV legendär, V mythisch), die Härte des Ziels ihren Wert: ${nm >= 1 ? `${fmt(A.goal)} XP sind ${fmtAmt(Math.round(w.r * 10) / 10)}× deine übliche Woche (Ø ${fmt(nm)} XP)` : `In den 4 Wochen davor hattest du keine XP in ${esc(line.q)}`}, also ×${fmtAmt(w.m)} (höchstens ×3).`; })()}</p>` : ""}
    ${full ? `<p class="small" style="margin:8px 0 0;color:#FF9A7A">Wird das Ziel nicht erreicht, stellt das System frühestens nach 3 Tagen eine neue Prüfung.</p>` : ""}`;
}
function openJob() {
  const J = jobEnsure(), cur = jobTitle(), attrs = jobAttrs();
  let h = `<div class="syswin sysin">${sysHead("Prüfungen & Titel")}`;
  h += J.act ? jobActHtml(true) + `<div class="sysline"></div>` : `<p class="small muted" style="margin:0 0 12px">${J.next > Date.now() ? "Das System stellt die nächste Prüfung frühestens am " + esc(fmtShort(J.next)).replace(/\.$/, "") + "." : "Erreicht ein Attribut Level 40, 55, 65, 80 oder 90, stellt das System die nächste Prüfung."}</p>`;
  h += `<div style="display:grid;gap:12px">${attrs.map(a => {
    const line = jobLine(a.ab), got = J.got[a.id] || 0;
    return `<div><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${esc(a.ab)}${typeof duelRole === "function" && duelRole(a.ab) ? " · " + duelRole(a.ab) : ""}</b><span class="small muted num">Level ${Math.floor(a.L)}</span></div>
      <div class="jobrow">${line.t.map((t, k) => { const own = k < got, active = J.act && J.act.id === a.id && J.act.st === k, worn = cur && cur.id === a.id && cur.st === k;
        return `<button class="jobstep${own ? " own" : ""}${worn ? " worn" : ""}" ${own ? `data-act="jobwear" data-id="${esc(a.id)}:${k}"` : "disabled"} aria-label="${esc(t)}${own ? (worn ? ", getragen" : ", tragen") : `, ab Level ${JOB_AT[k]}`}">${jobEmblem(a.ab, k, 34, !own && !active)}<span>${esc(t)}</span><small>${own ? (worn ? "getragen" : "tragen") : active ? "Prüfung" : "ab " + JOB_AT[k]}</small></button>`; }).join("")}</div></div>`; }).join("")}</div>`;
  h += `<p class="small muted" style="margin:12px 0 0">Bestandene Titel bleiben für immer. Tippe auf einen, um ihn zu tragen; er steht dann über deinem Namen.${goldCfg().on ? " Truhen: Stufe I–II episch, III–IV legendär, V mythisch, je härter das Ziel, desto wertvoller (bis ×3)." : ""}</p><button class="sysbtn block" style="margin-top:14px" data-act="close">Schließen</button></div>`;
  openSheet(h, { kind: "job" });
}
function jobLineHtml() {
  if (!S || !slOn("job")) return ""; const A = S.job && S.job.act; if (!A) return "";
  const now = Date.now(), line = jobLine(A.ab), r = jobXp(A.id, A.t0, Math.min(now, A.t1));
  return `<button class="lgsys small" data-act="jobopen"><span class="sysbang" aria-hidden="true">!</span><span><b>Prüfung: ${esc(line.t[A.st])}</b> <span class="muted">· ${now < A.t0 ? "beginnt morgen" : `${fmt(Math.max(0, r.x))} / ${fmt(A.goal)} XP · noch ${Math.max(1, Math.ceil((A.t1 - now) / DAY))} T.`}</span></span></button>`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return;
  if (b.dataset.act === "jobopen") openJob();
  else if (b.dataset.act === "jobwear") { jobEnsure().title = b.dataset.id; saveState(); render(); openJob(); toast(`Titel: <b>${esc(jobTitle()?.name || "")}</b>`); }
});
