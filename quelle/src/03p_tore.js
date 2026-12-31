/* ========== Tore und geheime Quests (2.31, Pauls Wunsch „mehr Solo-Leveling-Gefühl“, Ideen aus 2.23) ==========
   TORE: Das System öffnet alle 1–2 Tage (7 Uhr) ein Tor mit Rang E bis S. Du hast 24 Stunden, um einzutreten; danach läuft die Zeit
   (E/D 1 Tag, C/B 2 Tage, A/S 3 Tage). Ziel: XP insgesamt oder in einem Attribut = Ø-Tag der letzten 14 Tage × Tage × Faktor
   (E 0,6 · D 0,8 · C 1,0 · B 1,15 · A 1,3 · S 1,5). Geschafft = Truhe nach Rang (E/D gewöhnlich, C/B selten, A episch, S legendär).
   Ein normales Tor darfst du jederzeit verlassen, ohne Strafe. Seltenes ROTES TOR (7 %): 1 Tag, Ziel × 1,3, kein Zurück nach dem
   Eintreten, Truhe eine Stufe höher und doppelt wert; scheitert es, wartet am nächsten Tag eine Straf-Quest. Nie XP oder Level.
   S.gate = {cur: {rank, red, aid, ab, aname, goal, days, t, open, end}, next, n, red, log: [{t, rank, red, res}]}.
   GEHEIME QUESTS: 12 versteckte Aufgaben mit Rätsel-Hinweis. Das System prüft sie nach jeder Änderung; erfüllt = Fenster + Truhe.
   S.secret = {id: Zeitpunkt}. Beide unter Einstellungen → System abschaltbar ("gate", "secret"). */
const GATE_RANKS = [["E", 25, 1, 0.6, 1, 1, "#9AA4B2"], ["D", 25, 1, 0.8, 1, 1.5, "#7FB2E5"], ["C", 20, 2, 1.0, 2, 1, "#5DBE8B"], ["B", 15, 2, 1.15, 2, 2, "#4DA8FF"], ["A", 10, 3, 1.3, 3, 1.5, "#A98BFF"], ["S", 5, 3, 1.5, 4, 1.5, "#F2A93B"]];   // [Rang, Chance %, Tage, Faktor, Truhe, Wert, Farbe]
const GATE_RED = 0.07, GATE_OPEN_H = 24, GATE_RED_COL = "#FF4F5E";
const rnd = () => (typeof rng === "function" ? rng() : Math.random());
function gateEnsure() { S.gate = S.gate || { cur: null, next: 0, n: 0, red: 0, log: [] }; S.gate.log = S.gate.log || []; return S.gate; }
/* XP im Zeitraum, gesamt (aid leer) oder in einem Attribut (aus e.xa) */
function gateXp(aid, t0, t1) {
  let x = 0; for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.his || e.t < t0 || e.t > t1) continue;
    if (!aid) x += xpOf(e); else for (const [id, v] of e.xa || []) if (id === aid) x += v; }
  return x;
}
const gateAvg = (aid, now) => Math.max(aid ? 500 : 1500, gateXp(aid, now - 14 * DAY, now) / 14);
const gateReward = c => { const R = GATE_RANKS[c.rank]; return { tier: Math.min(5, R[4] + (c.red ? 1 : 0)), m: Math.min(3, R[5] * (c.red ? 2 : 1)) }; };
const gateName = c => `${c.red ? "Rotes Tor" : "Tor"} · Rang ${GATE_RANKS[c.rank][0]}`;
const gateCol = c => c.red ? GATE_RED_COL : GATE_RANKS[c.rank][6];
const gateGoalTxt = c => `${fmt(c.goal)} XP${c.aid ? ` in ${esc(c.aname || "")}${c.ab ? ` (${esc(c.ab)})` : ""}` : ""} in ${c.days} ${c.days === 1 ? "Tag" : "Tagen"}`;
const gateNextSpawn = now => dayStart(now) + (1 + Math.floor(rnd() * 2)) * DAY + 7 * 3600e3;
function gateRoll(now) {
  let x = rnd() * 100, k = 0; while (k < GATE_RANKS.length - 1 && x >= GATE_RANKS[k][1]) { x -= GATE_RANKS[k][1]; k++; }
  const red = rnd() < GATE_RED, st = sysStats(now), a = st.length && rnd() < 0.5 ? st[Math.floor(rnd() * st.length)] : null, R = GATE_RANKS[k], days = red ? 1 : R[2];
  const goal = Math.max(500, Math.round(gateAvg(a && a.id, now) * days * R[3] * (red ? 1.3 : 1) / 100) * 100);
  return { rank: k, red, aid: a ? a.id : null, ab: a ? a.ab : null, aname: a ? a.name : null, goal, days, t: now, open: null, end: null };
}
const gateLeft = ms => { ms = Math.max(0, ms); const d = Math.floor(ms / DAY), h = Math.floor(ms % DAY / 3600e3), mi = Math.floor(ms % 3600e3 / 60e3); return d ? `${d} T ${h} h` : h ? `${h} h ${mi} min` : `${mi} min`; };
function gateTick(now = Date.now()) {
  if (!S || !S.createdAt || !S.rulesV || !slOn("gate")) return null;
  const G = gateEnsure(), msgs = []; let c = G.cur, ch = false;
  const done = res => { G.log.push({ t: now, rank: c.rank, red: !!c.red, res }); if (G.log.length > 60) G.log.shift(); G.cur = c = null; G.next = gateNextSpawn(now); ch = true; };
  if (c && !c.open && now > c.t + GATE_OPEN_H * 3600e3) { done("zu"); msgs.push(`<b>Das Tor hat sich geschlossen</b><br>Du bist nicht eingetreten. Das nächste öffnet sich bald.`); }
  if (c && c.open) {
    const x = gateXp(c.aid, c.open, Math.min(now, c.end));
    if (x >= c.goal) { const w = gateReward(c), nm = gateName(c), red = c.red; G.n = (G.n || 0) + 1; if (red) G.red = (G.red || 0) + 1;
      const snap = JSON.parse(JSON.stringify(c)), chest = goldCfg().on ? addChest(S, w.tier, `${nm} geschlossen`, w.m) : null; if (chest) chest.re = { k: "gate", cur: snap }; done("ok");
      msgs.push(`<b>${red ? "Rotes Tor bezwungen!" : "Tor geschlossen"}</b><br>${esc(nm)}${chest ? `<br>Belohnung: ${esc(chestName(chest))}` : ""}`); }
    else if (now >= c.end) { const red = c.red, nm = gateName(c), goal = c.goal; done("fail");
      if (red && S.dq) { const day = dayStart(now) + DAY; S.dq.pen = { day, task: DQ_PEN[Math.floor(hashStr("gate" + day) * DQ_PEN.length)], done: false }; }
      msgs.push(`<b>Das Tor ist zusammengebrochen</b><br>${esc(nm)}: ${fmt(Math.max(0, x))} von ${fmt(goal)} XP.${red && S.dq ? "<br>Rotes Tor verloren: morgen wartet eine Straf-Quest." : "<br>Nichts geht verloren."}`); }
  }
  if (!G.cur && now >= (G.next || 0)) { G.cur = c = gateRoll(now); ch = true;
    msgs.push(`<b>${c.red ? "Ein rotes Tor ist erschienen!" : "Ein Tor hat sich geöffnet"}</b><br>${esc(gateName(c))} · ${gateGoalTxt(c)}<br>Du hast 24 Stunden, um einzutreten (Startseite oder Status).`); }
  if (ch) saveState();
  return msgs.length ? msgs : null;
}
function gateTickToast() { try { const m = gateTick(); if (m) setTimeout(() => toast(m.join("<br><br>")), 1900); } catch (e) {} }
function gatePortal(c, size = 64) {
  const col = gateCol(c), r = GATE_RANKS[c.rank][0];
  return `<svg class="gateportal${c.red ? " red" : ""}" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><defs><radialGradient id="gp${r}${c.red ? "r" : ""}"><stop offset="0" stop-color="#0B1020"/><stop offset=".55" stop-color="${col}" stop-opacity=".55"/><stop offset="1" stop-color="${col}" stop-opacity=".95"/></radialGradient></defs>
    <ellipse cx="32" cy="32" rx="22" ry="29" fill="url(#gp${r}${c.red ? "r" : ""})" stroke="${col}" stroke-width="3"/><ellipse cx="32" cy="32" rx="13" ry="19" fill="none" stroke="${col}" stroke-opacity=".6" stroke-width="1.5"/>
    <text x="32" y="40" text-anchor="middle" font-family="var(--f-display)" font-weight="800" font-size="22" fill="#fff">${r}</text></svg>`;
}
function gateBodyHtml(full) {
  const G = gateEnsure(), c = G.cur, now = Date.now();
  if (!c) return `<p class="small muted" style="margin:0">Gerade ist kein Tor offen. Das nächste öffnet sich ${G.next > now ? `am ${esc(fmtDay(G.next))} um 7 Uhr` : "gleich"}.</p>`;
  const w = gateReward(c), x = c.open ? gateXp(c.aid, c.open, Math.min(now, c.end)) : 0, p = clamp(x / c.goal, 0, 1);
  let h = `<div style="display:flex;align-items:center;gap:14px;margin-bottom:12px">${gatePortal(c, 60)}<div style="min-width:0"><div class="small muted">${c.red ? `<b style="color:${GATE_RED_COL}">Rotes Tor</b>` : "Tor"} · Rang ${GATE_RANKS[c.rank][0]}</div><b style="font-size:18px">${gateGoalTxt(c)}</b></div></div>`;
  if (c.open) h += `<div><div style="display:flex;justify-content:space-between;gap:10px"><span>Fortschritt</span><span class="num">${fmt(Math.max(0, x))} / ${fmt(c.goal)} XP</span></div><div class="sysbar"><i style="width:${(p * 100).toFixed(1)}%;${c.red ? `background:${GATE_RED_COL}` : ""}"></i></div></div>
    <div class="small" style="margin-top:10px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>Noch <b class="num">${gateLeft(c.end - now)}</b></span>${goldCfg().on ? `<span class="muted">Belohnung: <b style="color:${CHEST_TIERS[w.tier].color}">${esc(chestName(w))}</b></span>` : ""}</div>`;
  else h += `<div class="small" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span>Eintreten noch <b class="num">${gateLeft(c.t + GATE_OPEN_H * 3600e3 - now)}</b> möglich</span>${goldCfg().on ? `<span class="muted">Belohnung: <b style="color:${CHEST_TIERS[w.tier].color}">${esc(chestName(w))}</b></span>` : ""}</div>`;
  if (full) h += `<p class="small muted" style="margin:10px 0 0">${c.red ? `Ein rotes Tor ist selten. <b style="color:${GATE_RED_COL}">Kein Zurück:</b> Einmal betreten, kannst du es nicht verlassen. Schaffst du das Ziel nicht, wartet morgen eine Straf-Quest. Dafür ist die Truhe eine Stufe besser und doppelt so viel wert.` : `Die Zeit läuft erst ab dem Eintreten. Ein normales Tor kannst du jederzeit verlassen, ohne Strafe.`} Gezählt werden die XP deiner Einträge ab dem Eintreten${c.aid ? ` in ${esc(c.aname)}` : ""}.</p>`;
  return h;
}
function openGate() {
  const G = gateEnsure(), c = G.cur, logN = G.log.filter(l => l.res === "ok").length;
  const btns = c && !c.open ? `<button class="sysbtn" data-act="gateenter">Eintreten</button>` : c && c.open && !c.red ? `<button class="sysbtn" data-act="gateleave">Verlassen</button>` : "";
  openSheet(`<div class="syswin sysin${c && c.red ? " sysred" : ""}">${sysHead(c && c.red ? "Rotes Tor" : "Tor")}${gateBodyHtml(true)}
    <div class="small muted" style="margin-top:10px">Geschlossene Tore: <b class="num">${G.n || logN}</b>${G.red ? ` · davon rot: <b class="num">${G.red}</b>` : ""}</div>
    <div class="btnrow" style="margin-top:14px">${btns}<button class="sysbtn" data-act="close">Schließen</button></div></div>`, { kind: "gate" });
}
function gateLineHtml() {
  if (!S || !slOn("gate")) return ""; const c = S.gate && S.gate.cur; if (!c) return "";
  const now = Date.now(), x = c.open ? gateXp(c.aid, c.open, Math.min(now, c.end)) : 0;
  return `<button class="lgsys small${c.red ? " pen" : ""}" data-act="gateopen" style="--gc:${gateCol(c)}"><span class="sysbang" aria-hidden="true" style="color:${gateCol(c)}">◎</span><span><b>${esc(gateName(c))}</b> <span class="muted">· ${c.open ? `${fmt(Math.max(0, x))} / ${fmt(c.goal)} XP · noch ${gateLeft(c.end - now)}` : `offen · eintreten noch ${gateLeft(c.t + GATE_OPEN_H * 3600e3 - now)}`}</span></span></button>`;
}

/* ---------- Geheime Quests ---------- */
const SECRETS = [
  { id: "early", name: "Der frühe Vogel", hint: "Wer zuerst kommt …", desc: "An 3 Tagen den ersten Eintrag zwischen 4 und 7 Uhr gemacht", tier: 2 },
  { id: "moon", name: "Hüter des Mondes", hint: "Sieben Nächte, ein Takt.", desc: "7 Nächte in Folge zwischen 21 und 23 Uhr eingeschlafen", tier: 3 },
  { id: "water", name: "Quelle des Mittags", hint: "Früh getrunken ist halb gewonnen.", desc: "3 Liter Wasser an einem Tag schon vor 14 Uhr", tier: 2 },
  { id: "nocaf", name: "Klarer Kopf", hint: "Drei Tage ganz ohne Hilfe.", desc: "3 Tage in Folge ohne Koffein (an Tagen mit Einträgen)", tier: 2 },
  { id: "iron", name: "Eiserner Wille", hint: "Auch Strafe macht stärker.", desc: "Eine Straf-Quest erledigt", tier: 2 },
  { id: "perfect3", name: "Dreimal vollkommen", hint: "Perfektion ist eine Gewohnheit.", desc: "3 perfekte Tage in Folge", tier: 4 },
  { id: "sets60", name: "Mehr als genug", hint: "Die Dosis ist erreicht – und dann?", desc: "60 harte Sätze in einer Woche (Mo–So)", tier: 3 },
  { id: "double", name: "Zwei auf einen Streich", hint: "Ein Tag, zwei Gegner.", desc: "An einem Tag zwei Rivalen zum ersten Mal überholt", tier: 3 },
  { id: "arise10", name: "Die Armee wächst", hint: "Erhebe dich … zehnmal.", desc: "10 Schatten erweckt", tier: 3 },
  { id: "redgate", name: "Durch das rote Tor", hint: "Manche Tore sind rot.", desc: "Ein rotes Tor bezwungen", tier: 4 },
  { id: "comeback", name: "Phönix", hint: "Fallen ist erlaubt.", desc: "Nach mindestens 3 Tagen Pause wieder 3 Tage in Folge aktiv", tier: 2 },
  { id: "hoard", name: "Drachenhort", hint: "Ein Drache würde neidisch.", desc: "10.000 Gold auf einmal besessen", tier: 3 }
];
const isActEntry = e => !e.his && !e.tilg && !(e.eq && e.eq.auto) && !e.energy && e.k !== "zins";
function secretTests() {
  const out = {}, act = new Set(), first = {}, now = Date.now(), today = dayStart(now);
  for (const mk in LOGS) for (const e of LOGS[mk]) if (isActEntry(e) && e.k === "task") { const d = dayStart(e.t); act.add(d); if (!first[d] || e.t < first[d]) first[d] = e.t; }
  out.early = Object.values(first).filter(t => { const h = hourOf(t); return h >= 4 && h < 7; }).length >= 3;
  const bz = S.nodes.ghBettZt, last = {};
  if (bz) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && !e.his && (bz.src || []).includes(e.task)) { const k = nightKey(e.t); if (!last[k] || e.t > last[k]) last[k] = e.t; }
  { let run = 0, best = 0; const ks = Object.keys(last).map(Number).sort((a, b) => a - b); let prev = null;
    for (const k of ks) { const h = bedHours(last[k]), ok = h >= BED_OK[0] - 1e-9 && h <= BED_OK[1] + 1e-9; run = ok ? (prev != null && Math.round((k - prev) / DAY) === 1 && run ? run + 1 : 1) : 0; prev = k; best = Math.max(best, run); }
    out.moon = best >= 7; }
  const wt = S.nodes.ghWasser ? S.nodes.ghWasser.src || [] : [];
  out.water = wt.length > 0 && [...act].some(d => todaySumUntil(wt, d, d + 14 * 3600e3 - 1) >= 3);
  const kf = S.nodes.ghKoffe1, caf = new Set(); if (kf) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && (kf.src || []).includes(e.task)) caf.add(dayStart(e.t));
  out.nocaf = !!kf && [...act].some(d => d < today && [0, 1, 2].every(k => act.has(d - k * DAY) && !caf.has(d - k * DAY)));
  out.iron = !!(S.dq && S.dq.pen && S.dq.pen.done);
  const perf = new Set(); for (const mk in LOGS) for (const e of LOGS[mk]) if (e.perf) perf.add(e.perf);
  out.perfect3 = [...perf].some(d => perf.has(d - DAY) && perf.has(d - 2 * DAY));
  const T = S.nodes.ghTraini; out.sets60 = false;
  if (T) { let w0 = Infinity; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && ((T.srcParts || [])[0] || []).includes(e.task) && e.t < w0) w0 = e.t;
    if (w0 !== Infinity) for (let w = weekStart(w0); w <= now; w += 7 * DAY) if (trainCov(T, Math.min(now, w + 7 * DAY - 1), w).sets >= 60) { out.sets60 = true; break; } }
  const R = S.rivals || {}, pd = {}; for (const [id, t] of Object.entries(R.passed || {})) if (t > (R.init || 0)) pd[dayStart(t)] = (pd[dayStart(t)] || 0) + 1;
  out.double = Object.values(pd).some(n => n >= 2);
  out.arise10 = Object.keys((S.shadow && S.shadow.s) || {}).length >= 10;
  out.redgate = !!(S.gate && S.gate.red);
  { const ds = [...act].sort((a, b) => a - b); out.comeback = ds.some((d, i) => i >= 3 && Math.round((d - ds[i - 1]) / DAY) >= 4 && ds[i + 1] === d + DAY && ds[i + 2] === d + 2 * DAY); }
  out.hoard = goldCfg().on && rewardStats().bal >= 10000;
  return out;
}
let secretVer = "";
function secretTick() {
  if (!S || !S.createdAt || !S.rulesV || !slOn("secret")) return null;
  const sig = [ver, S.dq && S.dq.pen && S.dq.pen.done, S.gate && S.gate.red, Object.keys((S.shadow && S.shadow.s) || {}).length, Object.keys((S.rivals && S.rivals.passed) || {}).length].join(":");
  if (secretVer === sig) return null; secretVer = sig;
  S.secret = S.secret || {}; const got = [], tst = secretTests(), now = Date.now();
  for (const q of SECRETS) if (!S.secret[q.id] && tst[q.id]) { S.secret[q.id] = now; got.push(q); }
  if (!got.length) return null;
  const msgs = got.map(q => { const c = goldCfg().on ? addChest(S, q.tier, `Geheime Quest: ${q.name}`) : null; if (c) c.re = { k: "sec", id: q.id }; return `<b>Geheime Quest abgeschlossen</b><br>„${esc(q.name)}“ – ${esc(q.desc)}${c ? `<br>Belohnung: ${esc(chestName(c))}` : ""}`; });
  saveState(); return msgs;
}
function secretTickToast() { try { const m = secretTick(); if (m) setTimeout(() => toast(m.join("<br><br>")), 2300); } catch (e) {} }
function openSecrets() {
  const sx = S.secret || {}, n = SECRETS.filter(q => sx[q.id]).length;
  openSheet(`<div class="syswin sysin">${sysHead("Geheime Quests")}<p class="small muted" style="margin:0 0 12px"><span class="erk">Das System verrät sie erst, wenn du sie erfüllst. </span><b class="num" style="color:#E6F5FF">${n} / ${SECRETS.length}</b> entdeckt.</p>
    <div style="display:grid;gap:8px">${SECRETS.map(q => sx[q.id] ? `<div class="secret own"><span class="sysbang" aria-hidden="true">✓</span><span><b>${esc(q.name)}</b><span class="small muted" style="display:block">${esc(q.desc)} · ${esc(fmtShort(sx[q.id]))}</span></span></div>`
      : `<div class="secret"><span class="sysbang" aria-hidden="true">?</span><span><b>???</b><span class="small muted" style="display:block">„${esc(q.hint)}“</span></span></div>`).join("")}</div>
    <button class="sysbtn block" style="margin-top:14px" data-act="close">Schließen</button></div>`, { kind: "secret" });
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, G = () => gateEnsure();
  if (a === "gateopen") openGate();
  else if (a === "secretopen") openSecrets();
  else if (a === "gateenter") { const c = G().cur; if (!c || c.open) return; if (c.red && !armed(b, "Kein Zurück – wirklich?")) return; c.open = Date.now(); c.end = c.open + c.days * DAY; saveState(); closeSheet(); render(); toast(`<b>${c.red ? "Du hast das rote Tor betreten" : "Du hast das Tor betreten"}</b><br>${gateGoalTxt(c)}`); }
  else if (a === "gateleave") { const c = G().cur; if (!c || !c.open || c.red) return; if (!armed(b, "Wirklich verlassen?")) return; G().log.push({ t: Date.now(), rank: c.rank, red: false, res: "raus" }); G().cur = null; G().next = gateNextSpawn(Date.now()); saveState(); closeSheet(); render(); toast("Du hast das Tor verlassen. Das nächste öffnet sich bald."); }
});
