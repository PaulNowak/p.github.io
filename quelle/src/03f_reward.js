/* ========== Belohnungen: Zufalls-XP, Gold, Truhen, Belohnungsshop, Abzeichen ==========
   Zufalls-XP: Jeder neue (nicht historische) Eintrag würfelt einen Faktor, Erwartungswert genau 1.
     Der Faktor wird am Eintrag gespeichert (e.m, e.r = "gut"/"krit") und gilt auch bei Neubewertung und Trainingsreiz.
     So bleiben die kalibrierten Gleichgewichte (Grundlagen → Level 40, Trainingsreiz) im Mittel unverändert.
   Gold: zweite Währung, beeinflusst kein Level. Jeder Eintrag gibt 1 Gold + XP ÷ 1.000 × Kurs (zufällig gerundet).
     Kontostand = Summe aus dem Verlauf (e.g, Käufe negativ) + geöffnete Truhen + Übertrag nach Neustart.
     Rückgängig nimmt Gold und Truhen eines Eintrags automatisch mit.
   Truhen (e.ch bzw. S.ch): neuer Rekord-Level (S.best), perfekter Tag, Abzeichen, zufälliger Fund. Inhalt erst beim Öffnen,
     bemessen am durchschnittlichen Gold pro Tag; seltene und epische Truhen enthalten manchmal einen Gutschein aus dem Shop.
   Abzeichen (S.badges): Meilensteine, einmal verdient bleiben sie. */
const LUCK_LEVELS = {
  soft:   { label: "Sanft",  rolls: [[0.85, 0.95, ""], [0.13, 1.25, "gut"], [0.02, 1.5, "krit"]] },
  normal: { label: "Normal", rolls: [[0.80, 0.9, ""], [0.15, 1.2, "gut"], [0.05, 2, "krit"]] },
  wild:   { label: "Wild",   rolls: [[0.65, 0.7, ""], [0.25, 1.3, "gut"], [0.10, 2.2, "krit"]] },
};
let rng = Math.random;   // in Tests austauschbar
const luckCfg = () => LUCK_LEVELS[S?.settings?.luck] || null;
function rollLuck() {
  const c = luckCfg(); if (!c) return null;
  let u = rng();
  for (const [p, m, r] of c.rolls) { if (u < p) return { m, r }; u -= p; }
  const l = c.rolls[c.rolls.length - 1]; return { m: l[1], r: l[2] };
}
const fmtMult = m => "×" + nf2.format(m);
const luckRangeText = c => `${fmtMult(c.rolls[0][1])} bis ${fmtMult(Math.max(...c.rolls.map(r => r[1])))}`;
const luckTag = e => e.r === "krit" ? `<span class="tag luck krit">⚡ Kritisch ${fmtMult(e.m)}</span>` : e.r === "gut" ? `<span class="tag luck">✦ Glück ${fmtMult(e.m)}</span>` : "";

const DROP_CHANCE = 3;   // ab 1.75 fest: Zufallsfund 3 % je Eintrag mit positiven XP, nicht einstellbar
const GOLD_DEFAULTS = { on: true, rate: 1, chests: true };
const goldCfg = () => Object.assign({}, GOLD_DEFAULTS, (S && S.settings.gold) || {}, { drop: DROP_CHANCE + (typeof perkV === "function" ? perkV("fund") : 0) });
const sround = v => { const f = Math.floor(v); return f + (rng() < v - f ? 1 : 0); };   // zufällig runden, im Mittel exakt
const coin = '<i class="coin" aria-hidden="true"></i>';
const goldTxt = (g, sign) => `<span class="goldtxt num">${coin}${sign && g > 0 ? "+" : g < 0 ? "−" : ""}${fmt(Math.abs(g))}</span>`;

const CHEST_TIERS = {
  1: { name: "Gewöhnliche Truhe", short: "Gewöhnlich", color: "#C8874A", loot: [0.1, 0.27, 0] },   // 3.38: 0,13–0,36, 3.39: 0,10–0,27 (Pauls Wunsch; vorher 0,15–0,4)
  2: { name: "Seltene Truhe", short: "Selten", color: "#4DA8FF", loot: [0.4, 1, 0.15] },
  3: { name: "Epische Truhe", short: "Episch", color: "#A98BFF", loot: [1.2, 2.5, 0.4] },
  4: { name: "Legendäre Truhe", short: "Legendär", color: "#F2A93B", loot: [2.5, 4.5, 0.6] },   // 2.25: für schwere Quests
  5: { name: "Mythische Truhe", short: "Mythisch", color: "#FF4F7B", loot: [5, 8, 1] }
};
/* Wert einer Truhe (2.25, Pauls Wunsch „je anspruchsvoller die Quest, desto mehr soll sich die Truhe lohnen“):
   c.m = Faktor auf das Gold, z. B. ×2,5 für eine Prüfung mit 2,5-fachem Wochenziel. Anzeige „Epische Truhe ×2,5“. */
const chestName = c => `${(CHEST_TIERS[c.tier] || CHEST_TIERS[1]).name}${c.m > 1.001 ? ` ×${fmtAmt(Math.round(c.m * 10) / 10)}` : ""}`;
const chestSvg = (tier, open) => { const c = CHEST_TIERS[tier] || CHEST_TIERS[1];
  return `<svg class="chest${open ? " open" : ""}" viewBox="0 0 48 42" aria-hidden="true" style="--cc:${c.color}"><path class="lid" d="M5 17c0-8 7-13 19-13s19 5 19 13z"/><rect class="box" x="5" y="18" width="38" height="20" rx="3"/><path class="band" d="M5 24h38"/><rect class="lock" x="20" y="20" width="8" height="9" rx="2"/></svg>`; };

function migrateRewards() {
  S.shop = Array.isArray(S.shop) ? S.shop : [];
  S.badges = S.badges || {};
  S.best = S.best || {};
  S.ch = Array.isArray(S.ch) ? S.ch : [];
}
function addChest(holder, tier, why, mult) {
  const c = { id: uid(), tier: clamp(tier, 1, 5), why, t: Date.now() };
  if (mult > 1.001) c.m = Math.round(mult * 10) / 10;
  if (holder === S && CHEST_CAUSE && Date.now() <= CHEST_CAUSE.until && !CAUSE_SKIP.test(why || "")) c.src = CHEST_CAUSE.id;   // Auslöser (2.59)
  (holder.ch = holder.ch || []).push(c);
  return c;
}
/* ---------- Rücknahme beim „Rückgängig“ (2.59, Pauls Wunsch: „erhaltenes Gold abziehen, geöffnete Truhen auch; kommt man ins Minus,
   muss das erst ausgeglichen werden“) ----------
   - Gold am Eintrag und Truhen am Eintrag (Rekord, Fund, Perfekter Tag, Schönes Haus, Blitz, Turnier) verschwinden mit ihm aus dem Kontostand,
     auch wenn sie schon geöffnet waren (der Kontostand wird aus den Einträgen gerechnet).
   - Truhen, die das System gleich danach vergibt (Abzeichen, Tägliche Quest, Rivale/Erzrivale überholt, Aufstieg, Tor, Geheime Quest, Prüfung),
     merken sich den Auslöser (c.src, 20 s nach einem Eintrag) und wie der Erfolg wieder freigegeben wird (c.re). Beim Rückgängig gehen sie
     samt Gold, Gutschein und Artefakt zurück; ist der Erfolg danach immer noch erreicht, vergibt das System ihn beim nächsten Öffnen neu.
   - Zeitgebundene Truhen (Gesundheits-Zyklus, Wochenrennen, Startertruhe) hängen nie an einem Eintrag.
   - Tägliche Quest: Ist sie nach dem Rückgängig nicht mehr erfüllt, geht ihre Truhe zurück, egal welcher Eintrag sie ausgelöst hat.
   - Kontostand darf ins Minus fallen. Dann sind alle Käufe gesperrt (Belohnungen, Talente, Waffenkammer), bis er wieder bei 0 ist;
     Zinsen gibt es nur auf Guthaben. Einträge und Truhen gleichen ihn aus. */
let CHEST_CAUSE = null;
const CAUSE_MS = 20000, CAUSE_SKIP = /^(Gesundheit: Zyklus|Wochenrennen|Startertruhe)/;
function setChestCause(e) { CHEST_CAUSE = e && !e.his ? { id: e.id, until: Date.now() + CAUSE_MS } : null; }
function chestRevertArt(c) { if (c && c.open && c.art && S.arts && S.arts[c.art]) { S.arts[c.art] = Math.max(0, S.arts[c.art] - 1); if (!S.arts[c.art]) delete S.arts[c.art]; } }
function chestRearm(re, day) {
  if (!re) return;
  try { switch (re.k) {
    case "badge": if (S.badges) delete S.badges[re.id]; break;
    case "dq": if (S.dq) { delete S.dq.won[re.day]; if (S.dq.sd === re.day) { S.dq.sn = re.sn0; S.dq.sd = re.sd0; } } break;
    case "rv": if (S.rivals && S.rivals.passed) for (const id of re.ids || []) delete S.rivals.passed[id]; break;
    case "lg": if (S.rivals && S.rivals.league === re.li) S.rivals.league = re.li - 1; if (S.rivals && S.rivals.lgTop === re.li) S.rivals.lgTop = re.li - 1; break;
    case "arch": if (S.rivals && S.rivals.arch && S.rivals.arch.chest && S.rivals.arch.chest[re.id] === re.ws) delete S.rivals.arch.chest[re.id]; break;
    case "sec": if (S.secret) delete S.secret[re.id]; if (typeof secretVer !== "undefined") secretVer = ""; break;
    case "gate": { const G = S.gate; if (G && !G.cur && re.cur) { G.cur = re.cur; G.n = Math.max(0, (G.n || 1) - 1); if (re.cur.red) G.red = Math.max(0, (G.red || 1) - 1); const k = (G.log || []).map(l => l.res).lastIndexOf("ok"); if (k >= 0) G.log.splice(k, 1); } break; }
    case "job": { const J = S.job; if (J && !J.act && re.act) { J.act = re.act; J.got[re.act.id] = re.got; J.title = re.title; J.next = re.next; } break; }
  } } catch (err) {}
}
function revokeChestWhere(fn) {
  const out = []; if (!S.ch) return out;
  S.ch = S.ch.filter(c => { if (!fn(c)) return true; out.push(c); return false; });
  for (const c of out) { chestRevertArt(c); chestRearm(c.re); }
  return out;
}
const revokeChestsOf = id => revokeChestWhere(c => c.src === id);
/* 3.08 (Anlass: Paul nahm Körperwerte zurück, die Truhen „Rivale/Erzrivale überholt“ blieben, weil der Messwert keinen Auslöser setzte):
   System-Truhen ohne Auslöser seit `since` neu prüfen. Ist der Erfolg nicht mehr erreicht (Rivale wieder vor dir, Liga/Abzeichen nicht mehr
   erfüllt), geht die Truhe samt Gold zurück und der Erfolg wird wieder freigegeben. Erreichtes bleibt. */
function chestRecheck(since) {
  if (!S || !S.ch || !S.ch.length) return [];
  touch(); const now = Date.now(), A = S.rivals && S.rivals.arch, L = archRef(now); let st = null;   // 3.184: Rangliste nach Duelllevel
  const lost = c => { const re = c.re; if (!re || c.src || (c.t || 0) < since) return false;
    try { switch (re.k) {
      case "rv": return (re.ids || []).length > 0 && re.ids.every(id => { const r = rvAny(id); return !!r && rivalLevel(r, now) >= L; });
      case "arch": return !!A && (re.id === "rvA1" ? A.bk : re.id === "rv41" ? (A.dk ?? DEKU.start) : A.jw) > archRef();   // 3.177: gegen dein Duelllevel
      case "lg": return L < (re.ab ?? RANG_ALT[re.li]);   // 3.194: Grenze, die beim Aufstieg galt (ohne Angabe: die alte)
      case "badge": { const b = BADGES.find(x => x.id === re.id); st = st || badgeStats(); return !!b && !badgeDone(b, st); }
    } } catch (e) { } return false; };
  return revokeChestWhere(lost);
}
/* Tägliche Quest des Tages neu prüfen, nachdem ein Eintrag weg ist */
function dqRecheck(day) {
  if (!S.dq || !S.dq.won || !S.dq.won[day] || typeof dqState !== "function" || dqState(day).done) return [];
  const gone = revokeChestWhere(c => (c.re && c.re.k === "dq" && c.re.day === day) || (!c.re && /^Tägliche Quest/.test(c.why || "") && dayStart(c.t) === day));
  if (S.dq.won[day]) { delete S.dq.won[day]; if (S.dq.sd === day) { const n = dqStreakBefore(day); S.dq.sn = n; S.dq.sd = n ? day - DAY : undefined; } }
  return gone;
}
const dropTier = () => { const u = rng(), v = typeof perkV === "function" ? perkV("glueck") : [0, 0]; return u < 0.03 + v[1] / 100 ? 3 : u < 0.2 + v[0] / 100 ? 2 : 1; };   // Glückspilz (1.83)

/* Einträge, die nichts Gutes belohnen sollen (ab 1.70) */
const WORK_GOLD_H = 15;
const noGold = tid => ["ghClean1", "ghKoffe1"].some(id => (S.nodes[id]?.src || []).includes(tid));
/* Nach einem Eintrag: Gold, Rekord-Level, zufälliger Fund */
function rewardTask(e, before) {
  const g = goldCfg(); if (!g.on) return null;
  const ng = noGold(e.task);   // ab 1.70: Süßes, Junk Food, Alkohol, Koffein: keine Zufallsfunde; ab 1.71 kosten sie Gold im Verhältnis der verlorenen XP (1 Gold je 1000 XP, wie beim Verdienen)
  e.g = ng ? (-sround(Math.max(0, -xpOf(e)) / 1000 * g.rate) || 0) : 1 + sround(Math.max(0, sumX(e.x) + (typeof baXpOf === "function" ? baXpOf(e) : 0)) / 1000 * g.rate) + healthGold(e) + ordGold(e);   // ab 1.33: Gesundheit gibt Gold je Tagesziel
  if (!ng && +e.a > 0 && (e.task === WORK_TASK || (typeof DEV !== "undefined" && e.task === DEV.task))) e.g = Math.max(e.g, Math.round(WORK_GOLD_H * +e.a));   // 3.38: Softwareanalyse und Mehrarbeit mindestens 15 Gold je Stunde
  if (e.g > 0 && !ng) e.g = Math.max(1, Math.round(e.g * goldMult(e)));   // Talente + Artefakte (1.83)
  touch();   // Level-Cache verwerfen: die XP dieses Eintrags sind schon verbucht
  const out = { g: e.g, chests: [] }, m = model(), rec = [];
  let tier = 0, top = null;
  /* ab 1.74: Rekord-Truhen nur für echte Fortschritte – Charakter, Attribute und Gesundheits-Talente, und nur bei positiven XP.
     Messwerte schwanken täglich und geben keine Truhe mehr. */
  const good = xpOf(e) > 0;
  for (const id in before) {
    if (!good || !(id === "__char" || m.info[id]?.depth === 0 || isHealthTalent(id))) continue;
    const lv = id === "__char" ? m.level : m.info[id]?.level; if (lv == null) continue;
    const prev = S.best[id] ?? Math.floor(before[id]), now = Math.floor(lv);
    if (S.best[id] == null) S.best[id] = prev;
    if (now > prev) {
      rec.push([id, prev, now]); S.best[id] = now;
      const tr = id === "__char" ? 3 : m.info[id].depth === 0 ? 2 : 1;
      if (tr > tier || !top) { tier = Math.max(tier, tr); top = [id, now]; }
    }
  }
  if (rec.length) {
    e.rec = rec;
    if (g.chests) out.chests.push(addChest(e, tier, `Rekord: ${top[0] === "__char" ? S.character.name : S.nodes[top[0]].name} Level ${top[1]}`));
  }
  const pc = checkPerfect(e); if (pc) out.chests.push(pc);
  if (g.chests) out.chests.push(...ordChests(e));   // Ordnung (1.76): Schönes Haus, 15-Minuten-Blitz   // perfekter Tag aus den Gesundheits-Tageszielen (1.41)
  if (g.chests && !ng && good && findsToday(e.t) < FIND_MAX && rng() < g.drop / 100) out.chests.push(addChest(e, dropTier(), "Zufälliger Fund"));   // 3.60: höchstens 2 am Tag
  return out;
}
/* 3.60 (Pauls Gold-Prüfung): Zufallsfunde hingen an der Zahl der Einträge (kleinteilig eintragen = mehr Truhen, zuletzt 9 in 7 Tagen, 22 % des Golds) –
   jetzt höchstens 2 am Tag, die Chance je Eintrag (3 %) bleibt. */
const FIND_MAX = 2;
function findsToday(t) { const d0 = dayStart(t); let n = 0; for (const e of LOGS[monthKey(t)] || []) if (e.t >= d0 && e.t < d0 + DAY) for (const c of e.ch || []) if (c.why === "Zufälliger Fund") n++; return n; }
function undoRecords(e) { for (const [id, prev, now] of e.rec || []) if (S.best[id] === now) S.best[id] = prev; }
/* Daily-Boni: Gold, perfekter Tag zusätzlich eine seltene Truhe */
function rewardBonus(e) {
  const g = goldCfg(); if (!g.on) return;
  e.g = sround(Math.max(0, sumX(e.x)) / 1000 * g.rate);
  if (e.kind === "perfect" && g.chests) addChest(e, 2, "Perfekter Tag");
}

/* Kontostand, Truhen, Gutscheine und Zahlen für Abzeichen (zwischengespeichert bis zur nächsten Änderung) */
let rewardCache = { ver: -1 };
/* 3.39 (Pauls Wunsch): Truhen aus System-Funktionen (Tägliche Quest, Prüfungen, Tore, Geheime Quests) nur zeigen, wenn das System bzw. die Funktion aktiv ist.
   Sie bleiben gespeichert und erscheinen wieder, wenn das System eingeschaltet wird. */
function chestSysKey(c) {
  if (c.sys) return c.sys; const w = c.why || "", k = c.re && c.re.k;
  if (k === "sec" || /^Geheime Quest/.test(w)) return "secret";
  if (k === "gate" || /Tor.* geschlossen$/.test(w)) return "gate";
  if (/^Prüfung bestanden/.test(w)) return "job";
  if (/^Tägliche Quest/.test(w)) return "dq";
  return null;
}
const chestHidden = c => { const k = chestSysKey(c); return !!k && typeof slOn === "function" && !slOn(k); };
function rewardStats() {
  const slk = typeof slCfg === "function" ? JSON.stringify(slCfg()) : "";
  if (rewardCache.ver === ver && rewardCache.S === S && rewardCache.slk === slk) return rewardCache;
  const st = { ver, S, slk, bal: S.goldCarry || 0, earned: 0, closed: [], opened: [], bought: 0, vouch: Object.assign({}, S.vouchCarry || {}), tasks: 0, crit: 0, perfect: 0, sets: 0, today: 0, recent: 0 };
  const now = Date.now(), today = dayStart(now), from = today - 13 * DAY;
  let first = Infinity;
  const isSet = {}; for (const t of Object.values(S.tasks)) isSet[t.id] = SET_UNIT_RX.test(t.unit || "");
  const chest = (c, mk, e) => { if (c.open) { st.opened.push(c); st.bal += c.g || 0; st.earned += c.g || 0; if (c.v) st.vouch[c.v] = (st.vouch[c.v] || 0) + 1; } else if (!chestHidden(c)) st.closed.push({ c, mk, e }); };
  for (const mk in LOGS) for (const e of LOGS[mk]) {
    if (e.g) { st.bal += e.g; if (e.g > 0) st.earned += e.g; }
    if (e.k === "buy") { st.bought++; if (e.v) st.vouch[e.reward] = (st.vouch[e.reward] || 0) - 1; }
    else if (!e.his && (e.k === "task" || e.k === "bonus")) {
      if (e.k === "task") { st.tasks++; if (e.perf) st.perfect++; if (e.r === "krit") st.crit++; if (isSet[e.task]) st.sets += e.a; first = Math.min(first, e.t); }
      else if (e.kind === "perfect") st.perfect++;
      if (e.g > 0 && e.t >= from) { st.recent += e.g; if (e.t >= today) st.today += e.g; if (e.k === "task" && (e.task === WORK_TASK || (typeof DEV !== "undefined" && e.task === DEV.task))) st.recentWork = (st.recentWork || 0) + e.g; }
    }
    for (const c of e.ch || []) chest(c, mk, e);
  }
  for (const c of S.ch || []) chest(c, null, null);
  st.closed.sort((a, b) => b.c.t - a.c.t); st.opened.sort((a, b) => (b.ot || 0) - (a.ot || 0));
  const days = first === Infinity ? 1 : clamp(Math.floor((today - dayStart(first)) / DAY) + 1, 1, 14);
  st.avgDay = st.recent / days; st.avgDayLoot = (st.recent - (st.recentWork || 0)) / days;   // Truhen ohne Arbeits-Gold (3.38), sonst würden sie mitwachsen
  rewardCache = st;
  return st;
}
const goldBalance = () => rewardStats().bal;
function findChest(cid) {
  for (const mk in LOGS) for (const e of LOGS[mk]) for (const c of e.ch || []) if (c.id === cid) return { c, save: () => { saveLog(mk); saveState(); } };
  for (const c of S.ch || []) if (c.id === cid) return { c, save: saveState };
  return null;
}
function openChest(cid) {
  const f = findChest(cid); if (!f || f.c.open) return null;
  const c = f.c, D = Math.max(10, rewardStats().avgDayLoot ?? rewardStats().avgDay), [lo, hi, vp] = (CHEST_TIERS[c.tier] || CHEST_TIERS[1]).loot;
  let g = D * (lo + rng() * (hi - lo)) * (c.m > 1 ? c.m : 1);
  if (vp && S.shop.length && rng() < vp) {
    const pool = S.shop.filter(r => c.tier >= 3 || r.price <= D * 3);
    if (pool.length) {
      const w = pool.map(r => 1 / Math.max(1, r.price)), tot = w.reduce((a, b) => a + b, 0);
      let u = rng() * tot, pick = pool[pool.length - 1];
      for (let k = 0; k < pool.length; k++) { if (u < w[k]) { pick = pool[k]; break; } u -= w[k]; }
      c.v = pick.id; c.vn = pick.name; g /= 2;
    }
  }
  c.g = Math.max(1, Math.round(g)); c.open = true; c.ot = Date.now();
  rollArtifact(c);   // Artefakt (1.83)
  f.save();
  return c;
}

/* Belohnungsshop */
function buyReward(rid, voucher) {
  const r = S.shop.find(x => x.id === rid); if (!r) return null;
  const st = rewardStats();
  const price = effPrice(r);   // Feilschen (1.83)
  if (voucher ? !(st.vouch[rid] > 0) : st.bal < price) return null;
  const now = Date.now(), mk = monthKey(now);
  const e = { id: uid(), t: now, k: "buy", reward: rid, name: r.name, g: voucher ? 0 : -price };
  if (voucher) e.v = true;
  (LOGS[mk] = LOGS[mk] || []).push(e);
  saveState(); saveLog(mk);
  return e;
}
const roundPrice = v => Math.max(5, Math.round(v / 5) * 5);
function addExampleRewards() {
  const D = Math.max(20, rewardStats().avgDay || 50);
  for (const [name, f, desc] of [["Kaffee auswärts", 1, "Ein guter Kaffee in einem Café."], ["Serienabend", 2, "Ein Abend nur für dich."], ["Neues Ausrüstungsteil", 10, "z. B. 20 € für Training oder Hobby."]])
    S.shop.push({ id: uid(), name, price: roundPrice(D * f), desc });
  saveState();
}

/* Abzeichen */
const BADGES = [
  { id: "e10", icon: "➤", name: "Erste Schritte", desc: "10 Einträge", tier: 1, val: s => s.tasks, goal: 10 },
  { id: "e100", icon: "➤", name: "Fleißig", desc: "100 Einträge", tier: 1, val: s => s.tasks, goal: 100 },
  { id: "e500", icon: "➤", name: "Unermüdlich", desc: "500 Einträge", tier: 2, val: s => s.tasks, goal: 500 },
  { id: "e2000", icon: "➤", name: "Maschine", desc: "2.000 Einträge", tier: 3, val: s => s.tasks, goal: 2000 },
  { id: "s3", icon: "🔥", name: "Dranbleiben", desc: "3 Tage in Folge", tier: 1, val: s => s.streak, goal: 3 },
  { id: "s7", icon: "🔥", name: "Eine Woche", desc: "7 Tage in Folge", tier: 1, val: s => s.streak, goal: 7 },
  { id: "s30", icon: "🔥", name: "Ein Monat", desc: "30 Tage in Folge", tier: 2, val: s => s.streak, goal: 30 },
  { id: "s100", icon: "🔥", name: "Hundert Tage", desc: "100 Tage in Folge", tier: 3, val: s => s.streak, goal: 100 },
  { id: "p1", icon: "✦", name: "Perfekter Tag", desc: "Alle Tagesziele eines Tages", tier: 1, val: s => s.perfect, goal: 1 },
  { id: "p10", icon: "✦", name: "Zehn perfekte Tage", desc: "10 perfekte Tage", tier: 2, val: s => s.perfect, goal: 10 },
  { id: "p50", icon: "✦", name: "Makellos", desc: "50 perfekte Tage", tier: 3, val: s => s.perfect, goal: 50 },
  { id: "k1", icon: "⚡", name: "Volltreffer", desc: "Erster kritischer Treffer", tier: 1, val: s => s.crit, goal: 1 },
  { id: "k25", icon: "⚡", name: "Glückspilz", desc: "25 kritische Treffer", tier: 2, val: s => s.crit, goal: 25 },
  { id: "sets100", icon: "▲", name: "100 Sätze", desc: "100 harte Sätze", tier: 1, val: s => s.sets, goal: 100 },
  { id: "sets500", icon: "▲", name: "500 Sätze", desc: "500 harte Sätze", tier: 2, val: s => s.sets, goal: 500 },
  { id: "sets2000", icon: "▲", name: "2.000 Sätze", desc: "2.000 harte Sätze", tier: 3, val: s => s.sets, goal: 2000 },
  /* 2.29: Attribut statt Skill (Skills gibt es seit dem Umbau auf Messwerte kaum noch). Gleiche IDs, Verdientes bleibt. */
  { id: "lv50", icon: "◆", name: "Fortgeschritten", desc: "Ein Attribut auf Level 50", tier: 1, val: s => s.maxAttr, goal: 50 },
  { id: "lv70", icon: "◆", name: "Experte", desc: "Ein Attribut auf Level 70", tier: 2, val: s => s.maxAttr, goal: 70 },
  { id: "lv90", icon: "◆", name: "Meisterschaft", desc: "Ein Attribut auf Level 90", tier: 3, val: s => s.maxAttr, goal: 90 },
  { id: "clsC", icon: "♛", name: "Klasse C", desc: "Charakter erreicht Klasse C", tier: 1, val: s => s.cls, goal: "C" },
  { id: "clsB", icon: "♛", name: "Klasse B", desc: "Charakter erreicht Klasse B", tier: 2, val: s => s.cls, goal: "B" },
  { id: "clsA", icon: "♛", name: "Klasse A", desc: "Charakter erreicht Klasse A", tier: 3, val: s => s.cls, goal: "A" },
  { id: "clsS", icon: "♛", name: "Klasse S", desc: "Charakter erreicht Klasse S", tier: 3, val: s => s.cls, goal: "S" },
  { id: "ch10", icon: "▣", name: "Schatzsucher", desc: "10 Truhen geöffnet", tier: 1, val: s => s.opened.length, goal: 10 },
  { id: "ch50", icon: "▣", name: "Schatzjäger", desc: "50 Truhen geöffnet", tier: 2, val: s => s.opened.length, goal: 50 },
  { id: "buy1", icon: "♥", name: "Gönn dir", desc: "Erste Belohnung eingelöst", tier: 1, val: s => s.bought, goal: 1 },
  { id: "buy25", icon: "♥", name: "Genießer", desc: "25 Belohnungen eingelöst", tier: 2, val: s => s.bought, goal: 25 },
  /* 2.40: Rekorde bei Messwerten (neuer Bestwert) */
  { id: "pr1", icon: "🏆", name: "Erster Rekord", desc: "Neuer Bestwert bei einem Messwert", tier: 1, val: s => s.prs, goal: 1 },
  { id: "pr10", icon: "🏆", name: "Rekordjäger", desc: "10 neue Bestwerte", tier: 2, val: s => s.prs, goal: 10 },
  { id: "pr50", icon: "🏆", name: "Rekordmaschine", desc: "50 neue Bestwerte", tier: 3, val: s => s.prs, goal: 50 },
];
const classIdx = letter => S.classes.findIndex(c => c[1] === letter);
const badgeGoal = b => typeof b.goal === "string" ? classIdx(b.goal) : b.goal;
function badgeStats() {
  const st = Object.assign({}, rewardStats()), m = model();
  st.streak = streak();
  st.prs = typeof prCount === "function" ? prCount() : 0;   // 2.40
  st.maxAttr = 0;   // höchstes Attribut, das zum Level zählt (Rekord oder jetzt)
  for (const r of m.roots) if ((m.info[r.id]?.share || 0) > 0) st.maxAttr = Math.max(st.maxAttr, (S.lvMax || {})[r.id] || 0, Math.floor(m.info[r.id]?.level || 0));   // S.lvMax (2.25), nicht S.best: das stammt teils von vor dem Umbau
  st.cls = S.classes.indexOf(classFor(Math.max(m.level, S.best.__char || 0)));
  return st;
}
const badgeDone = (b, st) => { const g = badgeGoal(b); return g >= 0 && b.val(st) >= g; };
/* Neue Abzeichen vergeben. Beim allerersten Mal werden schon erfüllte still eingetragen, dafür gibt es eine Startertruhe. */
function checkBadges() {
  if (!S) return [];
  const st = badgeStats(), init = !S.badgesInit, out = [], g = goldCfg();
  for (const b of BADGES) if (!S.badges[b.id] && badgeDone(b, st)) {
    S.badges[b.id] = { t: Date.now() };
    if (!init) { out.push(b); if (g.on && g.chests) addChest(S, b.tier, "Abzeichen: " + b.name).re = { k: "badge", id: b.id }; }
  }
  if (init) { S.badgesInit = true; if (g.on && g.chests) addChest(S, 3, "Startertruhe"); }
  if (init || out.length) saveState();
  return out;
}

/* ---------- Ansicht: Schatz ---------- */
function viewLoot() {
  let h = topbar(`<h2>Schatz</h2>`);
  const g = goldCfg(), lc = luckCfg();
  if (UI.lootTab === "skills" || UI.lootTab === "bonus") UI.lootTab = "schatz";   // 3.137: Fähigkeiten und Bonus liegen jetzt beim Helden
  if (g.on) { h += lootTabs(); if (UI.lootTab === "talente") return h + viewPerks(); if (UI.lootTab === "waffen") return h + viewArmory(); if (UI.lootTab === "sammlung") return h + viewArts(); }   // 1.83
  if (!g.on) return h + `<div class="empty">Gold, Truhen und Belohnungen sind ausgeschaltet.<br><br><button class="btn" data-act="settings" data-panel="game">Einstellungen öffnen</button></div>`;
  const st = rewardStats();
  h += `<div class="sheetcard goldcard"><div class="goldhead"><div><div class="eyebrow">Dein Gold</div><div class="goldbig num">${coin}${st.bal < 0 ? "−" : ""}${fmt(Math.abs(st.bal))}</div></div>
    <div class="small muted num" style="text-align:right">Heute ${goldTxt(st.today, true)}<br>Ø ${fmt(st.avgDay)} pro Tag</div></div>
    ${st.bal < 0 ? `<div class="small" style="color:var(--warn)">Im Minus durch Rückgängig: Käufe sind gesperrt, bis dein Gold wieder bei 0 ist. Neue Einträge und Truhen gleichen es aus.</div>` : ""}
    <div class="erk small muted">Gold gibt es für jedes erreichte Tagesziel (10, anteilig), 1 je Eintrag und in Truhen. Rückgängig nimmt Gold und Truhen eines Eintrags wieder mit. Es verändert keine Level.${lc ? ` Zufalls-XP: <b>${esc(lc.label)}</b> (${luckRangeText(lc)}, im Schnitt ×1).` : ""}</div></div>`;
  // Truhen
  h += `<section><div class="sechead"><h3>Truhen</h3>${st.closed.length > 1 ? `<button class="link" data-act="openall">Alle öffnen</button>` : ""}</div>`;
  if (st.closed.length) h += `<div class="list">${st.closed.map(({ c }) => `<div class="chestrow t${c.tier}">${chestSvg(c.tier)}<span class="main"><b>${esc(chestName(c))}</b><span class="small muted">${esc(c.why || "")} · ${esc(fmtDay(c.t))}</span></span><button class="btn gold" data-act="openchest" data-id="${esc(c.id)}">Öffnen</button></div>`).join("")}</div>`;
  else h += `<div class="empty">Keine Truhe offen. Truhen gibt es für neue Rekord-Level, perfekte Tage, Abzeichen und manchmal einfach so (${fmtAmt(g.drop)} % je Eintrag).</div>`;
  if (st.opened.length) h += `<div class="eyebrow" style="margin:14px 0 6px">Zuletzt gefunden</div><div class="small muted" style="display:grid;gap:3px">${st.opened.slice(0, 4).map(c => `<div class="lootline"><span>${esc(CHEST_TIERS[c.tier].short)}${c.m > 1.001 ? ` ×${fmtAmt(c.m)}` : ""} · ${esc(c.why || "")}</span><span>${goldTxt(c.g, true)}${c.v ? ` · Gutschein` : ""}</span></div>`).join("")}</div>`;
  h += `</section>`;
  // Belohnungen
  h += `<section><div class="sechead"><h3>Belohnungen</h3><button class="link" data-act="newreward">+ Belohnung</button></div>`;
  if (S.shop.length) h += `<div class="list">${[...S.shop].sort((a, b) => a.price - b.price || a.name.localeCompare(b.name)).map(r => {
      const v = st.vouch[r.id] || 0, P = effPrice(r), can = st.bal >= P;
      return `<div class="task reward"><button class="main" data-act="editreward" data-id="${esc(r.id)}"><div class="title">${esc(r.name)}</div><div class="sub">${goldTxt(P)}${P < r.price ? ` <s class="muted num">${fmt(r.price)}</s>` : ""}${v > 0 ? ` · <span class="tag xp">${v} ${v === 1 ? "Gutschein" : "Gutscheine"}</span>` : can ? "" : ` · noch ${fmt(P - st.bal)}`}</div>${!v ? bar(st.bal / P, "thin xp") : ""}</button>
        <button class="btn${v || can ? " gold" : ""}" data-act="buy" data-id="${esc(r.id)}" ${v || can ? "" : "disabled"}>${v ? "Einlösen" : "Kaufen"}</button></div>`; }).join("")}</div>`;
  else if (typeof rewardItemsHtml === "function") h += `<div class="erk small muted" style="margin-bottom:8px">Eigene Belohnungen mit Gold-Preis, z. B. „Kaffee auswärts“ – anlegen über „+ Belohnung“.</div>`;
  else h += `<div class="empty">Lege echte Belohnungen mit einem Gold-Preis an, z. B. „Kaffee auswärts“. Gold verdienst du mit jeder Aufgabe. Anlegen über „+ Belohnung“.</div>`;
  if (typeof rewardItemsHtml === "function") h += rewardItemsHtml(st.bal);   // Turnier-Gegenstände (2.50)
  h += `</section>`;
  // Abzeichen
  const bs = badgeStats(), got = BADGES.filter(b => S.badges[b.id]).length;
  h += `<section><div class="sechead"><h3>Abzeichen</h3><span class="small muted num">${got} / ${BADGES.length}</span></div><div class="badges">${BADGES.map(b => {
      const on = !!S.badges[b.id], goal = badgeGoal(b), v = b.val(bs), p = typeof b.goal === "string" ? (on ? 1 : 0) : clamp(v / goal, 0, 1);
      return `<div class="badge${on ? " on" : ""}" style="--pc:${CHEST_TIERS[b.tier].color}"><span class="emblem sm">${b.icon}</span><b>${esc(b.name)}</b><span class="small muted">${esc(b.desc)}</span>${on ? `<span class="small muted num">${fmtDate(S.badges[b.id].t)}</span>` : typeof b.goal === "string" ? "" : `<span class="small muted num">${fmt(Math.min(v, goal))} / ${fmt(goal)}</span>${bar(p, "thin")}`}</div>`; }).join("")}</div></section>`;
  return h;
}
/* Truhe öffnen: Karte mit Inhalt */
function showChest(cs) {
  if (!cs.length) return;
  const g = cs.reduce((s, c) => s + c.g, 0), vs = cs.filter(c => c.v), top = cs.reduce((a, c) => c.tier > a.tier ? c : a, cs[0]);
  const el = document.createElement("div"); el.className = "levelup"; el.id = "levelup";
  el.innerHTML = `<div class="card chestcard" style="--cc:${CHEST_TIERS[top.tier].color}">${chestSvg(top.tier, true)}<div class="eyebrow">${cs.length > 1 ? `${cs.length} Truhen geöffnet` : esc(chestName(top))}</div><div class="bignum num" data-cu="${g}" data-cu-pre="+">+${fmt(g)}</div><div class="small muted">Gold</div>${vs.map(c => `<p class="voucher">Gutschein: <b>${esc(c.vn || S.shop.find(r => r.id === c.v)?.name || "Belohnung")}</b></p>`).join("")}<button class="btn gold block" style="margin-top:16px" data-act="closelevel">Weiter</button></div>`;
  el.addEventListener("click", e => { if (e.target === el) el.remove(); });
  const arts = cs.filter(c => c.art); if (arts.length) el.querySelector(".card .small")?.insertAdjacentHTML("afterend", arts.map(c => { const a = ARTS.find(x => x.id === c.art); return a ? `<p class="voucher">${c.artL > 1 ? "Artefakt verstärkt" : "Neues Artefakt"}: <b>${esc(a.icon)} ${esc(a.name)}</b>${c.artL > 1 ? ` · Stufe ${c.artL}` : ""}</p>` : ""; }).join(""));
  $("#levelup")?.remove(); document.body.appendChild(el);
  fxCount(el, 900); if (top.tier >= 3) confetti(60 + 30 * (top.tier - 2));   // Effekte (2.29): Gold zählt hoch, ab episch Konfetti
}
/* Belohnung bearbeiten / anlegen */
function openRewardEditor(id) {
  const r = id ? S.shop.find(x => x.id === id) : { name: "", price: roundPrice(Math.max(20, rewardStats().avgDay)), desc: "" }; if (!r) return;
  openSheet(`${sheetHead(id ? r.name : "Belohnung anlegen", "Belohnung")}
    <form data-form="reward" style="display:grid;gap:14px">
      <div class="field"><label for="rw-name">Name</label><input class="input" id="rw-name" value="${esc(r.name)}" required autofocus></div>
      <div class="field"><label for="rw-price">Preis in Gold</label><input class="input num" id="rw-price" inputmode="decimal" value="${esc(fmtAmt(r.price))}"><span class="hint">Zum Vergleich: im Schnitt verdienst du ${fmt(rewardStats().avgDay)} Gold pro Tag.</span></div>
      <div class="field"><label for="rw-desc">Beschreibung</label><textarea class="input" id="rw-desc">${esc(r.desc || "")}</textarea></div>
      <div class="btnrow"><button class="btn primary" type="submit" style="flex:1">${id ? "Speichern" : "Anlegen"}</button>${id ? `<button class="btn danger" type="button" data-act="delreward" data-id="${esc(id)}">Löschen</button>` : ""}</div>
    </form>`, { kind: "reward", id });
}
function saveRewardForm() {
  const name = $("#rw-name").value.trim(), price = parseNum($("#rw-price").value);
  if (!name) { toast("Bitte gib einen Namen ein."); return; }
  if (!(price > 0)) { toast("Der Preis muss größer als 0 sein."); return; }
  const data = { name, price: Math.round(price), desc: $("#rw-desc").value.trim() };
  if (sheetCtx.id) Object.assign(S.shop.find(x => x.id === sheetCtx.id), data); else S.shop.push(Object.assign({ id: uid() }, data));
  saveState(); closeSheet(); render(); toast("Gespeichert");
}

/* ---------- Einstellungen → Spiel ---------- */
/* 2.62: Pauls Wunsch – Einstellungen „Spiel“ schreibgeschützt mit den aktuellen Werten (Verfall, Serie, Zufalls-XP, Gold & Truhen).
   Nur die Erinnerungen im Kalender bleiben änderbar. Die Werte stehen weiter in S.settings, Speichern und Tippen ändern sie nicht mehr. */
const GAME_LOCK = true;
const lockAttr = () => GAME_LOCK ? " disabled" : "";
function rewardSettingsHtml() {
  const g = goldCfg(), cur = S.settings.luck || "off", d = lockAttr();
  const rows = Object.entries(LUCK_LEVELS).map(([k, c]) => `<div><span>${esc(c.label)}</span><span class="num" style="text-align:right">${c.rolls.slice(1).map(r => `${nf0.format(r[0] * 100)} % ${fmtMult(r[1])}`).join(" · ")} · sonst ${fmtMult(c.rolls[0][1])}</span></div>`).join("");
  return `<div style="display:grid;gap:10px"><h3>Zufalls-XP</h3>
    <div class="field"><label for="st-luck">Stärke</label><select class="input" id="st-luck"${d}><option value="off" ${!LUCK_LEVELS[cur] ? "selected" : ""}>Aus</option>${Object.entries(LUCK_LEVELS).map(([k, c]) => `<option value="${k}" ${cur === k ? "selected" : ""}>${esc(c.label)}</option>`).join("")}</select>
      <span class="erk hint">Jeder neue Eintrag würfelt einen Faktor auf seine XP. Im Schnitt genau ×1, darum bleiben deine Gleichgewichte (Grundlagen, Trainingsreiz) gleich. Historische Einträge würfeln nicht.</span></div>
    <div class="preview">${rows}</div></div>
  <div style="display:grid;gap:10px"><h3>Gold & Truhen</h3>
    <label class="switch"><span><b>Gold, Truhen und Belohnungen</b><br><span class="erk small muted">Eigene Währung für echte Belohnungen im Tab „Schatz“. Verändert keine Level.</span></span><input type="checkbox" id="st-gold" ${g.on ? "checked" : ""}${d}></label>
    <div class="field"><label for="st-grate">Gold pro 1.000 XP</label><input class="input num" id="st-grate" inputmode="decimal" value="${esc(fmtAmt(g.rate))}"${d}><span class="erk hint">plus 1 Gold je Eintrag · zufällige Truhe fest ${fmtAmt(DROP_CHANCE)} % je Eintrag mit positiven XP</span></div>
    <label class="switch"><span><b>Truhen</b><br><span class="erk small muted">Für neue Rekord-Level, perfekte Tage, Abzeichen und zufällige Funde.</span></span><input type="checkbox" id="st-gchest" ${g.chests ? "checked" : ""}${d}></label></div>`;
}
function readRewardSettings() {
  if (GAME_LOCK || !$("#st-luck")) return;
  S.settings.luck = $("#st-luck").value;
  const n = (id, def, max) => { const v = parseNum($(id).value); return isFinite(v) && v >= 0 ? Math.min(v, max) : def; };
  S.settings.gold = { on: $("#st-gold").checked, rate: n("#st-grate", 1, 1000), chests: $("#st-gchest").checked };
}
