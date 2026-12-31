/* ========== Idle-Mechaniken (ab 1.83, Pauls Wunsch): Talentbaum für Gold, Artefakte, „Während du weg warst“ ==========
   Grundsatz: nichts davon ändert Level oder XP. Alles wirkt nur auf Gold, Truhen und Komfort. */

/* ---------- Talentbaum ----------
   S.perks = {id: Stufe}. Lernen kostet Gold (Eintrag k:"perk", g: −Preis, his → zählt nicht für Serie/Woche, rückgängig möglich).
   Ab 1.85 (Pauls Wunsch „wirklich verdient“): jede Stufe hat einen eigenen Wert und Preis (tiers = [[Wert, Preis], …]).
   Die erste Stufe ist klein und in ein paar Tagen erreichbar, die letzten kosten Monate an Gold (bei ≈ 150 Gold pro Tag).
   2.60 (Pauls Rückmeldung „4–8 Monate bis sich ein Invest lohnt ist zäh“, „Abhängigkeit innerhalb der Kategorien aufheben“):
   Preise so, dass sich Gold-Talente mit Pauls Zahlen (≈ 150 Gold/Tag, 4.500/Monat aus Einträgen, 650 aus Haus, 430 Einträge) in
   ≈ 1 / 1½ / 2 / 3 / 4 Monaten bezahlt machen (Stufe 1 … 5). Keine Abhängigkeiten mehr, nur Nervenstärke bleibt an den ersten Gold-K.-o. gebunden.
   Kampf-Talente unverändert (Turnier-Balance). Schon gekaufte Stufen werden auf den neuen Preis gesetzt, die Differenz kommt zurück (rulesV 49).
   2.61 (Pauls Rückmeldung „wiederum zu günstig, das Turnier und die möglichen Goldgewinne beachten“): Mitte zwischen 2.53 und 2.60 –
   Amortisation ≈ 2 / 2½ / 3 / 3½ / 4 Monate (Stufe 1 … 5) mit Pauls Tagesgold. Turnier-Talente nach realistischen Ergebnissen
   (≈ 17 Siege, Endplatz-Prämie ≈ 4.000) in ≈ 2–4 Turnieren; Preisgeld oben teurer, weil es mit Gold-K.-o. und Sieg stark wächst.
   Preis und Amortisation hängen zusammen: teurer heißt bei gleicher Wirkung langsamer bezahlt. Gold-Äste zusammen ≈ 95.000.
   2.53: Goldader 2/5/10/15/25 % → 5/15/30/55/90 % und Ordnungsprämie 5/10/20/35 % (bis 20.000) → 20/50/90/150 % (600 bis 12.000):
   mit Pauls echten Zahlen zahlten sie sich erst nach 19 bis 70 Monaten aus, jetzt die ersten Stufen in 3–6 Monaten.
   Ein Talent braucht das vorherige im selben Ast (mindestens Stufe 1). */
const PERKS = [
  { id: "goldader", s: v => `+${fmtAmt(v)} %`, ast: "Gold", name: "Goldader", tiers: [[5, 500], [15, 1200], [30, 2000], [55, 4000], [90, 6500]], eff: v => `+${fmtAmt(v)} % Gold auf alle Einträge`, gain: (v, x) => ({ g: v / 100 * x.taskMo, note: `bei ${fmt(x.taskMo)} Gold im Monat aus Einträgen` }) },
  { id: "zins", s: v => `${fmtAmt(v[0])} %`, ast: "Gold", name: "Sparbuch", tiers: [[[0.1, 10], 400], [[0.25, 25], 700], [[0.5, 50], 1200], [[1, 100], 2800]], eff: v => `${fmtAmt(v[0])} % Zinsen pro Tag auf dein Gold (höchstens ${v[1]} am Tag)`, gain: (v, x) => ({ g: Math.min(v[1], Math.max(0, x.bal) * v[0] / 100) * 30.4, note: `bei deinem Kontostand von ${fmt(x.bal)}`, alt: x.bal < 10000 ? { g: Math.min(v[1], 10000 * v[0] / 100) * 30.4, label: "mit 10.000 auf dem Konto" } : null }) },
  { id: "feilschen", s: v => `−${fmtAmt(v)} %`, ast: "Gold", name: "Feilschen", tiers: [[3, 800], [7, 2000], [12, 4500], [20, 10000]], eff: v => `Belohnungen ${fmtAmt(v)} % günstiger` },
  { id: "fund", s: v => `+${fmtAmt(v)}`, ast: "Truhen", name: "Schatzsucher", tiers: [[0.5, 300], [1, 450], [2, 800], [3, 1000]], eff: v => `Zufallsfund ${fmtAmt(3 + v)} % statt 3 % je Eintrag`, gain: (v, x) => ({ g: v / 100 * x.entMo * CHEST_EV * x.D, note: `bei ${fmt(x.entMo)} Einträgen im Monat` }) },
  { id: "glueck", s: v => `+${v[0]}/${v[1]}`, ast: "Truhen", name: "Glückspilz", tiers: [[[5, 2], 250], [[12, 5], 400], [[25, 10], 800]], eff: v => `seltene Truhen ${20 + v[0]} % statt 20 %, epische ${3 + v[1]} % statt 3 %`, gain: (v, x) => ({ g: (3 + perkV("fund")) / 100 * x.entMo * (v[0] / 100 * 0.425 + v[1] / 100 * 1.575) * x.D, note: `bei ${fmt1((3 + perkV("fund")) / 100 * x.entMo)} Zufallsfunden im Monat` }) },
  { id: "spuersinn", s: v => `+${v}`, ast: "Truhen", name: "Spürsinn", tiers: [[1, 500], [3, 1500], [6, 3000]], eff: v => `+${v} Prozentpunkte Chance auf ein Artefakt je Truhe` },
  { id: "praemie", s: v => `+${v} %`, ast: "Haus", name: "Ordnungsprämie", tiers: [[20, 300], [50, 500], [90, 800], [150, 1400]], eff: v => `+${v} % Gold auf Haus-Aufgaben`, gain: (v, x) => ({ g: v / 100 * x.houseMo, note: `bei ${fmt(x.houseMo)} Gold im Monat aus Haus-Aufgaben` }) },
  { id: "blitz", s: v => `+${v} min`, ast: "Haus", name: "Langer Blitz", tiers: [[3, 500], [5, 1200], [10, 3000]], eff: v => `Blitz dauert ${15 + v} statt 15 Minuten` },
  { id: "rueckblick", s: v => "alle", ast: "Haus", name: "Hausmeister-Bericht", tiers: [[1, 700]], eff: v => "„Während du weg warst“ zeigt alle fälligen Haus-Aufgaben" },
  /* 2.53 (Pauls Wunsch: Talentbaum mit den bisherigen Erkenntnissen füllen, Turnier und Fähigkeiten, Gold soll mehr Sinn haben).
     Erfolge: echte, seltene Leistungen (Fasten wöchentlich, Rekorde 2–3 im Monat, Bestätigungen) bringen Gold in „Tagesgold“
     (Ø Gold pro Tag der letzten 14 Tage, wie bei Rekord und Bestätigung). */
  { id: "asket", ast: "Erfolge", name: "Asket", s: v => `+${fmtAmt(v)}`, tiers: [[0.5, 650], [1, 800], [1.5, 1000]],
    what: "Ein Fasten (Wasser oder 🥕 Saft) ab 24 Stunden bringt zusätzlich Gold. Es zählt, wenn das Fasten auch für die Gesundheit zählt (mindestens 36 h nach dem letzten).",
    eff: v => `+${fmtAmt(v)} Tagesgold je Fasten ab 24 h (≈ +${fmt(v * dayGold())})`, gain: (v, x) => ({ g: v * x.D * x.fastMo, note: x.fastNote }) },
  { id: "rekord", ast: "Erfolge", name: "Rekordjäger", s: v => `+${fmtAmt(v)}`, tiers: [[1, 600], [2, 750], [3, 900]],
    what: "Jeder neue Rekord bei einem Kraft- oder Ausdauer-Test bringt zusätzlich Gold (bisher ¼ bis 2½ Tagesgold je nach Sprung).",
    eff: v => `+${fmtAmt(v)} Tagesgold je Rekord (≈ +${fmt(v * dayGold())})`, gain: (v, x) => ({ g: v * x.D * x.prMo, note: x.prNote }) },
  { id: "bestaetigt", ast: "Erfolge", name: "Beständigkeit", s: v => `+${fmtAmt(v)}`, tiers: [[0.5, 600], [1, 750]],
    what: "Eine Bestwert-Bestätigung (Test fast so gut wie dein Rekord) bringt zusätzlich Gold (bisher 0,15 Tagesgold).",
    eff: v => `+${fmtAmt(v)} Tagesgold je Bestätigung (≈ +${fmt(v * dayGold())})`, gain: (v, x) => ({ g: v * x.D * x.cfMo, note: x.cfNote }) },
  /* Turnier: Gold aus dem Turnier und günstiger aufrüsten. Preisgeld lohnt sich umso mehr, je weiter man kommt. */
  { id: "siegpraemie", ast: "Turnier", name: "Siegprämie", s: v => `+${v}`, tiers: [[25, 900], [60, 1500], [120, 3000]],
    what: "Jeder gewonnene Turnierkampf bringt zusätzlich Gold (mit dem Zuschlag deiner Turnierklasse).",
    eff: v => `+${v} Gold je Sieg im Turnier`, gain: (v, x) => ({ g: v * x.wins * x.cls, per: "Turnier", note: x.winNote }) },
  { id: "preisgeld", ast: "Turnier", name: "Preisgeld", s: v => `+${v} %`, tiers: [[10, 800], [20, 1500], [35, 3000], [50, 6000]],
    what: "Die Prämie für deinen Endplatz steigt – zusätzlich zum Zuschlag deiner Turnierklasse. Je weiter du kommst, desto mehr lohnt es sich: Platz 40 bekommt 2.000, das Gold-K.-o. 6.500, der Sieg 40.000 (ohne Klassenzuschlag).",
    eff: v => `+${v} % Preisgeld für den Endplatz`, gain: (v, x) => ({ g: v / 100 * x.prize, per: "Turnier", note: x.prizeNote }) },
  { id: "alchemie", ast: "Turnier", name: "Alchemist", s: v => `−${v} %`, tiers: [[20, 1000], [35, 2500]],
    what: "Tränke in der Waffenkammer werden günstiger (Kampfelixier, Konzentrationstrank, Heldentrank, Trank der Meisterschaft).",
    eff: v => `Tränke ${v} % günstiger` },
  { id: "schmied", ast: "Turnier", name: "Schmied", s: v => `${v} %`, tiers: [[60, 1500], [70, 4000], [80, 9000]],
    what: "Beim Aufrüsten bringt das alte Ausrüstungsteil mehr Gold zurück. Ein Mythisch-Teil kostet so bis zu 6.000 weniger.",
    eff: v => `altes Teil bringt ${v} % statt 50 % zurück` },
  /* Kampf (bis 2.52 „Dauerhafte Stärkung“ in der Waffenkammer, S.boosts): ohne Reihenfolge, frei wählbar. */
  { id: "erfahrung", ast: "Kampf", fight: true, name: "Kampferfahrung", w: "im Turnier und in Rivalen-Duellen", s: v => `+${fmtAmt(v)}`, tiers: [[0.5, 6000], [1, 20000], [2, 45000], [3, 100000]],
    what: "Alle fünf Attribute zählen im Kampf höher. Gilt im Turnier und in Rivalen-Duellen.", eff: v => `+${fmtAmt(v)} Kampfwert` },
  { id: "routine", ast: "Kampf", fight: true, name: "Turnierroutine", w: "in jedem Turnierkampf", s: v => `${v}\u00a0%`, tiers: [[5, 10000], [10, 25000], [15, 60000]],
    what: "Deine Form zählt im Turnier näher an der Bestform: Jede Stufe holt einen Teil des Abstands zu 100\u00a0% auf (Stufe 1: 5\u00a0%, also 70\u00a0% → 71,5\u00a0% und 90\u00a0% → 90,5\u00a0%). Weil oben jeder Prozentpunkt mehr zählt, bringt das bei jeder Form etwa gleich viel.",
    eff: v => `${v}\u00a0% des Abstands zur Bestform` },
  { id: "nerven", ast: "Kampf", fight: true, needTour: 32, needTxt: "frei nach einmal Gold-K.-o.", name: "Nervenstärke", w: "in jedem K.-o.-Kampf des Turniers", s: v => `+${v}`, tiers: [[1, 8000], [2, 24000]],   /* 3.141: 12.000/35.000 → 8.000/24.000 – wirkt nur in wenigen K.-o.-Kämpfen je Turnier */
    what: "Extra-Kampfwert in jedem K.-o.-Kampf des Turniers (Gold- und Silber-K.-o.), nicht in der Gruppenphase.", eff: v => `+${v} Kampfwert` },
  /* 2.92 (Pauls Wunsch, Late Game): die stärksten Rivalen suchen mit Taktik gezielt die größte Lücke – Lückenschluss hebt das schwächste Kampf-Attribut */
  { id: "luecke", ast: "Kampf", fight: true, name: "Lückenschluss", w: "im Turnier und in Rivalen-Duellen", s: v => `+${v}`, tiers: [[3, 5000], [6, 12000], [10, 25000]],
    what: "Dein schwächstes Kampf-Attribut zählt höher. Starke Rivalen greifen mit Taktik gezielt deine größte Lücke an – genau die wird kleiner. Wirkt immer auf das Attribut, das gerade am schwächsten ist.",
    eff: v => `+${v} auf dein schwächstes Attribut${typeof lueckeAb === "function" && lueckeAb() ? ` (jetzt ${lueckeAb()} · ${duelRole(lueckeAb())})` : ""}` }
];
PERKS.forEach(p => p.max = p.tiers.length);
const PERK_ASTE = [["Gold", "Mehr Gold und Zinsen"], ["Truhen", "Mehr und bessere Truhen"], ["Haus", "Ordnung lohnt sich mehr"],
  ["Erfolge", "Fasten, Rekorde und Bestätigungen bringen mehr Gold"], ["Turnier", "Mehr Gold aus dem Turnier, günstiger aufrüsten"], ["Kampf", "Fähigkeiten für Turnier und Rivalen-Duelle"]];
const dayGold = () => Math.max(10, rewardStats().avgDay || 0);
/* Ø Wert einer Zufallstruhe in Tagesgold: gewöhnlich 77 % × 0,185 + selten 20 % × 0,7 + episch 3 % × 1,85 ≈ 0,34 (3.39; 3.38 0,38; bis 3.37 0,41) */
const CHEST_EV = 0.34;
const perkDef = id => PERKS.find(p => p.id === id);
const perkL = id => { const p = perkDef(id); return Math.min((S && S.perks && S.perks[id]) || 0, p ? p.max : 0); };
const perkV = id => { const p = perkDef(id), L = perkL(id); return L ? p.tiers[L - 1][0] : (Array.isArray(p?.tiers[0][0]) ? [0, 0] : 0); };
const perkCost = p => perkL(p.id) < p.max ? p.tiers[perkL(p.id)][1] : Infinity;
const perkOpen = p => (!p.need || perkL(p.need) >= 1) && (!p.needTour || (typeof tierOpen === "function" && tierOpen(p.needTour)));
const blitzMin = () => ORD.blitzMin + perkV("blitz");
const effPrice = r => Math.max(1, Math.round(r.price * (1 - perkV("feilschen") / 100)));
function learnPerk(id) {
  const p = perkDef(id); if (!p || perkL(id) >= p.max || !perkOpen(p)) return null;
  const c = perkCost(p); if (goldBalance() < c) return null;
  const now = Date.now(), mk = monthKey(now), e = { id: uid(), t: now, k: "perk", perk: id, lv: perkL(id) + 1, name: `${p.name} Stufe ${perkL(id) + 1}`, g: -c, his: true };
  S.perks = S.perks || {}; S.perks[id] = perkL(id) + 1;
  (LOGS[mk] = LOGS[mk] || []).push(e); saveState(); saveLog(mk);
  return e;
}
/* Rückgängig eines Talent-Kaufs: Stufe zurück (nur wenn es die letzte Stufe dieses Talents war) */
function undoPerk(e) { if (e.k === "perk" && !e.back && S.perks && S.perks[e.perk] === e.lv) S.perks[e.perk] = e.lv - 1; }
/* 2.62: Pauls erste drei Talentkäufe (Goldader, Ordnungsprämie, Sparbuch, je Stufe 1) waren die Testphase: auf seinen Wunsch
   zurückgenommen, ohne Erstattung. Der Eintrag bleibt im Verlauf (e.back), sein Gold bleibt so, wie es vor dem Update angezeigt wurde. */
const TEST_PERKS = ["goldader", "praemie", "zins"];
function testPerkEntries() {
  const first = {};
  for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "perk" && e.lv === 1 && !e.back && TEST_PERKS.includes(e.perk) && (!first[e.perk] || e.t < first[e.perk][1].t)) first[e.perk] = [mk, e];
  return Object.values(first);
}

/* ---------- Artefakte ----------
   S.arts = {id: Stufe 1–5}. Beim Öffnen einer Truhe: Chance gewöhnlich 4 %, selten 12 %, episch 35 % (+ Spürsinn).
   Doppelter Fund = Stufe +1. Bonus: +5 % Gold je Stufe auf Einträge, die das Attribut voranbringen (Haus: Haus-Aufgaben). */
const ARTS = [
  { id: "aKelch", attr: "6bc7c5ac", icon: "♨", name: "Kelch der Erholung" }, { id: "aKraeut", attr: "6bc7c5ac", icon: "✿", name: "Kräuterbeutel" },
  { id: "aHantel", attr: "8ade31d0", icon: "⚒", name: "Hantel des Titanen" }, { id: "aGuertel", attr: "8ade31d0", icon: "⛨", name: "Kriegsgürtel" },
  { id: "aStiefel", attr: "S1", icon: "➶", name: "Windläufer-Stiefel" }, { id: "aAtem", attr: "S1", icon: "◎", name: "Atemstein" },
  { id: "aRing", attr: "fdd59cf2", icon: "♛", name: "Siegelring" }, { id: "aFeder", attr: "fdd59cf2", icon: "✒", name: "Goldene Feder" },
  { id: "aKompass", attr: "S2", icon: "✧", name: "Kompass der Freiheit" }, { id: "aKiste", attr: "S2", icon: "▣", name: "Vorratskiste" },
  { id: "aBesen", attr: "haus", icon: "⌂", name: "Besen der Ordnung" }, { id: "aSchl", attr: "haus", icon: "⚿", name: "Hausschlüssel" }
];
const ART_MAX = 5, ART_CHANCE = { 1: 0.04, 2: 0.12, 3: 0.35, 4: 0.6, 5: 1 };   // legendär und mythisch ab 2.25
const artL = id => (S && S.arts && S.arts[id]) || 0;
const artAttrName = a => a.attr === "haus" ? "Haus & Garten" : (S.nodes[a.attr]?.name || "Attribut");
function artBonus(attr) { return ARTS.filter(a => a.attr === attr).reduce((s, a) => s + 0.05 * artL(a.id), 0); }
function rollArtifact(c) {
  const ch = (ART_CHANCE[c.tier] || 0.04) + perkV("spuersinn") / 100; if (rng() >= ch) return null;
  const pool = ARTS.filter(a => artL(a.id) < ART_MAX); if (!pool.length) return null;
  const a = pool[Math.floor(rng() * pool.length)];
  S.arts = S.arts || {}; S.arts[a.id] = artL(a.id) + 1; c.art = a.id; c.artL = S.arts[a.id];
  return a;
}
/* Gold-Faktor eines Eintrags: Goldader + Ordnungsprämie + Artefakt des stärksten Attributs */
function goldMult(e) {
  let m = 1 + perkV("goldader") / 100 + (typeof shadowGold === "function" ? shadowGold() / 100 : 0);   // Schattenarmee (2.23)
  const t = S.tasks[e.task];
  if (t && t.ord) m += perkV("praemie") / 100 + artBonus("haus");
  else { const top = (e.xa || []).filter(p => p[1] > 0).sort((a, b) => b[1] - a[1])[0]; if (top) m += artBonus(top[0]); }
  const rg = typeof rageAt === "function" ? rageAt(e.t || Date.now()) : null; if (rg) { m *= 1 + rg.r; e.rage = rg.r; }   // Rage-Modus (3.10) und Glückssieg (3.22)
  return m;
}

/* ---------- Zinsen ----------
   Einmal pro Tag (beim ersten Öffnen): Zinsen auf das Gold, für verpasste Tage nachgeholt (höchstens 30). */
function interestTick(now = Date.now()) {
  const L = perkL("zins"); if (!L || !goldCfg().on) { if (S) S.zinsT = dayStart(now); return 0; }
  const today = dayStart(now), from = S.zinsT || today; if (from >= today) { S.zinsT = today; return 0; }
  const days = Math.min(30, Math.round((today - from) / DAY)), rate = perkV("zins")[0] / 100, cap = perkV("zins")[1];
  let bal = goldBalance(), sum = 0; for (let k = 0; k < days; k++) { const z = Math.min(cap, Math.floor(Math.max(0, bal) * rate)); sum += z; bal += z; }
  S.zinsT = today;
  if (sum > 0) { const mk = monthKey(now), e = { id: uid(), t: now, k: "zins", name: "Zinsen", days, g: sum, his: true }; (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk); }
  saveState();
  return sum;
}

/* ---------- „Während du weg warst“ ----------
   Nach mindestens 6 Stunden Pause: Karte oben auf „Held“ mit Zinsen, Level-Veränderung, Hauszustand, Fälligem und Truhen. */
const AWAY_MIN = 6 * 3600e3;
let awayDone = false;
function awayTick() {
  if (!S || awayDone) return; awayDone = true;
  const now = Date.now(), seen = S.seen || 0;
  const zins = interestTick(now);
  if (seen && now - seen >= AWAY_MIN) {
    let tilg = 0; try { if (typeof loanTick === "function") tilg = loanTick(now).reduce((a, r) => a + (r.entry.tilg.t || 0), 0); touch(); } catch (e) {}   // 3.67: Tilgung vor dem Vergleich buchen
    const H = S.hist || {}, k0 = toDateInput(seen), snap = H[k0], m = model(), items = [];
    if (zins > 0) items.push({ icon: "◉", text: `Zinsen: +${fmt(zins)} Gold`, good: true });
    const c0 = S.seenSnap && Math.abs((S.seenSnap.t || 0) - seen) < 3600e3 ? S.seenSnap.c : snap ? snap.c : null;
    if (c0 != null) { const d = m.level - c0; if (Math.abs(d) >= 0.05) items.push({ icon: d > 0 ? "▲" : "▼", text: `Charakter ${d > 0 ? "+" : "−"}${fmt1(Math.abs(d))} Level`, good: d > 0 });
    }
    { const base = awayBase(seen, snap); if (base) items.push(...awayAttrItems(m, base, seen, now, tilg)); }
    try { const sk = awaySkItem(seen); if (sk) items.push(sk); } catch (e) { console.error(e); }   // 3.129: Fähigkeitspunkte
    if (S.ord && typeof ordHouseZ === "function") {
      let zs = 0, zw = 0; for (const t of ordTasks()) { const c = ordCond(t, seen, ordLastBefore(t.id, seen)); if (c == null) continue; const w = Math.max(0.1, +t.ord.w || 1); zs += w * c; zw += w; }
      const z0 = zw ? zs / zw : null, z1 = ordHouseZ(now); if (z0 != null && z1 != null && Math.abs(z1 - z0) >= 0.01) items.push({ icon: "⌂", text: `Hauszustand ${Math.round(z0 * 100)} → ${Math.round(z1 * 100)} %`, good: z1 > z0, act: "haus" });
      const due0 = ordTasks().map(t => ({ t, c: ordCond(t, now) })).filter(x => x.c != null && ordDue(x.t, now).due); const due = ordRanked(due0, now).map(x => x.t);   // größter Gewinn zuerst (3.34)
      if (due.length) items.push({ icon: "!", text: `${due.length} Haus-Aufgaben fällig: ${due.slice(0, perkL("rueckblick") ? 99 : 3).map(t => t.name).join(", ")}${!perkL("rueckblick") && due.length > 3 ? " …" : ""}`, act: "haus" });
    }
    const nc = goldCfg().on ? rewardStats().closed.length : 0; if (nc) items.push({ icon: "▣", text: `${nc} ${nc === 1 ? "Truhe wartet" : "Truhen warten"} auf dich`, good: true, act: "loot" });
    if (items.length) S.away = { t: now, since: seen, items };
  }
  S.seen = now; S.seenSnap = awaySnap(); saveState();
}
function seenTick() { if (!S) return; const now = Date.now(); if (now - (S.seen || 0) > 10 * 60000) { S.seen = now; S.seenSnap = awaySnap(); saveState(); } }
/* 3.67 (Pauls Wunsch): Stand aller Attribute, Talente und Messwerte beim letzten Öffnen, damit die Karte auch
   Hintergrund-Veränderungen zeigt (Mehrarbeit fällt aus dem 28-Tage-Schnitt, Tilgung senkt die Restschuld, Verfall …). */
function awaySnap() {
  const m = model(), n = {};
  for (const r of m.roots) if ((m.info[r.id].share || 0) > 0) n[r.id] = Math.round(m.info[r.id].level * 100) / 100;
  for (const id of histNodeIds(m)) if (m.info[id]) n[id] = Math.round(m.info[id].level * 100) / 100;
  const out = { t: Date.now(), c: Math.round(m.level * 100) / 100, n };
  try { const sk = awaySkSnap(); if (sk) out.sk = sk; } catch (e) { console.error(e); }
  return out;
}
/* 3.129 (Pauls Wunsch): In der Pause erreichte Etappen und Fähigkeitspunkte. Verglichen wird mit dem Stand beim letzten Öffnen:
   tot = ganze Punkte, earn = je Attribut, pool = freier Topf, ba = ★ Bonus, e = je Messwert [erreichte Etappe, Punkte]. */
function awaySkSnap() {
  if (!S.sk || typeof skPoints !== "function") return null;
  const P = skPoints(), e = {}; for (const ab of SK_AB) for (const x of P.ev[ab]) e[x.id] = [x.reached, Math.round(x.lin * 100) / 100];   // 3.179: lineare Punkte, die Kurve gilt fürs ganze Attribut
  return { crv: 1, tot: P.total, earn: Object.assign({}, P.earn), pool: P.pool, ba: P.ba, e };
}
function awaySkItem(seen) {
  const b = S.seenSnap && S.seenSnap.sk; if (!b || !S.sk || Math.abs((S.seenSnap.t || 0) - seen) >= 3600e3) return null;
  const P = skPoints(), hits = [], old = {}; for (const ab of SK_AB) old[ab] = P.ev[ab].reduce((a, x) => a + (b.e[x.id] ? b.e[x.id][1] : x.lin), 0);
  if (!b.crv) { b.crv = 1; for (const ab of SK_AB) { const q0 = skSplit(old[ab]), q1 = skSplit(skCurve(old[ab])); b.tot += q1.n - q0.n; b.pool += q1.pool - q0.pool; b.earn[ab] = (b.earn[ab] || 0) + q1.own - q0.own; } }   // Stand von vor 3.179 umrechnen
  for (const ab of SK_AB) for (const x of P.ev[ab]) { const o = b.e[x.id]; if (!o || x.reached <= o[0]) continue;
    const dl = P.ev[ab].lin - old[ab], dp = dl > 0 ? (x.lin - o[1]) / dl * (skCurve(P.ev[ab].lin) - skCurve(old[ab])) : 0, ne = x.reached - Math.max(o[0], x.base); if (dp < 0.01 || ne < 1) continue;
    hits.push({ dp, tx: `${ab} · ${x.n.name}: ${ne > 1 ? `${ne} Etappen bis ` : "Etappe "}${skEtapTxt(x, ab, x.reached)} erreicht (+${fmt1(dp)} P)` }); }
  const dba = P.ba - (b.ba || 0); if (dba > 0) hits.push({ dp: dba, tx: `★ Bonus-Attribut: +${fmt(dba)} P` });
  if (!hits.length) return null;
  hits.sort((a, c) => c.dp - a.dp);
  const d = P.total - b.tot, sub = hits.slice(0, 4).map(h => h.tx); if (hits.length > 4) sub.push(`+${hits.length - 4} weitere`);
  const wo = SK_AB.filter(ab => P.earn[ab] > (b.earn[ab] || 0)).map(ab => `${ab} +${fmt(P.earn[ab] - (b.earn[ab] || 0))}`); if (P.pool > b.pool) wo.push(`freier Topf +${fmt(P.pool - b.pool)}`);
  if (d > 0 && wo.length) sub.push(`Gutgeschrieben: ${wo.join(" · ")}`); else if (d <= 0) sub.push("Zählt zum nächsten ganzen Punkt");
  return { icon: "✦", text: d > 0 ? `+${fmt(d)} ${d === 1 ? "Fähigkeitspunkt" : "Fähigkeitspunkte"}` : "Fähigkeiten: Etappe erreicht", good: true, act: "skills", sub };
}
/* 3.129: Beim Verlassen den Stand festhalten, damit kurz vorher selbst Verdientes nicht als „während du weg warst“ erscheint. */
function awayLeave() { if (!S || !S.seen || Date.now() - S.seen >= AWAY_MIN) return; S.seenSnap = awaySnap(); S.seen = S.seenSnap.t; saveState(); }
function awayBase(seen, snap) {
  const b = S.seenSnap; if (b && b.n && Math.abs((b.t || 0) - seen) < 3600e3) return b.n;
  if (snap) return Object.assign({}, snap.n || {}, snap.a || {});   // Fallback: Tagesstand (Messwerte auf 0,1 gerundet)
  return null;
}
const AWAY_ATTR = 0.1, AWAY_NODE = 0.2;
function awayReason(id, d, seen, now, tilg) {
  const n = S.nodes[id]; if (!n) return "";
  const ins = [], out = []; let hit = 0, tg = 0;
  for (const mk in LOGS) for (const e of LOGS[mk]) {
    if (id === WORK_NODE_ID() && e.k === "task" && e.task === WORK_TASK) {
      if (e.t >= seen - 28 * DAY && e.t < now - 28 * DAY) out.push(e);
      else if (e.t > seen && e.t <= now) ins.push(e);
      continue;
    }
    if (e.t <= seen || e.t > now) continue;
    if (e.tilg && e.node === id) { tg += e.tilg.t || 0; continue; }
    if (e.node === id || (Array.isArray(e.x) && e.x.some(v => (Array.isArray(v) ? v[0] : v) === id))) hit++;
  }
  if (out.length) { const ds = [...new Set(out.sort((a, b) => a.t - b.t).map(e => fmtDM(e.t)))]; return `Mehrarbeit vom ${ds.slice(0, 3).join(", ")}${ds.length > 3 ? " …" : ""} aus dem 28-Tage-Schnitt gefallen`; }
  if (ins.length) return `neue Mehrarbeit im 28-Tage-Schnitt`;
  if (tg > 0) return `Tilgung ${fmt(Math.round(tg))} €, Restschuld gesunken`;
  if (hit) return hit === 1 ? "neuer Eintrag" : `${hit} neue Einträge`;
  return d < 0 ? "Verfall ohne neue Einträge" : "automatisch berechnet";
}
function WORK_NODE_ID() { return "49ace320"; }
const fmtDM = t => { const d = new Date(t); return `${d.getDate()}.${d.getMonth() + 1}.`; };
function awayAttrItems(m, base, seen, now, tilg) {
  const out = [];
  for (const r of m.roots) {
    if (!((m.info[r.id].share || 0) > 0)) continue;
    const a0 = base[r.id]; if (a0 == null) continue;
    const da = m.info[r.id].level - a0, subs = [];
    const walk = (id, depth) => { for (const c of m.kids[id] || []) {
      const v0 = base[c.id], inf = m.info[c.id];
      const kids = (m.kids[c.id] || []).length && depth < 3;
      if (kids) walk(c.id, depth + 1);
      else if (v0 != null && inf) { const d = inf.level - v0; if (Math.abs(d) >= AWAY_NODE) subs.push({ id: c.id, name: c.name || (S.nodes[c.id] || {}).name, d }); }
    } };
    walk(r.id, 1);
    if (Math.abs(da) < AWAY_ATTR && !subs.length) continue;
    subs.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const sub = subs.slice(0, 3).map(x => `${x.name} ${x.d > 0 ? "+" : "−"}${fmt1(Math.abs(x.d))}: ${awayReason(x.id, x.d, seen, now, tilg)}`);
    if (subs.length > 3) sub.push(`+${subs.length - 3} weitere`);
    const up = da >= 0;
    out.push({ icon: Math.abs(da) < 0.05 ? "≈" : up ? "▲" : "▼", text: Math.abs(da) < 0.05 ? `${r.name} kaum verändert` : `${r.name} ${up ? "+" : "−"}${fmt1(Math.abs(da))}`, good: Math.abs(da) < 0.05 ? undefined : up, id: r.id, sub });
  }
  return out;
}
/* 3.70: Saga-Meldungen der Erzrivalen seit der Pause (entstehen erst nach awayTick in rankTick, darum hier live) */
function awaySaga(a) { const A = S.rivals && S.rivals.arch; return ((A && A.ev) || []).filter(e => e.t >= a.since).slice(-4).map(e => ({ icon: e.w === "jw" || e.w === "sh" ? "◆" : "⚔", text: e.tx.replace(/<[^>]+>/g, ""), act: "rank" })); }
function awayCardHtml() {
  const a = S.away; if (!a || !a.items || Date.now() - a.t > 12 * 3600e3) return "";
  const h = Math.round((a.t - a.since) / 3600e3), when = h >= 48 ? `${Math.round(h / 24)} Tage` : `${h} Stunden`;
  return `<section class="sheetcard awaycard" style="gap:10px;margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><h3 style="margin:0">Während du weg warst</h3><button class="link small" data-act="awayclose">Schließen</button></div>
    <div class="small muted">Seit ${esc(when)}</div>
    <div style="display:grid;gap:8px">${[...a.items, ...awaySaga(a)].map(it => `<${it.act || it.id ? "button" : "div"} class="awayrow"${it.act === "skills" ? ` data-act="awayskills"` : it.act ? ` data-act="tab" data-tab="${it.act}"` : it.id ? ` data-act="open" data-id="${esc(it.id)}"` : ""}><span class="awayico${it.good ? " good" : it.good === false ? " bad" : ""}" aria-hidden="true">${esc(it.icon)}</span><span>${esc(it.text)}${(it.sub || []).map(x => `<span class="small muted" style="display:block;margin-top:2px">${esc(x)}</span>`).join("")}</span></${it.act || it.id ? "button" : "div"}>`).join("")}</div></section>`;
}

/* ---------- Ansicht im Schatz-Tab: Talente und Sammlung ---------- */
function lootTabs() {
  const t = UI.lootTab || "schatz";
  return `<div class="chiprow" role="group" aria-label="Bereich" style="margin-bottom:14px">${[["schatz", "Schatz"], ["waffen", "Waffenkammer"], ["talente", "Vorteile"], ["sammlung", "Sammlung"]].map(([k, l]) => `<button data-act="loottab" data-id="${k}" aria-pressed="${k === t}">${l}${k === "sammlung" ? ` <span class="muted num">${ARTS.filter(a => artL(a.id)).length}/${ARTS.length}</span>` : ""}</button>`).join("")}</div>`;
}
/* Echte Zahlen für den Ertrag der Gold-Talente (2.53): Rekorde, Bestätigungen, Fasten, Turnier. Fehlt etwas, wird mit einer
   genannten Annahme gerechnet, damit man trotzdem vergleichen kann. */
function perkStats() {
  const now = Date.now(), D = dayGold(), from = now - 90 * DAY; let pr = 0, cf = 0, first = Infinity;
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.k === "task") first = Math.min(first, e.t); if (e.t < from) continue; if (e.pr) pr++; if (e.cf) cf++; }
  const mo = clamp((now - first) / (30.4 * DAY), 1, 90 / 30.4), x = { D, bal: goldBalance() };
  /* Grundlage ohne die eigenen Talent-Zuschläge: Gold aus Einträgen und aus Haus-Aufgaben im Monat */
  x.taskMo = D * 30.4 / (1 + perkV("goldader") / 100);
  let ho = 0, g0 = Infinity; const f30 = now - 30 * DAY;
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.k !== "task" || e.his || !(e.g > 0)) continue; g0 = Math.min(g0, e.t); if (e.t >= f30 && S.tasks[e.task] && S.tasks[e.task].ord) ho += e.g; }
  { let ne = 0; for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && !e.his && e.t >= f30) ne++; x.entMo = ne * 30.4 / clamp((now - g0) / DAY, 7, 30); }   // Einträge im Monat (Zufallsfunde)
  x.houseMo = ho * 30.4 / clamp((now - g0) / DAY, 7, 30) / (1 + perkV("praemie") / 100 + artBonus("haus"));   // Gold gibt es bei manchen erst seit Kurzem: ab dem ersten Gold-Eintrag rechnen
  const per = (n, real, unit, ass, nom) => n > 0 ? [real, `bei ${fmt1(real)} ${unit} im Monat`] : [ass, `angenommen ${fmt1(ass)} ${nom || unit} im Monat`];
  [x.prMo, x.prNote] = per(pr, pr / mo, "Rekorden", 2, "Rekorde");
  [x.cfMo, x.cfNote] = per(cf, cf / mo, "Bestätigungen", 4);
  const fasts = typeof fastList === "function" ? fastList().filter(f => f.c > 0 && f.h >= 24 && f.e >= now - 56 * DAY).length : 0;
  [x.fastMo, x.fastNote] = per(fasts, fasts * 30.4 / 56, "Fasten ab 24 h", 4.3);
  const lg = (S.tourLog || []).filter(t => t.pl).slice(-1)[0], cls = typeof tourClsNext === "function" ? tourClsNext().prize : 1;   // inkl. Meister-Sterne (2.90)
  x.cls = cls;
  x.wins = lg && lg.w ? lg.w : 15; x.winNote = lg && lg.w ? `bei ${lg.w} Siegen wie im letzten Turnier` : "angenommen 15 Siege je Turnier";
  x.prize = (lg ? tourPrize(lg.pl[0]) : 2000) * cls; x.prizeNote = lg ? `bei Platz ${lg.pl[0]} wie im letzten Turnier` : "angenommen Platz 40 im Silber-K.-o.";
  return x;
}
function perkGainHtml(p, L, c, x) {
  if (!p.gain) return "";
  const v = k => k ? p.tiers[k - 1][0] : (Array.isArray(p.tiers[0][0]) ? [0, 0] : 0), a = p.gain(v(L), x), b = p.gain(v(L + 1), x), d = b.g - a.g; if (!(d > 0.5) && !(b.alt && b.alt.g > (a.alt ? a.alt.g : a.g))) return "";
  const per = b.per === "Turnier" ? "je Turnier" : "im Monat";
  /* Amortisation als Text (2.60: „nach ≈ 1 Monaten“ → „nach ≈ einem Monat“) */
  const payTxt = (n, tour) => tour ? (n <= 1.05 ? "bezahlt sich nach einem Turnier" : `bezahlt sich nach ≈ ${fmt1(n)} Turnieren`)
    : n < 0.95 ? "bezahlt sich in unter einem Monat" : n <= 1.05 ? "bezahlt sich nach ≈ einem Monat" : `bezahlt sich nach ≈ ${fmt1(n)} Monaten`;
  const pay = payTxt(c / d, b.per === "Turnier");
  if (b.alt && a.alt !== undefined) { const d2 = b.alt.g - (a.alt ? a.alt.g : a.g);
    return `<br><span class="muted">≈ +${fmt(d)} Gold ${per} (${esc(b.note)})${d2 > d ? ` · ${esc(b.alt.label)} ≈ +${fmt(d2)}, ${payTxt(c / d2, false).replace("bezahlt sich", "bezahlt")}` : ` · ${pay}`}</span>`; }
  return `<br><span class="muted">≈ +${fmt(d)} Gold ${per} (${esc(b.note)}) · ${pay}</span>`;
}
function perkFightHtml(p, L) {
  if (!p.fight || typeof boostKw !== "function") return "";
  const ctx = boostCtx(), kw = boostKw(p, L + 1, ctx);
  return `${p.id === "routine" ? `<br><span class="muted">≈ +${fmt1(kw)} Kampfwert bei deiner Form ${fmt(ctx.W * 100)}\u00a0%</span>` : ""}<br>Siegchance in einem engen Kampf: 50\u00a0% → <b class="num">${evenOdds(kw)}\u00a0%</b>`;
}
function perkCardHtml(p, bal, days, x) {
  const L = perkL(p.id), open = perkOpen(p), full = L >= p.max, c = perkCost(p), can = open && !full && bal >= c;
  const ladder = p.tiers.map(([v, cost], k) => `<span class="pt${k < L ? " on" : k === L ? " next" : ""}"><b>${esc(p.s(v))}</b><span class="num">${k < L ? "✓" : fmt(cost)}</span></span>`).join("");
  const cur = L ? `<b>${esc(p.eff(p.tiers[L - 1][0]))}</b>${p.w ? " " + esc(p.w) : ""}` : `<span class="muted">noch nicht gelernt</span>`;
  let next;
  if (full) next = `<span class="small" style="color:var(--gold);font-weight:700">Höchste Stufe erreicht</span>`;
  else if (open) next = `<div class="perk-next"><span class="small">Stufe ${L + 1}: ${p.fight && L ? "insgesamt " : ""}<b>${esc(p.eff(p.tiers[L][0]))}</b>${perkFightHtml(p, L)}${perkGainHtml(p, L, c, x)}<br><span class="muted">${can ? "jetzt leistbar" : esc(days(c))}</span></span>
      <button class="btn${can ? " gold" : ""}" data-act="perklearn" data-id="${p.id}" ${can ? "" : "disabled"} aria-label="${esc(p.name)} Stufe ${L + 1} lernen für ${fmt(c)} Gold">${coin}${fmt(c)}</button></div>`;
  else next = `<span class="small">Stufe ${L + 1}: <b>${esc(p.eff(p.tiers[L][0]))}</b>${perkFightHtml(p, L)}${perkGainHtml(p, L, c, x)}<br><span class="muted">${p.need && perkL(p.need) < 1 ? `braucht ${esc(perkDef(p.need).name)}` : `🔒 ${esc(p.needTxt || "noch gesperrt")}`}</span></span>`;   // gesperrt: Wirkung trotzdem zeigen (2.53)
  return `<div class="perk${L ? " on" : ""}${open ? "" : " locked"}"><div class="perk-main"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${esc(p.name)}</b><span class="small muted num">Stufe ${L} / ${p.max}</span></div>
    ${p.what ? `<span class="small muted">${esc(p.what)}</span>` : ""}
    <span class="small">${p.what ? "Jetzt: " : ""}${cur}</span>
    <div class="ptiers">${ladder}</div>${next}</div></div>`;
}
function viewPerks() {
  const bal = goldBalance(), D = dayGold(), x = perkStats();
  const days = c => { const d = Math.max(0, c - bal) / D; return d < 1 ? "jetzt" : d < 60 ? `≈ ${Math.ceil(d)} Tage Gold` : `≈ ${fmt1(d / 30.4)} Monate Gold`; };
  let h = `<div class="erk small muted" style="margin-bottom:12px">Vorteile kaufst du mit Gold. Sie wirken dauerhaft, nie auf Level oder XP: auf Gold, Truhen, Komfort und im Kampf. Jede Stufe ersetzt die vorige. Alle Vorteile sind frei wählbar, in jeder Reihenfolge. Bei Gold-Vorteilen steht, was sie mit deinen echten Zahlen bringen und wann sie sich bezahlt haben. Gerechnet mit ${fmt(D)} Gold pro Tag (Tagesgold).</div>`;
  for (const [ast, sub] of PERK_ASTE) {
    const free = true;   // 2.60: keine Abhängigkeiten mehr
    h += `<section><div class="sechead"><h3>${esc(ast)}</h3><span class="small muted">${esc(sub)}</span></div><div class="perktree${free ? " free" : ""}">`;
    for (const p of PERKS.filter(y => y.ast === ast)) h += perkCardHtml(p, bal, days, x);
    h += `</div></section>`;
  }
  return h;
}
function viewArts() {
  const n = ARTS.filter(a => artL(a.id)).length;
  let h = `<div class="erk small muted" style="margin-bottom:12px">Artefakte findest du selten beim Öffnen von Truhen (gewöhnlich ${ART_CHANCE[1] * 100 + perkV("spuersinn")} %, selten ${ART_CHANCE[2] * 100 + perkV("spuersinn")} %, episch ${ART_CHANCE[3] * 100 + perkV("spuersinn")} %, legendär ${Math.min(100, ART_CHANCE[4] * 100 + perkV("spuersinn"))} %, mythisch immer). Jedes gibt +5 % Gold je Stufe auf Einträge, die sein Attribut voranbringen. Doppelte Funde heben die Stufe (bis ${ART_MAX}).</div>
    <div class="sheetcard" style="gap:6px;margin-bottom:14px"><div style="display:flex;justify-content:space-between"><b>Sammlung</b><span class="num">${n} / ${ARTS.length}</span></div>${bar(n / ARTS.length, "thin xp")}</div>`;
  const groups = [...new Set(ARTS.map(a => a.attr))];
  h += `<div class="artgrid">`;
  for (const g of groups) for (const a of ARTS.filter(x => x.attr === g)) {
    const L = artL(a.id), col = g === "haus" ? "var(--gold)" : colorOf(g);
    h += L ? `<div class="art on" style="--pc:${col}"><span class="art-ico" aria-hidden="true">${esc(a.icon)}</span><b>${esc(a.name)}</b><span class="small muted">${esc(artAttrName(a))}</span><span class="art-stars" aria-label="Stufe ${L} von ${ART_MAX}">${"★".repeat(L)}<span class="muted">${"★".repeat(ART_MAX - L)}</span></span><span class="small num" style="color:var(--gold)">+${L * 5} % Gold</span></div>`
      : `<div class="art"><span class="art-ico" aria-hidden="true">?</span><b class="muted">Unbekannt</b><span class="small muted">${esc(artAttrName(a))}</span></div>`;
  }
  return h + `</div>`;
}

/* Abzeichen für die Sammlung */
BADGES.push(
  { id: "art1", icon: "✦", name: "Fundstück", desc: "Erstes Artefakt", tier: 1, val: () => ARTS.filter(a => artL(a.id)).length, goal: 1 },
  { id: "art6", icon: "✦", name: "Sammler", desc: "6 verschiedene Artefakte", tier: 2, val: () => ARTS.filter(a => artL(a.id)).length, goal: 6 },
  { id: "art12", icon: "✦", name: "Kurator", desc: "Alle 12 Artefakte", tier: 3, val: () => ARTS.filter(a => artL(a.id)).length, goal: 12 },
  { id: "perk5", icon: "✚", name: "Gelehrt", desc: "5 Talentstufen gelernt", tier: 1, val: () => Object.values((S && S.perks) || {}).reduce((s, v) => s + v, 0), goal: 5 }
);

/* ---------- Ereignisse ---------- */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "loottab") { UI.lootTab = id; render(); }
  else if (a === "awayskills") { UI.tab = "skills"; render(); scrollTop0(); }   // 3.137: Fähigkeiten beim Helden
  else if (a === "awayclose") { delete S.away; saveState(); render(); }
  else if (a === "perklearn") { const p = perkDef(id); if (!p) return; if (!armed(b, `${p.name} für ${fmt(perkCost(p))}?`)) return;
    const e = learnPerk(id); if (!e) { toast("Nicht genug Gold."); return; } const nb = checkBadges(); render();
    toast(`✚ ${esc(e.name)} gelernt · ${goldTxt(e.g)}${nb.length ? `<br>🏅 Abzeichen: ${nb.map(x => esc(x.name)).join(", ")}` : ""}`, e.id); }
});
