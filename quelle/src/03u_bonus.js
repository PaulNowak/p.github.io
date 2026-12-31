/* ========== ★ Bonus-Attribut (3.15) ==========
   Pauls Idee (17.12.2026): Ein eigenes Attribut für ein persönliches Ziel. Es wird über genau eine Aufgabe gefüllt (freie Einheit, z. B. Minuten),
   beginnt immer bei Level 0 und zählt als echter Bonus auf ein Attribut deiner Wahl (bis 3.166: aufs stärkste) – aber nur so viel, wie man sich mit Gold erarbeitet hat:
   Bonus = Wertung % × min(Level, Reife-Grenze). Konzept: claude/grind-konzept-bonus-attribut.md.
   - Freischalten 20.000 Gold (Reife bis Level 10, Ruhegrenze 30 Tage inklusive). Wertung fest 20 % (3.154).
   - Reife: nächste Stufe erst kaufbar, wenn das Level die Grenze erreicht hat („Durchbruch“). Ruhegrenze jederzeit.
   - Ruhen statt Verfall: ohne Eintrag länger als die Ruhegrenze zählt der Bonus 0, das Level bleibt.
   - Nachlass: jeder Tag mit Turnierform ≥ 80 % (um Mitternacht abgerechnet) ist ein „starker Tag“. Tag 1–100: 50 % × (1 − e^(−n/50)),
     danach je starker Tag ein fester kleiner Betrag (0,038 % des Listenpreises), kostenlos erst nach 1.600 starken Tagen.
   - XP kommen aus dem Verlauf (Menge × XP je Einheit × Zufallsfaktor), dadurch wirken Rückgängig, Datum ändern und Backup von selbst.
   Gold kauft nie Level: ohne Übung bleibt der Bonus 0. */
const BA = {
  unlock: 20000,
  /* 3.199 (Pauls Wunsch): auch über Level 100, neue Stufen 25 % aufwändiger – Reife 110–150, jede Stufe ×1,25 teurer als die vorige */
  R: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150], RP: [0, 4000, 8000, 14000, 22000, 35000, 50000, 70000, 95000, 125000, 156000, 195000, 244000, 305000, 381000],
  /* 3.154 (Pauls Hinweis „doppelter Debuff“): Wertung fest 20 % – kein Ausbau mehr. Vorher 1 % → 20 % für 465.000 Gold; mit kleinem Level
     und kleinem Anteil kam am Anfang fast nichts an. Jetzt bringt jedes geübte Level sofort 0,2 Bonus-Level; Gold geht in Reife und Ruhegrenze. */
  W: [20], WP: [0],
  Z: [30, 45, 60, 90, 120, 180], ZP: [0, 2000, 4000, 8000, 15000, 25000],
  strongW: 0.8,
  MS: [[10, "Lehrling", 2, 1], [25, "Geselle", 3, 1], [50, "Adept", 4, 1], [75, "Meister", 5, 1], [100, "Großmeister", 5, 3]],
  UNITS: [["Minuten", "Min", 120000, 5], ["Stunden", "Std", 2000, 0.25], ["Mal", "Mal", 2000, 1], ["Seiten", "Seiten", 40000, 1], ["Kilometer", "km", 10000, 1]]
};
const baF = v => (Math.round((v || 0) * 100) / 100).toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });   // Bonus mit 2 Stellen
const baOn = () => !!(S && S.ba && S.ba.on);
/* 3.138 (Pauls Wunsch): Vorbereiten – das Bonus-Attribut lässt sich schon vor dem Freischalten kostenlos einrichten und üben.
   Einträge werden ab dem Einrichten gesammelt (Level „vorgemerkt“), zählen aber erst nach dem Freischalten: Bonus, Fähigkeitspunkte,
   Abzeichen und Level-Truhen gibt es nur freigeschaltet (für schon erreichte Level keine nachträglichen Truhen). */
const baPre = () => !!(S && S.ba && S.ba.pre && !S.ba.on);
const baCfg = () => baOn() || baPre();
const baTask = () => baCfg() && S.tasks[S.ba.task] ? S.tasks[S.ba.task] : null;
const baPerUnit = () => 1e6 / Math.max(1, +S.ba.mastery || 1);
const baIsEntry = e => e && e.k === "task" && baCfg() && e.task === S.ba.task && e.t >= (S.ba.t0 || 0) - 1000;   // erst ab Freischalten bzw. Neuausrichtung
const baXpOf = e => baIsEntry(e) ? Math.max(0, +e.a || 0) * baPerUnit() * (e.m || 1) : 0;

/* 3.68 (Pauls Wunsch): Level mit abnehmendem Grenznutzen wie beim Vermögen (Log-Skala). Level = 100 × ln(1 + XP/u) ÷ ln(1 + 10⁶/u),
   u = 10⁶ ÷ BA_K. Oben bringt jede Verdopplung der Übung gleich viel (≈ 20 Level wie beim Vermögen), am Anfang geht es schnell,
   bei 0 beginnt es bei Level 0. Meisterschaft (Level 100) bleibt bei der eingestellten Menge. */
const BA_K = 31, BA_U = 1e6 / BA_K, BA_LN = Math.log(1 + BA_K);
/* 3.199 (Pauls Wunsch): über Level 100 bis 150 (LV_MAX) weiter auf derselben Kurve, jedes Level darüber braucht aber 25 % mehr XP */
const BA_MAX = 150, BA_UP = 1.25;
const baLv0 = x => 100 * Math.log(1 + Math.max(0, x) / BA_U) / BA_LN, baXp0 = L => BA_U * (Math.exp(L / 100 * BA_LN) - 1);
const baLvOfXp = x => x <= 1e6 ? baLv0(x) : baLv0(1e6 + (x - 1e6) / BA_UP);
const baXpOfLv = L => L <= 100 ? baXp0(L) : 1e6 + BA_UP * (baXp0(L) - 1e6);
/* Summen aus dem Verlauf (zwischengespeichert bis zur nächsten Änderung) */
let baMem = { ver: -1 };
function baStats() {
  if (baMem.ver === ver && baMem.S === S) return baMem.v;
  const v = { xp: 0, amt: 0, n: 0, last: null };
  if (baCfg()) for (const mk in LOGS) for (const e of LOGS[mk]) if (baIsEntry(e)) { v.xp += baXpOf(e); v.amt += +e.a || 0; v.n++; if (v.last == null || e.t > v.last) v.last = e.t; }
  v.L = Math.min(BA_MAX, baLvOfXp(v.xp));
  baMem = { ver, S, v }; return v;
}
const baLevel = () => baStats().L;
function baStatsRaw() { let xp = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (baIsEntry(e)) xp += baXpOf(e); return { xp }; }
function baPrepare(cfg) {   // 3.138: kostenlos einrichten, zählt erst nach dem Freischalten
  const now = Date.now(), tid = "ba" + uid();
  if (!S.tags.bonus) S.tags.bonus = "★ Bonus-Attribut";
  S.tasks[tid] = { id: tid, order: Object.keys(S.tasks).length, since: now, name: cfg.task, tag: "bonus", unit: cfg.unit, step: cfg.step || 1, limit: null, count: 0, prio: false, desc: `★ ${cfg.name}: wird für dein Bonus-Attribut gesammelt – zählt ab dem Freischalten`, links: [], synced: true, ba: true };
  S.ba = { on: false, pre: true, name: cfg.name, ab: cfg.ab, task: tid, mastery: cfg.mastery, t0: now, w: 0, r: 0, z: 0, best: 0, bt: 0 };
  touch(); saveState();
}
const baCap = () => BA.R[(S.ba && S.ba.r) || 0];
const baW = () => BA.W[0] / 100;   // 3.154: fest
const baRestDays = () => BA.Z[(S.ba && S.ba.z) || 0];
/* Ruht der Bonus? (Tage seit dem letzten Eintrag, bzw. seit dem Start, wenn noch nichts eingetragen ist) */
function baRest(now = Date.now()) {
  if (!baOn()) return { rest: false };
  const st = baStats(), from = st.last != null ? st.last : (S.ba.t0 || now), days = (now - from) / DAY, lim = baRestDays();
  return { rest: st.n > 0 && days > lim, days, left: Math.max(0, lim - days), lim };
}
/* ---------- ★ Überwindung (3.236, Pauls Wunsch 30.12.2026) ----------
   „Die Umsetzung des Bonus-Attributs ist mir sehr wichtig und es ist auch ziemlich schwer, sich zu überwinden, deshalb würde ich es auch gern
   nennenswert temporär für das Duelllevel zählen lassen.“ – Der dauerhafte Bonus aufs Attribut bleibt, wie er ist.
   - Wer an einem Tag genug übt, kämpft bis zum Ende des nächsten Tages stärker: +2 Duelllevel, ab 3 Tagen in Folge +3, ab 7 Tagen +4.
   - „Genug“ = die Hälfte deiner üblichen Menge (Median deiner Übungstage der letzten 28 Tage, ab 3 Übungstagen), mindestens ein Schritt und
     mindestens Meisterschafts-Menge ÷ 12.000 (bei 2.000 Stunden = 10 Minuten). Die volle übliche Menge würde an der Hälfte aller Tage scheitern.
   - Wirkt im Turnier, im Wochenduell und im Raid (über tourBoosts als Kampfwert; 1 Kampfwert = 1 Duelllevel, nachgemessen für Level 50–80).
     Nicht in Rangliste, Liga-Duell, Lockruf und Raid-Stufen – dort zählt das dauerhafte Niveau. Kein Trank: Lugia und die Regis dämpfen sie nicht.
   - Zählt auch schon beim vorbereiteten Bonus-Attribut: Belohnt wird das Üben, nicht der Kauf.
   Alles wird aus dem Verlauf berechnet, darum wirken Rückgängig, Datum ändern und Backup von selbst. */
const UEB = { st: [[7, 4], [3, 3], [1, 2]], part: 0.5, days: 28, min: 3, floor: 12000, sec: 60, secCap: [[300, 4], [180, 3]] };
/* 3.238 (Paul: „Bei 60 Sek. sollte aber maximal +2 möglich sein“): In Sekunden gemessen begrenzt die Menge des Tages die Stufe – ab 180 höchstens +3, ab 300 +4.
   Ein kurzer Tag hält die Serie, senkt aber nicht, was vom Vortag noch bis Mitternacht gilt. */
const uebSec = () => /^(s|sek\.?|sekunden?|sec|seconds?)$/i.test(String((baTask() || {}).unit || "").trim());
const uebCap = a => { if (!uebSec()) return 4; const x = UEB.secCap.find(c => a >= c[0] - 1e-9); return x ? x[1] : 2; };
const uebCapMin = v => { const x = uebSec() && UEB.secCap.find(c => c[1] === v); return x ? x[0] : 0; };   // Menge am Tag für Stufe v
const uebStage = n => { const x = UEB.st.find(s => n >= s[0]); return x ? x[1] : 0; };
let uebMem = { ver: -1 };
function uebLog() {   // Einträge je Tag [Zeit, Menge], Summe je Tag, nötige Menge je Tag (zwischengespeichert bis zur nächsten Änderung)
  if (uebMem.ver === ver && uebMem.S === S) return uebMem;
  const d = {}, sum = {};
  if (baCfg()) for (const mk in LOGS) for (const e of LOGS[mk]) if (baIsEntry(e) && !e.his && +e.a > 0) { const k = dayStart(e.t); (d[k] = d[k] || []).push([e.t, +e.a]); sum[k] = (sum[k] || 0) + +e.a; }
  return uebMem = { ver, S, d, sum, need: {} };
}
/* So viel muss am Tag day zusammenkommen */
function uebNeed(day) {
  const M = uebLog(); if (M.need[day] != null) return M.need[day];
  const tk = baTask(), step = (tk && +tk.step) || 1, from = dayAdd(day, -UEB.days), a = []; for (const k in M.sum) if (+k >= from && +k < day) a.push(M.sum[k]);
  a.sort((x, y) => x - y); const h = a.length >> 1, med = a.length < UEB.min ? 0 : a.length % 2 ? a[h] : (a[h - 1] + a[h]) / 2;
  const sec = uebSec();   // 3.237 (Paul): in Sekunden gemessen gilt fest „mindestens 60 Sekunden“
  const x = Math.max(sec ? UEB.sec : Math.max(step, (+(S.ba && S.ba.mastery) || 0) / UEB.floor), UEB.part * med);
  return M.need[day] = step >= 1 ? Math.max(1, Math.round(x)) : Math.round(x * 100) / 100;
}
const uebAmt = (day, t = Infinity) => (uebLog().d[day] || []).reduce((s, e) => e[0] <= t ? s + e[1] : s, 0);
/* Stand zum Zeitpunkt t: v = gilt jetzt, tv = was der heutige Tag bringt (gilt bis morgen), n = Serie.
   virt: Tage, die als geübt angenommen werden (für „was wäre, wenn“), jeweils mit der Menge vm, sonst mit der nötigen Mindestmenge */
function uebAt(t = Date.now(), virt = null, vm = 0) {
  const o = { v: 0, tv: 0, n: 0, today: false }; if (!baTask()) return o;
  const d0 = dayStart(t), y = dayAdd(d0, -1), amt = d => { const a = uebAmt(d, t); return virt && virt.includes(d) ? Math.max(a, uebNeed(d), vm) : a; }, ok = d => amt(d) >= uebNeed(d) - 1e-9;
  const run = d => { let n = 0; while (ok(d)) { n++; d = dayAdd(d, -1); } return n; }, val = (d, n) => n ? Math.min(uebStage(n), uebCap(amt(d))) : 0;
  const ny = run(y), nt = ok(d0) ? ny + 1 : 0; o.today = nt > 0; o.n = nt || ny; o.tv = val(d0, nt); o.v = Math.max(o.tv, val(y, ny)); return o;
}
/* Tage von heute bis zum Tag von t, für uebAt(t, …) */
const uebTil = (t, from = dayStart(Date.now())) => { const L = []; for (let d = from; d <= dayStart(t) && L.length < 40; d = dayAdd(d, 1)) L.push(d); return L; };
const uebUnit = () => esc((baTask() || {}).unit || "");
const uebDays = n => `${n} ${n === 1 ? "Tag" : "Tage in Folge"}`;
/* Kurzstand für jetzt: { v, todo, tx } – null ohne Bonus-Attribut */
function uebTeaser(now = Date.now()) {
  if (!baTask()) return null; const u = uebAt(now), d0 = dayStart(now), left = Math.round((uebNeed(d0) - uebAmt(d0, now)) * 100) / 100, m = `${fmtAmt(left)} ${(baTask().unit || "")}`.trim();
  if (u.today) { const nx = UEB.st.slice().reverse().find(s => s[0] > u.n), st = uebStage(u.n), up = st > u.tv ? ` · +${u.tv + 1} mit ${fmtAmt(uebCapMin(u.tv + 1))} ${baTask().unit} heute` : nx ? ` · +${nx[1]} ab Tag ${nx[0]}` : "";
    return { v: u.v, tx: `${u.v > u.tv ? `+${u.v} Duelllevel bis heute 24 Uhr, morgen +${u.tv}` : `+${u.v} Duelllevel bis morgen 24 Uhr`} · ${uebDays(u.n)}${up}` }; }
  const f = uebAt(now, [d0]);
  if (u.v) return { v: u.v, tx: `+${u.v} Duelllevel noch bis heute 24 Uhr · noch ${m} für Tag ${f.n}${f.v > u.v ? ` (+${f.v})` : ""}` };
  return { v: 0, todo: true, tx: `${uebAmt(d0, now) > 0 ? `noch ${m}` : `heute noch nicht geübt – ab ${m}`} warten +${f.v} Duelllevel` };
}
const uebChip = v => `<span class="small num" style="display:inline-block;padding:1px 8px;border-radius:9px;border:1px solid var(--gold);color:var(--gold);white-space:nowrap">★ Überwindung +${v}</span>`;
/* Erklärung auf der Bonus-Seite */
function uebHtml() {
  const now = Date.now(), x = uebTeaser(now); if (!x) return ""; const u = uebAt(now), d0 = dayStart(now), need = uebNeed(d0), amt = uebAmt(d0, now);
  const dots = [...Array(7)].map((_, i) => { const d = dayAdd(d0, i - 6), k = uebAmt(d) >= uebNeed(d) - 1e-9; return `<span style="display:grid;justify-items:center;gap:3px;flex:1"><i style="width:14px;height:14px;border-radius:50%;box-sizing:border-box;${k ? "background:var(--gold)" : `border:2px ${i === 6 ? "dashed var(--gold)" : "solid var(--line)"}`}"></i><span class="small muted" style="font-size:11px">${WD[(new Date(d).getDay() + 6) % 7]}</span></span>`; }).join("");
  return `<section class="sheetcard" style="gap:8px;margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><b>★ Überwindung</b><b class="num" style="color:${u.v ? "var(--gold)" : "var(--muted)"}">${u.v ? `+${u.v} Duelllevel` : "ruht"}</b></div>
    <div style="display:flex">${dots}</div><div class="small"${x.todo ? ` style="color:var(--gold)"` : ""}>${esc(x.tx)}</div>
    <div class="small muted">Heute ${fmtAmt(amt)} von ${fmtAmt(need)} ${uebUnit()}.<span class="erk"> An einem Tag genug üben macht dich bis zum Ende des nächsten Tages stärker: +2 Duelllevel, ab 3 Tagen in Folge +3, ab 7 Tagen +4 – im Turnier, im Wochenduell und im Raid. Genug ist die Hälfte deiner üblichen Menge${uebSec() ? `, mindestens ${UEB.sec} Sekunden. Für +3 brauchst du am Tag ${uebCapMin(3)} Sekunden, für +4 ${uebCapMin(4)}; ein kürzerer Tag hält die Serie und bringt +2` : ""}. In der Rangliste zählt nur dein dauerhaftes Duelllevel.</span></div></section>`;
}
/* Bonus in Level aufs gewählte Attribut */
function baBonus(now = Date.now()) {
  if (!baOn() || !baTask()) return 0;
  if (baRest(now).rest) return 0;
  return baW() * Math.min(baLevel(), baCap());
}
/* 3.168 (Pauls Wunsch): Der Bonus geht auf ein Attribut deiner Wahl (S.ba.to = ID des Attributs), jederzeit und kostenlos umstellbar.
   Solange nichts gewählt ist, zählt er wie bisher aufs stärkste. */
const baToId = () => S && S.ba && S.ba.to && S.nodes[S.ba.to] ? S.ba.to : null;
/* Aus model(): Bonus aufs gewählte Attribut, was über LV_MAX ginge, ins stärkste übrige. Gibt den Zuwachs fürs Charakter-Level zurück. */
function baApply(roots, info, B0, to = baToId()) {   // B0, to: fester Bonus und Ziel für die Simulation (3.151, 3.168)
  let B = 0; try { B = B0 != null ? B0 : baBonus(); } catch (e) { B = 0; }
  if (!(B > 0)) return 0;
  const rs = roots.filter(r => (info[r.id].share || 0) > 0).sort((a, b) => (b.id === to) - (a.id === to) || info[b.id].level - info[a.id].level);
  let add = 0;
  for (const r of rs) { if (B <= 1e-9) break; const i = info[r.id], room = Math.max(0, LV_MAX - i.level), d = Math.min(room, B); if (d <= 0) continue; i.ba = (i.ba || 0) + d; i.level += d; add += d * i.share; B -= d; }
  return add;
}
/* Starke Tage und Nachlass */
const baStrongN = () => ((S && S.baSD) || []).length;
function baDisc(n = baStrongN()) {
  const d100 = 0.5 * (1 - Math.exp(-2));
  return n <= 100 ? 0.5 * (1 - Math.exp(-n / 50)) : Math.min(1, d100 + (n - 100) * (1 - d100) / 1500);
}
const baPrice = list => Math.max(0, Math.round(list * (1 - baDisc())));
const baDayStep = list => baStrongN() >= 100 && baDisc() < 1 ? list * (1 - 0.5 * (1 - Math.exp(-2))) / 1500 : null;
function baSyncStrong() {
  if (!S || !S.tour || typeof tourWDays !== "function") return [];
  const y = dayAdd(dayStart(Date.now()), -1); let h; try { h = tourWDays(y); } catch (e) { return []; }
  const have = new Set(S.baSD || []), add = [];
  for (const k in h) { const d = +k; if (d <= y && h[k].W >= BA.strongW - 1e-9 && !have.has(d)) { add.push([d, h[k].W]); have.add(d); } }
  if (add.length) { S.baSD = [...have].sort((a, b) => a - b); saveState(); }
  return add;
}
/* Aus render(): starke Tage nachtragen, Durchbruch melden */
function baTick() {
  if (!S) return;
  const add = baSyncStrong();
  if (add.length) { const w = add[add.length - 1][1]; setTimeout(() => toast(`💪 <b>Starker Tag</b> · Form ${fmt(w * 100)} %${add.length > 1 ? ` · ${add.length} neue` : ""}<br>★ Nachlass aufs Bonus-Attribut jetzt <b>${fmt1(baDisc() * 100)} %</b> (${baStrongN()} starke Tage)`), 900); }
  if (baOn() && S.ba.r < BA.R.length - 1 && baLevel() >= baCap() - 1e-9 && (S.ba.bt || 0) < baCap()) {
    S.ba.bt = baCap(); saveState();
    setTimeout(() => toast(`★ <b>Grenze erreicht</b> · ${esc(S.ba.name)} Level ${fmt(baCap())}<br>Durchbruch möglich: Reife ${BA.R[S.ba.r + 1]} für ${fmt(baPrice(BA.RP[S.ba.r + 1]))} Gold (Held → ★ Bonus-Attribut)`), 1300);
  }
}
/* Meilensteine */
const baTitle = L => { let t = null; for (const [lv, name] of BA.MS) if (L >= lv) t = name; return t; };
/* Nach einem Eintrag (aus logTask): neue ganze Level → Truhe, Meilensteine → größere Truhe und Titel */
function baOnLog(e) {
  if (!baIsEntry(e) || e.his) return [];
  e.bax = Math.round(baXpOf(e)); if (!baOn()) return [];   // 3.138: vorbereitet – XP vorgemerkt, Truhen erst freigeschaltet
  const st = baStats(), L = Math.floor(st.L + 1e-9), best = S.ba.best || 0, out = [];
  if (L <= best) return out;
  e.bab = best; S.ba.best = L;
  let n = 0;
  for (let lv = best + 1; lv <= L; lv++) {
    const ms = BA.MS.find(x => x[0] === lv);
    if (ms) out.push(addChest(e, ms[2], `★ ${S.ba.name}: ${ms[1]} (Level ${lv})`, ms[3]));
    else if (n < 3) { out.push(addChest(e, 2, `★ ${S.ba.name} Level ${lv}`)); n++; }
  }
  return out;
}
function baUndo(e) {
  if (e.k === "task" && e.bab != null && S.ba) S.ba.best = Math.min(S.ba.best || 0, e.bab);
  if (e.k === "ba" && S.ba) {
    if (e.kind === "r" && S.ba.r === e.lv) S.ba.r = e.lv - 1;
    else if (e.kind === "w" && S.ba.w === e.lv) S.ba.w = e.lv - 1;
    else if (e.kind === "z" && S.ba.z === e.lv) S.ba.z = e.lv - 1;
  }
}
/* Rückgängig nur für die jeweils letzte Stufe eines Pfads; Freischalten ist endgültig */
const baUndoOk = e => e.k !== "ba" || (e.kind !== "unlock" && S.ba && S.ba[e.kind] === e.lv);
function baLogEntry(e) { const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); touch(); saveState(); saveLog(mk); return e; }

/* Kaufen */
function baUnlock(cfg) {
  if (baOn()) return null;
  const price = baPrice(BA.unlock); if (goldBalance() < price) return null;
  const now = Date.now();
  if (baPre() && S.tasks[S.ba.task]) {   // 3.138: aus der Vorbereitung – Aufgabe und gesammelte Einträge zählen ab jetzt
    const pre = S.ba; S.ba = { on: true, name: pre.name, ab: pre.ab, task: pre.task, mastery: pre.mastery, to: pre.to, t0: pre.t0 || now, w: 0, r: 0, z: 0, best: 0, bt: 0, preT: pre.t0 || now };
    S.ba.best = Math.floor(baLvOfXp(baStatsRaw().xp) + 1e-9); baMem = {};
    return baLogEntry({ id: uid(), t: now, k: "ba", kind: "unlock", lv: 0, name: `★ Bonus-Attribut freigeschaltet: ${pre.name}`, g: -price, his: true });
  }
  const tid = "ba" + uid();
  if (!S.tags.bonus) S.tags.bonus = "★ Bonus-Attribut";
  S.tasks[tid] = { id: tid, order: Object.keys(S.tasks).length, since: now, name: cfg.task, tag: "bonus", unit: cfg.unit, step: cfg.step || 1, limit: null, count: 0, prio: false, desc: `★ ${cfg.name}: zählt für dein Bonus-Attribut`, links: [], synced: true, ba: true };
  S.ba = { on: true, name: cfg.name, ab: cfg.ab, task: tid, mastery: cfg.mastery, t0: now, w: 0, r: 0, z: 0, best: 0, bt: 0 };
  return baLogEntry({ id: uid(), t: now, k: "ba", kind: "unlock", lv: 0, name: `★ Bonus-Attribut freigeschaltet: ${cfg.name}`, g: -price, his: true });
}
function baBuy(kind) {
  if (!baOn()) return null;
  const P = { r: BA.RP, w: BA.WP, z: BA.ZP }[kind], cur = S.ba[kind] || 0; if (!P || cur >= P.length - 1) return null;
  if (kind === "r" && baLevel() < baCap() - 1e-9) return null;   // Durchbruch erst an der Grenze
  const price = baPrice(P[cur + 1]); if (goldBalance() < price) return null;
  S.ba[kind] = cur + 1;
  const nm = kind === "r" ? `Reife ${BA.R[cur + 1]} (Durchbruch)` : kind === "w" ? `Wertung ${BA.W[cur + 1]} %` : `Ruhegrenze ${BA.Z[cur + 1]} Tage`;
  return baLogEntry({ id: uid(), t: Date.now(), k: "ba", kind, lv: cur + 1, name: `★ ${S.ba.name}: ${nm}`, g: -price, his: true });
}
/* Was bringt der nächste Kauf je Pfad (in Level Bonus)? */
function baNext() {
  const L = baLevel(), c = baCap(), w = baW(), out = {};
  if (S.ba.r < BA.R.length - 1) { const c2 = BA.R[S.ba.r + 1], p = baPrice(BA.RP[S.ba.r + 1]); out.r = { to: c2, price: p, list: BA.RP[S.ba.r + 1], gain: w * (Math.min(L, c2) - Math.min(L, c)), ok: L >= c - 1e-9 }; }
  if (S.ba.w < BA.W.length - 1) { const w2 = BA.W[S.ba.w + 1] / 100, p = baPrice(BA.WP[S.ba.w + 1]); out.w = { to: BA.W[S.ba.w + 1], price: p, list: BA.WP[S.ba.w + 1], gain: (w2 - w) * Math.min(L, c), ok: true }; }
  if (S.ba.z < BA.Z.length - 1) { const p = baPrice(BA.ZP[S.ba.z + 1]); out.z = { to: BA.Z[S.ba.z + 1], price: p, list: BA.ZP[S.ba.z + 1], ok: true }; }
  const cand = ["r", "w"].filter(k => out[k] && out[k].ok && out[k].gain > 1e-6).sort((a, b) => out[a].price / out[a].gain - out[b].price / out[b].gain);
  out.best = cand[0] || null;
  return out;
}
/* Das Attribut, auf das der Bonus gerade geht */
function baTarget() { const m = model(); let best = null; for (const r of m.roots) { const i = m.info[r.id]; if ((i.ba || 0) > 0 && (!best || i.ba > best.i.ba)) best = { r, i }; } return best; }

/* 3.168: Ziel-Attribut wählen. Der Bonus wandert nur, es ist kein neuer Fortschritt: Rekorde (S.best → Truhen) und gefeierte Level (S.lvMax)
   wandern um denselben Betrag mit. So gibt es keine geschenkten Truhen, und echter Fortschritt danach zählt weiter als Rekord. */
function baSetTo(id) {
  if (!S.ba || !model().roots.some(r => r.id === id)) return false;
  const snap = () => { const m = model(), o = { __char: [m.level, m.level] }; for (const r of m.roots) o[r.id] = [m.info[r.id].ba || 0, m.info[r.id].level]; return o; };
  const v = snap(); S.ba.to = id; touch(); const n = snap();
  for (const M of [S.best, S.lvMax]) if (M) for (const k in n) { const d = n[k][0] - (v[k] ? v[k][0] : 0); if (M[k] == null || Math.abs(d) < 1e-9) continue; M[k] = Math.max(d < 0 ? Math.ceil(M[k] + d - 1e-9) : Math.floor(M[k] + d + 1e-9), Math.floor(n[k][1])); }
  saveState(); return true;
}
/* Was der Bonus je Attribut brächte: Charakter-Level und Kampfwert (Level ohne Bonus als Grundlage) */
function baChoices() {
  const m = model(), B = baBonus(), st = sysStats().map(s => ({ id: s.id, ab: s.ab, name: s.name, L: s.L - (m.info[s.id].ba || 0), share: m.info[s.id].share || 0 }));
  const kw = to => duelF(DUEL_ORDER.map(ab => { const x = st.find(y => y.ab === ab); return x ? clamp(combatL(ab, x.L + (x.id === to ? B : 0)), 1, 200) : 1; })), k0 = B > 0 ? kw(null) : 0;
  const cur = baToId() || (st.slice().sort((a, b) => b.L - a.L)[0] || {}).id;
  return { B, cur, list: st.map(x => Object.assign(x, { on: x.id === cur, dC: B * x.share, dK: B > 0 ? kw(x.id) - k0 : 0 })) };
}
function baChoiceHtml() {
  const c = baChoices(); if (!c.list.length) return "";
  return `<section style="margin-top:14px"><div class="sechead"><h3>Bonus zählt auf</h3><span class="small muted">jederzeit umstellbar</span></div>
    <div class="bapick" role="group" aria-label="Attribut für den Bonus">${c.list.map(x => `<button type="button" data-act="bato" data-id="${esc(x.id)}" aria-pressed="${x.on}"><span><b>${esc(x.name)}</b> <span class="small muted">${esc(x.ab)}</span></span><span class="small num">${c.B > 0 ? `${fmt1(x.L)} → <b>${fmt1(x.L + c.B)}</b>` : fmt1(x.L)}</span>${c.B > 0 ? `<span class="small muted num">Charakter +${baF(x.dC)} · Kampfwert +${baF(x.dK)}</span>` : ""}</button>`).join("")}</div>
    <div class="erk small muted" style="margin:8px 4px 0">${baToId() ? "" : "Noch nichts gewählt: Bis dahin zählt der Bonus auf dein stärkstes Attribut. "}${c.B > 0 ? "Was die Wahl für deine Siegchancen bedeutet, kannst du in der Simulation vergleichen." : "Der Bonus wirkt, sobald dein Bonus-Attribut freigeschaltet ist und Level hat."}</div></section>`;
}
/* ---------- Anzeige ---------- */
const baBarHtml = (L, cap) => { const a = Math.min(L, cap), b = Math.max(0, L - cap);
  return `<div style="position:relative;margin-top:16px"><div style="position:relative;height:10px;border-radius:6px;background:rgba(127,127,127,.18);overflow:hidden"><i style="position:absolute;left:0;top:0;bottom:0;width:${a.toFixed(2)}%;background:var(--gold)"></i><i style="position:absolute;left:${a.toFixed(2)}%;top:0;bottom:0;width:${b.toFixed(2)}%;background:rgba(150,150,150,.5)"></i></div>${cap < 100 ? `<span style="position:absolute;left:calc(${cap}% - 1px);top:-14px;width:2px;height:24px;background:var(--ink);border-radius:1px" aria-hidden="true"></span><span class="small muted num" style="position:absolute;left:${cap}%;top:-17px;transform:translateX(${cap > 85 ? "-105%" : "4px"});white-space:nowrap">Grenze ${cap}</span>` : ""}</div>`; };
function baDiscHtml() {
  const n = baStrongN(), d = baDisc();
  return `<div class="small muted">💪 <b>${fmt(n)}</b> starke ${n === 1 ? "Tag" : "Tage"} (Turnierform ≥ ${fmt(BA.strongW * 100)} %) · Nachlass <b style="color:var(--ok)">${fmt1(d * 100)} %</b>${n < 100 ? ` · nächster starker Tag +${fmt1((baDisc(n + 1) - d) * 100)} %` : d < 1 ? " · ab jetzt je starker Tag ein fester Betrag weniger" : " · alles kostenlos"}</div>`;
}
const baPriceTxt = (list, price) => price < list ? `<s class="muted num">${fmt(list)}</s> ${goldTxt(price)}` : goldTxt(price);
/* Zeile auf der Attribut-Karte (Held) */
function baLineHtml(id) {
  if (!baOn()) return ""; const i = model().info[id]; if (!i || !((i.ba || 0) >= 0.005)) return "";
  return `<div class="small muted bonusline">★ ${esc(S.ba.name)} <b class="num" style="color:var(--gold)">+${baF(i.ba)}</b> Level</div>`;
}
/* ★-Zeile im Statusfenster */
function baSysStatHtml() {
  if (!baOn()) return ""; const L = baLevel(), t = baTarget(), B = baBonus(), rs = baRest();
  return `<div class="sysstat"><span><b style="color:var(--gold)">★ ${esc(S.ba.ab)}</b><span class="small muted" style="display:block">${rs.rest ? "ruht" : B > 0 && t ? `+${baF(B)} auf ${esc(t.r.name)}` : "Bonus-Attribut"}</span></span><span class="num" style="font-size:24px;font-weight:800;white-space:nowrap">${Math.floor(L)}</span></div>`;
}
/* Karte auf der Held-Seite */
function baHomeHtml() {
  if (!S || !(typeof goldCfg === "function" && goldCfg().on)) return "";
  if (baPre()) { const L = baStats().L; return `<section><div class="sechead"><h2>★ ${esc(S.ba.name)}</h2><button class="link" data-act="baopen">Freischalten</button></div><button class="sheetcard" data-act="baopen" style="text-align:left;gap:6px;width:100%"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span class="small muted">Bonus-Attribut · vorbereitet · ${esc(S.ba.ab)}</span><b class="num" style="font-size:24px;color:var(--muted)">${Math.floor(L)}</b></div>${baBarHtml(L, BA.R[0])}<span class="small muted">Level wird vorgemerkt und zählt ab dem Freischalten (${goldTxt(baPrice(BA.unlock))}) ›</span></button></section>`; }   // 3.138
  if (!baOn()) return `<section><div class="sechead"><h2>★ Bonus-Attribut</h2></div><button class="sheetcard" data-act="baopen" style="text-align:left;gap:4px;width:100%"><b>Dein persönliches Ziel als Bonus</b><span class="small muted">Jetzt schon einrichten und üben, freischalten für ${goldTxt(baPrice(BA.unlock))}${baDisc() > 0 ? ` (−${fmt1(baDisc() * 100)} %)` : ""} · zählt auf ein Attribut deiner Wahl ›</span></button></section>`;
  const st = baStats(), L = st.L, c = baCap(), B = baBonus(), rs = baRest(), t = baTarget(), tt = baTitle(L);
  return `<section><div class="sechead"><h2>★ ${esc(S.ba.name)}</h2><button class="link" data-act="baopen">Ausbauen</button></div>
    <div class="sheetcard" style="gap:6px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span class="small muted">${tt ? esc(tt) + " · " : ""}Bonus-Attribut · ${esc(S.ba.ab)}</span><b class="num" style="font-size:24px;color:var(--gold)">${Math.floor(L)}</b></div>
    ${baBarHtml(L, c)}
    <div class="small muted" style="margin-top:4px">${rs.rest ? `💤 ruht seit ${fmt(rs.days - rs.lim)} ${Math.round(rs.days - rs.lim) === 1 ? "Tag" : "Tagen"} – ein Eintrag weckt den Bonus wieder` : B > 0 ? `Bonus <b class="num" style="color:var(--gold)">+${baF(B)}</b> Level${t ? ` auf ${esc(t.r.name)}` : ""} · ${fmt(BA.W[S.ba.w])} % bis Level ${c}` : st.n ? "Noch kein Bonus" : "Trag deine erste Einheit ein"}${!rs.rest && st.n ? ` · ruht in ${fmt(Math.ceil(rs.left))} Tagen ohne Eintrag` : ""}</div>
    ${L >= c - 1e-9 && S.ba.r < BA.R.length - 1 ? `<div class="small" style="color:var(--gold)">Grenze erreicht – Durchbruch möglich</div>` : ""}</div></section>`;
}
/* Schatz → ★ Bonus */
function viewBonusAttr() {
  baSyncStrong();
  let h = "";
  if (baPre()) {   // 3.138: vorbereitet
    const st = baStats(), L = st.L, tk = baTask(), p = baPrice(BA.unlock), can = goldBalance() >= p, per = baPerUnit(), Lf = Math.floor(L), toNext = Lf < BA_MAX ? baXpOfLv(Lf + 1) - st.xp : 0;
    h += `<section class="sheetcard" style="gap:8px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><div><div class="eyebrow">★ Bonus-Attribut · vorbereitet</div><h3 style="margin:0">${esc(S.ba.name)} <span class="muted small">${esc(S.ba.ab)}</span></h3></div><b class="num" style="font-size:28px;color:var(--muted)">${Lf}</b></div>
      ${baBarHtml(L, BA.R[0])}
      <div class="small muted" style="margin-top:4px">${Lf < BA_MAX ? `noch ${fmt(toNext)} XP bis Level ${Lf + 1} · ≈ ${fmtAmt(Math.ceil(toNext / per * 10) / 10)} ${esc(tk ? tk.unit : "")}` : "Höchststufe 150 erreicht"} · insgesamt ${fmtAmt(st.amt)} ${esc(tk ? tk.unit : "")}</div>
      <div class="erk small">Dein Fortschritt wird <b>vorgemerkt</b>: Das Level wächst schon mit, zählt aber erst, wenn du freischaltest. Dann zählt Level ${fmt1(L)} sofort, mit Wertung 20 % bis zur Reife-Grenze ${BA.R[0]}, und die Fähigkeitspunkte kommen in den freien Topf (jetzt ${fmt(typeof baSkAt === "function" ? baSkAt(L) : 0)}).</div>
      <div class="btnrow">${tk ? `<button class="btn" data-act="logsheet" data-id="${esc(tk.id)}" style="flex:1">Eintragen</button>` : ""}<button class="btn" data-act="basetup">Bearbeiten</button></div>
      ${baDiscHtml()}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="num">${baPriceTxt(BA.unlock, p)}</span><button class="btn primary" data-act="baunlockpre"${can ? "" : " disabled"}>${can ? "Freischalten" : `noch ${fmt(Math.max(0, p - goldBalance()))} Gold`}</button></div></section>` + uebHtml() + baChoiceHtml();
    return h;
  }
  if (!baOn()) {
    const p = baPrice(BA.unlock), can = goldBalance() >= p;
    h += `<section class="sheetcard" style="gap:10px"><div class="eyebrow">★ Bonus-Attribut</div><h3 style="margin:0">Dein persönliches Ziel als echter Bonus</h3>
      <div class="erk small muted">Ein eigenes Attribut für etwas, das dir wichtig ist – ein Instrument, eine Sprache, ein Projekt. Du füllst es mit genau einer Aufgabe, es beginnt bei Level 0 und zählt auf ein Attribut deiner Wahl. Wie viel davon zählt, schaltest du mit Gold frei:</div>
      <div class="small"><b>Bonus = Wertung % × Level (höchstens bis zur Reife-Grenze)</b></div>
      <div class="erk small muted">Wertung fest 20 % – jedes Level bringt 0,2 Bonus-Level. Start: Reife bis Level 10, Ruhegrenze 30 Tage. Ohne Übung bleibt der Bonus 0 – Gold allein bringt nie Level.</div>
      <div class="erk small">✨ Dazu <b>bis 220 Fähigkeitspunkte</b> (je Level ≈ 2) in den freien Topf – frei auf jede Fähigkeit verteilbar.</div>
      ${baDiscHtml()}
      <div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="num">${baPriceTxt(BA.unlock, p)}</span><button class="btn primary" data-act="basetup">${can ? "Einrichten & freischalten" : "Schon einrichten"}</button></div>
      <div class="erk small muted">Du kannst es schon jetzt kostenlos einrichten und üben – dein Fortschritt wird vorgemerkt und zählt, sobald du freischaltest.</div></section>`;
    return h;
  }
  const st = baStats(), L = st.L, c = baCap(), B = baBonus(), rs = baRest(), t = baTarget(), nx = baNext(), tk = baTask(), tt = baTitle(L);
  const xpNow = st.xp, Lf = Math.floor(L), toNext = Lf < BA_MAX ? baXpOfLv(Lf + 1) - xpNow : 0, per = baPerUnit(), m = model(), share = t ? (t.i.share || 0) : 0;
  h += `<section class="sheetcard" style="gap:8px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><div><div class="eyebrow">★ Bonus-Attribut${tt ? " · " + esc(tt) : ""}</div><h3 style="margin:0">${esc(S.ba.name)} <span class="muted small">${esc(S.ba.ab)}</span></h3></div><b class="num" style="font-size:30px;color:var(--gold)">${Math.floor(L)}</b></div>
    ${baBarHtml(L, c)}
    <div class="small muted" style="margin-top:4px">${Lf < BA_MAX ? `noch ${fmt(toNext)} XP bis Level ${Lf + 1} · ≈ ${fmtAmt(Math.ceil(toNext / per * 10) / 10)} ${esc(tk ? tk.unit : "")}` : "Höchststufe 150 erreicht"} · insgesamt ${fmtAmt(st.amt)} ${esc(tk ? tk.unit : "")} · je ${esc(tk ? tk.unit : "Einheit")} ${fmt1(per)} XP</div>
    <div class="small">${rs.rest ? `💤 <b>Ruht</b> seit ${fmt(rs.days - rs.lim)} Tagen – ein Eintrag weckt den Bonus wieder.` : B > 0 ? `Bonus <b class="num" style="color:var(--gold)">+${baF(B)}</b> Level${t ? ` auf <b>${esc(t.r.name)}</b>` : ""} → Charakter ≈ +${baF(B * share)}` : st.n ? "Noch kein Bonus." : "Trag deine erste Einheit ein – dann wächst das Level."}</div>
    ${L > c + 1e-9 ? `<div class="small" style="color:var(--gold)">${fmt(L - c)} Level warten über der Grenze ${c}${nx.r ? ` · Durchbruch für ${fmt(nx.r.price)} Gold: +${baF(nx.r.gain)} Bonus` : ""}</div>` : ""}
    <div class="small muted">${!rs.rest && st.n ? `ruht nach ${fmt(rs.lim)} Tagen ohne Eintrag (noch ${fmt(Math.ceil(rs.left))})` : `Ruhegrenze ${fmt(rs.lim)} Tage`}</div>
    <div class="btnrow">${tk ? `<button class="btn primary" data-act="logsheet" data-id="${esc(tk.id)}" style="flex:1">Eintragen</button>` : ""}<button class="btn" data-act="basetup">${tk ? "Bearbeiten" : "Aufgabe festlegen"}</button></div></section>`;
  h += uebHtml() + baChoiceHtml();
  h += `<div class="small" style="margin:10px 4px 0">✨ <b>${fmt(baSkPts())} Fähigkeitspunkte</b> von 220 im freien Topf · ${baSkNext() != null ? `nächster bei Level ${fmt1(Math.ceil(baSkNext() * 10) / 10)}` : "alle erreicht"}</div>`;
  h += `<section class="sheetcard" style="gap:6px;margin-top:12px">${baDiscHtml()}${nx.best ? `<div class="small">Bester nächster Kauf: <b>${nx.best === "r" ? "Reife" : "Wertung"}</b> (+${baF(nx[nx.best].gain)} Bonus für ${fmt(nx[nx.best].price)} Gold)</div>` : ""}</section>`;
  const row = (k, title, now, nx1, sub, dis, why) => {
    const st1 = baDayStep(nx1 ? nx1.list : 0);
    return `<div class="sheetcard" style="gap:6px${nx.best === k ? ";border-color:var(--gold)" : ""}"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><b>${title}</b><span class="small muted num">${now}</span></div>
      <div class="small muted">${sub}</div>
      ${nx1 ? `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span class="small num">→ ${nx1.label} · ${baPriceTxt(nx1.list, nx1.price)}${st1 ? `<span class="muted" style="display:block">jeder starke Tag −${fmtAmt(Math.round(st1 * 10) / 10)} Gold</span>` : ""}</span><button class="btn${nx.best === k ? " primary" : ""}" data-act="babuy" data-id="${k}"${dis ? " disabled" : ""}>${why || "Kaufen"}</button></div>` : `<div class="small" style="color:var(--gold)">Höchste Stufe erreicht</div>`}</div>`; };
  const gold = goldBalance();
  h += `<div style="display:grid;gap:10px;margin-top:12px">`;
  h += row("r", "Reife · Grenze", `bis Level ${c}`, nx.r && Object.assign({ label: `bis Level ${nx.r.to}` }, nx.r), nx.r ? (nx.r.ok ? `Durchbruch möglich: +${baF(nx.r.gain)} Bonus` : `Erst kaufbar, wenn ${esc(S.ba.name)} Level ${c} erreicht (jetzt ${fmt1(L)})`) : "Alles zählt bis Level 100.", nx.r && (!nx.r.ok || gold < nx.r.price), nx.r && !nx.r.ok ? `ab Level ${c}` : nx.r && gold < nx.r.price ? "zu wenig Gold" : "");
  h += row("z", "Ruhegrenze", `${fmt(rs.lim)} Tage`, nx.z && Object.assign({ label: `${nx.z.to} Tage` }, nx.z), "So lange darf eine Pause dauern, bevor der Bonus ruht.", nx.z && gold < nx.z.price, nx.z && gold < nx.z.price ? "zu wenig Gold" : "");
  h += `</div>`;
  h += `<section class="sheetcard" style="gap:6px;margin-top:12px"><b class="small">Meilensteine</b><div class="small muted">${BA.MS.map(([lv, name]) => `${L >= lv ? "✓ " : ""}${lv} ${esc(name)}`).join(" · ")} · jedes neue Level eine Truhe</div>
    <div class="erk small muted">Wertung fest ${BA.W[0]} % · Reife bis ${BA.R.join(" → ")} · Ruhegrenze ${BA.Z.join(" → ")} Tage</div></section>`;
  return h;
}
/* Einrichten / Bearbeiten / Neu ausrichten */
function openBaSetup() {
  const on = baOn(), tk = baTask(), ba = S.ba || {};
  const uDef = BA.UNITS.find(u => tk && u[1] === tk.unit) || BA.UNITS[0];
  const custom = tk && !BA.UNITS.some(u => u[1] === tk.unit);
  const opts = BA.UNITS.map(u => `<option value="${esc(u[1])}" data-m="${u[2]}" data-s="${u[3]}"${!custom && u === uDef ? " selected" : ""}>${esc(u[0])}</option>`).join("") + `<option value="__own"${custom ? " selected" : ""}>Eigene Einheit</option>`;
  const pre = baPre();
  const h = `${sheetHead(on || pre ? "★ " + esc(ba.name) : "★ Bonus-Attribut einrichten", on ? "Bearbeiten oder neu ausrichten" : pre ? "Vorbereitet · zählt ab dem Freischalten" : `Freischalten ${fmt(baPrice(BA.unlock))} Gold – einrichten geht schon vorher`)}
    <form data-form="basetup" style="display:grid;gap:14px">
      <div class="grid2"><div class="field"><label for="ba-name">Name des Attributs</label><input class="input" id="ba-name" value="${esc(ba.name || "")}" placeholder="z. B. Gitarre" required></div>
        <div class="field"><label for="ba-ab">Kürzel</label><input class="input" id="ba-ab" value="${esc(ba.ab || "")}" maxlength="4" placeholder="GIT"></div></div>
      <div class="field"><label for="ba-task">Aufgabe (genau eine)</label><input class="input" id="ba-task" value="${esc(tk ? tk.name : "")}" placeholder="z. B. Gitarre üben"></div>
      <div class="grid2"><div class="field"><label for="ba-unit">Einheit</label><select class="input" id="ba-unit">${opts}</select></div>
        <div class="field"><label for="ba-own">Eigene Einheit</label><input class="input" id="ba-own" value="${esc(custom ? tk.unit : "")}" placeholder="z. B. Lektionen"></div></div>
      <div class="field"><label for="ba-mas">Menge bis Meisterschaft (Level 100)</label><input class="input num" id="ba-mas" inputmode="decimal" value="${esc(fmtAmt(ba.mastery || uDef[2]))}"></div>
      <div class="small muted" id="ba-hint"></div>
      ${on ? `<div class="small muted">Name und Kürzel ändern sich sofort. Ändern sich Aufgabe, Einheit oder Menge bis Meisterschaft, wird das Attribut <b>neu ausgerichtet</b>: Das Level beginnt wieder bei 0, deine gekauften Stufen bleiben.</div>` : `<div class="small muted">Das Level beginnt immer bei 0. Gekauft wird endgültig.</div>`}
      ${pre ? `<div class="small muted">Ändern sich Aufgabe, Einheit oder Menge bis Meisterschaft, beginnt das vorgemerkte Level wieder bei 0.</div>` : ""}
      <div class="btnrow">${on || pre ? `<button class="btn primary" type="submit" style="flex:1">Speichern</button>` : `<button class="btn" type="submit" data-mode="pre" style="flex:1">Kostenlos vorbereiten</button><button class="btn primary" type="submit" data-mode="buy" style="flex:1"${goldBalance() >= baPrice(BA.unlock) ? "" : " disabled"}>Für ${fmt(baPrice(BA.unlock))} freischalten</button>`}</div></form>`;
  openSheet(h, { kind: "basetup" });
  const upd = () => { const sel = $("#ba-unit"), o = sel.selectedOptions[0], own = sel.value === "__own", mas = parseNum($("#ba-mas").value) || 0, u = own ? ($("#ba-own").value.trim() || "Einheiten") : sel.value;
    $("#ba-own").closest(".field").style.opacity = own ? "1" : ".45";
    if (mas > 0) { const per = 1e6 / mas, d = mas / 2000 * 365 / 365; const yr = lvMas => { const x = baXpOfLv(lvMas); return x / per; };
      $("#ba-hint").innerHTML = `Je ${esc(u)} ${fmt1(per)} XP · Level 10 nach ${fmtAmt(Math.round(yr(10)))} · 50 nach ${fmtAmt(Math.round(yr(50)))} · 80 nach ${fmtAmt(Math.round(yr(80)))} · 100 nach ${fmtAmt(mas)} ${esc(u)}`; } };
  $("#ba-unit").addEventListener("change", () => { const o = $("#ba-unit").selectedOptions[0]; if (o && o.dataset.m) $("#ba-mas").value = fmtAmt(+o.dataset.m); upd(); });
  $("#ba-mas").addEventListener("input", upd); $("#ba-own").addEventListener("input", upd); upd();
}
function saveBaSetup(btn) {
  const name = $("#ba-name").value.trim(); if (!name) { toast("Bitte gib dem Attribut einen Namen."); return; }
  const ab = ($("#ba-ab").value.trim() || name.replace(/[^A-Za-zÄÖÜäöü]/g, "").slice(0, 3)).toUpperCase().slice(0, 4) || "BON";
  const sel = $("#ba-unit"), own = sel.value === "__own", unit = own ? ($("#ba-own").value.trim() || "Einheiten") : sel.value;
  const step = own ? 1 : +(sel.selectedOptions[0].dataset.s || 1), mastery = parseNum($("#ba-mas").value);
  if (!(mastery > 0)) { toast("Bitte gib die Menge bis zur Meisterschaft an."); return; }
  const task = $("#ba-task").value.trim() || name;
  if (!baOn() && !baPre() && btn && btn.dataset && btn.dataset.mode === "pre") { baPrepare({ name, ab, task, unit, step, mastery }); closeSheet(); render(); toast(`★ <b>${esc(name)}</b> vorbereitet<br>Trag „${esc(task)}“ ein – dein Fortschritt wird vorgemerkt und zählt ab dem Freischalten.`); return; }   // 3.138
  if (!baOn() && !baPre()) {
    if (!armed(btn, `Endgültig für ${fmt(baPrice(BA.unlock))} freischalten?`)) return;
    const e = baUnlock({ name, ab, task, unit, step, mastery }); if (!e) { toast("Nicht genug Gold."); return; }
    closeSheet(); render(); toast(`★ <b>${esc(name)}</b> freigeschaltet · ${goldTxt(e.g)}<br>Trag unter Erledigen „${esc(task)}“ ein – jedes Level zählt.`); return;
  }
  const tk = baTask(), changed = !tk || tk.name !== task || tk.unit !== unit || Math.abs((+S.ba.mastery || 0) - mastery) > 1e-9;
  if (changed && baStats().n > 0 && !armed(btn, "Neu ausrichten? Level beginnt bei 0")) return;
  S.ba.name = name; S.ba.ab = ab;
  if (changed) {
    if (tk) Object.assign(tk, { name: task, unit, step });
    else { const tid = "ba" + uid(); S.tasks[tid] = { id: tid, order: Object.keys(S.tasks).length, since: Date.now(), name: task, tag: "bonus", unit, step, limit: null, count: 0, prio: false, desc: `★ ${name}: zählt für dein Bonus-Attribut`, links: [], synced: true, ba: true }; S.ba.task = tid; if (!S.tags.bonus) S.tags.bonus = "★ Bonus-Attribut"; }
    S.ba.skp = typeof baSkPts === "function" ? baSkPts() : 0;   // 3.74: verdiente Fähigkeitspunkte bleiben
    S.ba.mastery = mastery; S.ba.t0 = Date.now(); S.ba.best = 0; S.ba.bt = 0;
  } else if (tk) tk.desc = `★ ${name}: zählt für dein Bonus-Attribut`;
  touch(); saveState(); closeSheet(); render(); toast(changed ? `★ ${esc(name)} neu ausgerichtet – Level 0, deine Stufen bleiben.` : "Gespeichert.");
}
/* Abzeichen */
BADGES.push(
  { id: "ba1", icon: "★", name: "Berufung", desc: "Bonus-Attribut freigeschaltet", tier: 1, val: () => baOn() ? 1 : 0, goal: 1 },
  { id: "ba25", icon: "★", name: "Geselle", desc: "Bonus-Attribut Level 25", tier: 2, val: () => baOn() ? Math.floor(baLevel()) : 0, goal: 25 },
  { id: "ba100", icon: "★", name: "Großmeister", desc: "Bonus-Attribut Level 100", tier: 3, val: () => baOn() ? Math.floor(baLevel()) : 0, goal: 100 }
);
/* Ereignisse */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "baopen") { closeSheet(); UI.tab = "bonus"; render(); window.scrollTo(0, 0); }   // 3.137
  else if (a === "basetup") openBaSetup();
  else if (a === "bato") { if (id !== baToId() && baSetTo(id)) { const n = (S.nodes[id] || {}).name || ""; render(); toast(`★ Bonus zählt jetzt auf <b>${esc(n)}</b>${baBonus() > 0 ? ` <b class="num">+${baF(baBonus())}</b>` : ""}`); } }
  else if (a === "baunlockpre") {   // 3.138: vorbereitetes Bonus-Attribut freischalten
    if (!armed(b, `Endgültig für ${fmt(baPrice(BA.unlock))} freischalten?`)) return;
    const e = baUnlock(); if (!e) { toast("Nicht genug Gold."); return; }
    const nb = checkBadges(); render(); toast(`★ <b>${esc(S.ba.name)}</b> freigeschaltet · ${goldTxt(e.g)}<br>Level ${fmt1(baLevel())} zählt ab sofort${baBonus() > 0 ? ` · Bonus +${baF(baBonus())}` : ""}${nb.length ? `<br>🏅 ${nb.map(x => esc(x.name)).join(", ")}` : ""}`, e.id);
  }
  else if (a === "babuy") {
    const nx = baNext(), n = nx[id]; if (!n) return;
    if (!armed(b, `${fmt(n.price)} Gold?`)) return;
    const e = baBuy(id); if (!e) { toast(id === "r" && !n.ok ? "Erst an der Grenze möglich." : "Nicht genug Gold."); return; }
    const nb = checkBadges(); render();
    toast(`★ ${esc(e.name)} · ${goldTxt(e.g)}${id !== "z" ? `<br>Bonus jetzt <b class="num">+${baF(baBonus())}</b> Level` : ""}${nb.length ? `<br>🏅 Abzeichen: ${nb.map(x => esc(x.name)).join(", ")}` : ""}`, e.id);
  }
});
document.addEventListener("submit", ev => { const f = ev.target.closest('form[data-form="basetup"]'); if (!f) return; ev.preventDefault(); saveBaSetup(ev.submitter && ev.submitter.form === f ? ev.submitter : f.querySelector('button[type="submit"]')); });
/* Erledigen: eigene kleine Karte für die eine Aufgabe */
function baTasksHtml() {
  const tk = baTask(); if (!tk) return "";
  const d0 = dayStart(Date.now()); let today = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (baIsEntry(e) && e.t >= d0) today += +e.a || 0;
  const L = baLevel(), B = baBonus(), rs = baRest(), st = tk.step || 1;
  return `<section><div class="sechead"><h3>★ ${esc(S.ba.name)}</h3><button class="link" data-act="baopen">Level ${fmt(Math.floor(L))} ›</button></div><div class="sheetcard">
    ${goalRow(esc(tk.name), `${today > 0 ? `heute ${fmtAmt(today)} ${esc(tk.unit)}` : "heute noch nichts"} · ${rs.rest ? "💤 ruht" : B >= 0.005 ? `Bonus +${baF(B)}` : "noch kein Bonus"}`, null, qBtn(tk.id, st, `+${fmtAmt(st)}`) + moreBtn(tk.id))}${(() => { const x = uebTeaser(); return x ? `<div class="small${x.todo ? "" : " muted"}"${x.todo ? ` style="color:var(--gold)"` : ""}>★ Überwindung: ${esc(x.tx)}</div>` : ""; })()}</div></section>`;
}
/* Zeile im Eintrags-Toast */
function baToastLine(e) { if (!e || !e.bax) return ""; return `<br>★ <b>${esc(S.ba.name)}</b> <span class="num">+${fmt(e.bax)} XP</span> · Level ${fmt1(baLevel())}${(e.bab != null) ? " · neues Level!" : ""}${uebToast(e)}`; }
/* 3.236: nur melden, wenn dieser Eintrag den Tag geschafft hat, oder was noch fehlt */
function uebToast(e) { const now = Date.now(), d0 = dayStart(now); if (dayStart(e.t) !== d0) return ""; const need = uebNeed(d0), a = uebAmt(d0); if (a >= need - 1e-9) { const b = a - (+e.a || 0); if (b >= need - 1e-9 && uebCap(b) === uebCap(a)) return ""; const x = uebTeaser(now); return `<br>★ <b>Überwindung</b> ${esc(x.tx)}`; }
  return `<br>Noch ${fmtAmt(Math.round((need - a) * 100) / 100)} ${uebUnit()} bis ★ Überwindung +${uebAt(now, [d0]).v}`; }
