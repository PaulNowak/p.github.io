/* ========== Spezialfähigkeiten (3.23, Pauls Konzept vom 18.12.2026, Doku grind-konzept-spezialfaehigkeiten.md) ==========
   - Etappen: Jeder Messwert eines Attributs hat Etappen bei Messwert-Level 50, 55 … 100 (11). Jede erreichte Etappe bringt
     Anteil des Messwerts am Attribut × 20 Punkte (auf L100 = 220). Seit 3.179 sind die ersten 150 Punkte je Attribut leichter, siehe skCurve.
     Nur echte Messungen ab dem Start (kein Rückblick): STR/AGI aus Messpunkten (hist) ab S.sk.start; INT/PER/VIT nur Etappen über dem
     Stand beim Start (vorhandenes Vermögen, Haus, bisheriges Verhalten zählt nicht); VIT aus dem Talent-Level, höchster erreichter Stand.
   - Je Attribut zwei Fähigkeiten (A/B), frei wählbar, Rang 1–10, bezahlt mit den Punkten dieses Attributs (Rang 5 = 70, Rang 10 = 220).
   - Plätze: Platz 1 frei (100 %), Platz 2–5 mit Gold UND verdienten Punkten, je Platz drei Ausbaustufen (bis 100/75/60/50 %).
   - Ladung: volle Wirkung nur mit laufendem Grind im Attribut, sonst anteilig, mindestens 30 %.
   - Wirkung im Rundenkampf (03k_rank.js duelFightSk) für Rivalen-Duelle und voll im Turnier (Unterschied kommt ganz auf die Siegchance). */
const SK_ET = { from: 50, step: 5, n: 11 };
const SK_COST = [0, 6, 16, 30, 48, 70, 95, 122, 152, 185, 220];   // kumuliert je Rang
const SK_FLEX = 0.1, SK_CONV = 2;   // freier Anteil, Umtausch 2 : 1 (3.33)
/* 3.179 (Pauls Vorschlag, Anlass INT 85,7 Ende 2028 mit nur 77 Punkten): Die ersten 150 Punkte eines Attributs sind leichter zu verdienen, die letzten 70 schwerer.
   s = lineare Punkte aller erreichten Etappen (Weg vom Start bis Level 100 = 220). Nach der Hälfte des Wegs sind es 150 Punkte (× 1,36), die zweite Hälfte bringt
   die restlichen 70 (× 0,64). Gilt für alle fünf Attribute gleich; bei Level 100 bleiben es 220, und nirgends sind es weniger Punkte als vorher. */
const SK_CRV = { full: 220, half: 110, easy: 150 };
const skCurve = s => s <= SK_CRV.half ? s * SK_CRV.easy / SK_CRV.half : s >= SK_CRV.full ? s : SK_CRV.easy + (s - SK_CRV.half) * (SK_CRV.full - SK_CRV.easy) / (SK_CRV.full - SK_CRV.half);
const skSplit = raw => { const n = Math.floor(raw + 1e-6), own = Math.floor(n * (1 - SK_FLEX) + 1e-6); return { n, own, pool: n - own }; };   // ganze Punkte: 90 % ins Attribut, der Rest in den Topf (3.45)
const SK_MAXR = 10, SK_INT_H = 5.5;   // INT-Ladung: Softwareanalyse Ø der letzten 5 Arbeitstage ÷ 5,5 h (3.24)
const SK_SLOTS = [
  [[100, 0, 0]],
  /* 3.165 (Pauls Wunsch): Gold rund 60 % günstiger (1,6 Mio. → 605.000), Punkte-Hürden gleich; die späten Plätze wirken schwächer und waren am teuersten */
  [[50, 3000, 30], [75, 12000, 100], [100, 30000, 180]],
  [[40, 20000, 200], [60, 35000, 280], [75, 55000, 360]],
  [[30, 40000, 380], [45, 60000, 480], [60, 80000, 580]],
  [[25, 60000, 600], [40, 90000, 750], [50, 120000, 900]]];
const skEx = r => Math.max(0, r - 5), skM5 = r => Math.min(r, 5);
const pct0 = x => `${fmt(x * 100)}\u00a0%`;
/* 3.30 (Pauls Einwand: Sechster Sinn, Berserker und Zermürben zu stark, die beiden letzten vor allem im ausgeglichenen Build):
   Berserker und Zermürben ×0,6, Sechster Sinn 8 statt 9 % je Rang, Unverwüstlich 14 statt 12 % je Rang (bis 60 % Lebenspunkte).
   3.46 (Pauls Wunsch, Berserker wirkte mittelmäßig): Berserker ×0,7 statt ×0,6 des Ursprungs (0,34 je Rang bis 5, dann +1,05).
   Summe eng + 5 dahinter, Rang 5 | 10 – Paul: 25 | 51 → 27 | 53 (Feld 22–29 | 44–56); ausgeglichen: 31 | 61 → 34 | 64 (Feld 21–35 | 26–64, nicht Spitze);
   ×0,8 hätte im ausgeglichenen Build wieder vorn gelegen (37 | 66). */
const SKILLS = [
  { id: "vern", ab: "STR", ic: "💥", name: "Vernichtungsschlag", sub: "Waffe des Außenseiters", p: r => ({ ko: 0.0525 * r }), txt: x => `${pct0(x.ko)} je Treffer sofort K.o.` },
  { id: "bers", ab: "STR", ic: "🔥", name: "Berserker", sub: "Comeback, wenn es eng wird", p: r => ({ bers: 0.34 * skM5(r) + 1.05 * skEx(r) }), txt: x => `bis +${fmt(x.bers * 100)}\u00a0% Schaden, je weniger Lebenspunkte du hast` },
  { id: "blitz", ab: "AGI", ic: "⚡", name: "Blitzstart", sub: "zuerst und doppelt zuschlagen", p: r => ({ ini: Math.min(1, 0.15 * r), extra: Math.min(0.9, 0.06 * r + 0.06 * skEx(r)) }), txt: x => `+${fmt(x.ini * 100)} Prozentpunkte erster Schlag · ${pct0(x.extra)} Chance nachzusetzen` },
  { id: "zerm", ab: "AGI", ic: "🌀", name: "Zermürben", sub: "je länger, desto stärker", p: r => ({ zerm: 1.45 * skM5(r) + 3.6 * skEx(r) }), txt: x => `jeder Treffer senkt die Abwehr des Gegners um ${fmt1(x.zerm)}` },
  { id: "vorb", ab: "INT", ic: "🎩", name: "Auf alles vorbereitet", sub: "Treffer gehen ins Leere", p: r => ({ decoy: 0.06 * skM5(r) + 0.045 * skEx(r) }), txt: x => `${pct0(x.decoy)} der gegnerischen Treffer gehen ins Leere` },
  { id: "ana", ab: "INT", ic: "🧠", name: "Analyse", sub: "kämpfen, wo du stark bist", p: r => ({ tac: 0.04 * r, dfb: 0.07 * r, dfbG: 1 }),   /* 3.235: dfbG = Grenze DUEL2_P.ana gilt · 3.178 (Pauls Wunsch): feste Werte ohne Wirkungsgrad, je Rang 7 % Abwehr mit dem besten Wert und +4 Taktik (Rang 10: 70 % / +40) */ txt: x => `${pct0(x.dfb)} der Angriffe wehrst du mit deinem besten Wert ab${duelVer() === 2 ? `, höchstens ${DUEL2_P.ana} Level über dem passenden` : ""} · +${fmt(x.tac * 100)} Prozentpunkte Taktik (Angriff auf die größte Lücke)` },   // 3.31 neu: hilft unausgeglichenen Profilen (Pauls Wunsch, Urahara)
  { id: "unv", ab: "VIT", ic: "🛡", name: "Unverwüstlich", sub: "einmal wieder aufstehen", p: r => ({ last: Math.min(1, 0.14 * r), lastHp: 0.1 + 0.1 * skEx(r) }), txt: x => `${pct0(x.last)} Chance, einen K.o. zu überstehen (mit ${fmt(x.lastHp * 100)}\u00a0% Lebenspunkten)` },
  { id: "haut", ab: "VIT", ic: "🪨", name: "Eiserne Haut", sub: "weniger Schaden", p: r => ({ haut: 0.06 * skM5(r) + 0.045 * skEx(r) }), txt: x => `${pct0(x.haut)} weniger Schaden` },
  { id: "sinn", ab: "PER", ic: "👁", name: "Sechster Sinn", sub: "Volltreffer und Konter", p: r => ({ crit: 0.08 * r, counter: Math.min(0.8, 0.08 * r) }), txt: x => `+${fmt(x.crit * 100)} Prozentpunkte Volltreffer · ${pct0(x.counter)} Konter` },
  { id: "schw", ab: "PER", ic: "🎯", name: "Schwachstelle", sub: "Volltreffer zählen mehr", p: r => ({ weak: 0.3 * r, crit: 0.05 * r }), txt: x => `Volltreffer ×${fmt1(2 + x.weak).replace(".", ",")} statt ×2 · +${fmt(x.crit * 100)} Prozentpunkte Volltreffer` }];
const skDef = id => SKILLS.find(s => s.id === id);
/* 3.49 Duell 2.0 – Fähigkeiten nach Build (Pauls Auftrag 20.12. 15:55: „motivierend, Grind-unterstützend, echte taktische Entscheidungen
   wie die Abwägung des passenden Builds“). Je Attribut eine Spezialisten- und eine Allround-Fähigkeit:
   - Spezialist (k 1,5–2): Wirkung × (Attribut ÷ Schnitt deiner fünf Werte)^k – im eigenen Build die stärkste Wahl, woanders schwach.
     Berserker (STR), Zermürben (AGI), Analyse (INT, seit 3.178 mit festen Werten ohne Wirkungsgrad),
     Eiserne Haut (VIT), Schwachstelle (PER).
   - Allrounder (k 0,3): für jeden Build brauchbar – Vernichtungsschlag (STR), Blitzstart (AGI), Vorbereitet (INT), Unverwüstlich (VIT), Sechster Sinn (PER).
   Jedes Plus im Attribut macht die Fähigkeit stärker (Grind), die Ladung aus dem echten Training bleibt. F = Grundstärke, G = Faktor bis Rang 10.
   Abstimmung (Summe eng + 5 dahinter gegen 25 Rivalen-Profile, Rang 5 | 10): Spezialist im eigenen Build 38 | 53–66, in fremden Builds 4–28 auf Rang 5;
   Allrounder 20–38 auf Rang 5 in allen Builds. Paul (57/27/39/69/43): Vernichtungsschlag 34 | 65, Berserker 37 | 65, Blitzstart 32 | 61,
   Vorbereitet 34 | 67, Analyse 31 | 51, Unverwüstlich 31 | 59, Sechster Sinn 32 | 60, Zermürben 5 | 13, Eiserne Haut 9 | 14, Schwachstelle 10 | 31.
   Mechanik in 2.0: Berserker mit geglätteter Kurve (0,21 je Rang bis 5, dann 0,30), Sechster Sinn = Konter + Ausweichen (statt Volltreffer),
   Unverwüstlich steht mit mehr Lebenspunkten auf (bis 60 %). Im klassischen Duell (Backup) gelten die alten Werte unverändert. */
/* 3.50 (Pauls Wunsch): Berserker auf Rang 10 im STR-Build ≈ 65 – der Zuwachs ab Rang 6 hängt zusätzlich an (STR ÷ bester anderer Wert)² („dom“).
   Vernichtungsschlag für STR-Builds attraktiver: Grund-K.o. ×0,6, dazu bei Wucht-Treffern + K.o. × 1,5 × (STR ÷ Schnitt)² („koS“).
   Ergebnis (Rang 5 | 10): Berserker STR 38 | 65, andere Builds 15–24 | 37–51, STR+INT 37 | 72, Paul 37 | 82 (fragil, STR und INT vorn – der „kluge Berserker“);
   Vernichtungsschlag STR 33 | 50 (vorher 21 | 36), AGI 31 | 56, VIT 28 | 49, INT 26 | 49, PER 15 | 28, ausgeglichen 22 | 37, Paul 37 | 69. */
/* 3.52 (Pauls Wunsch „Ausreißer minimal ausgleichen, Reihenfolge darf bleiben“): Berserker-Zuwachs ab Rang 6 mit (STR ÷ bester anderer)^4
   (Paul Rang 10: 81 → 76, STR-Build bleibt 65) · Vorbereitet G 0,85 und Blitzstart G 0,68 (im INT-Build Rang 10 nicht mehr über Analyse: 72 → 62/62)
   · Sechster Sinn k 0,15, G 0,85 (Streuung Rang 5 STR 20 bis INT 36, Rang 10 ≤ 64) · Vernichtungsschlag F 0,34, Wucht-Zusatz mit (STR ÷ Schnitt)^1,5.
   Matrix danach (Rang 5 | 10): Spezialisten im eigenen Build 37–40 | 65–66; Allrounder je Build unter dem Spezialisten des Builds;
   Paul: Vernichtungsschlag 37 | 69, Berserker 36 | 76, Vorbereitet 34 | 57, Blitzstart 32 | 53, Sechster Sinn 32 | 57, Unverwüstlich 32 | 58, Analyse 30 | 50. */
const SK2 = { vern: { F: 0.34, G: 1.04, k: 0.3, all: 1, koS: 1.5, koE: 1.5 }, bers: { F: 0.78, G: 1.82, k: 2, dom: 1, domE: 4 }, blitz: { F: 1.169, G: 0.68, k: 0.3, all: 1 }, zerm: { F: 0.52, G: 0.66, k: 1.5 },
  vorb: { F: 0.907, G: 0.85, k: 0.3, all: 1 }, ana: { F: 1, G: 1, k: 0 }, unv: { F: 1.912, G: 2.99, k: 0.3, all: 1 }, haut: { F: 0.47, G: 0.87, k: 1.5 },
  sinn: { F: 1.54, G: 0.85, k: 0.15, all: 1 }, schw: { F: 0.36, G: 1.3, k: 1.5 } };
const SK_CAP = { ini: 1, extra: 0.9, counter: 0.9, last: 1, decoy: 0.75, dfb: 0.75, tac: 0.75, haut: 0.75, ko: 0.75 };
let skVecMem = { v: -1 };
const skVec = () => { if (skVecMem.v !== ver || skVecMem.S !== S) skVecMem = { v: ver, S, a: typeof tourMyVec === "function" && S ? tourMyVec() : [50, 50, 50, 50, 50] }; return skVecMem.a; };
/* 3.178 (Pauls Wunsch): Analyse hat keinen Wirkungsgrad mehr (k = 0, F = G = 1), für jeden Build gelten dieselben Prozente. Mit dem besten Wert abzuwehren
   hilft im Kampf von selbst umso mehr, je weiter er über den anderen liegt – der Faktor (3.161 bester ÷ Schnitt, davor INT ÷ Schnitt) zählte das doppelt.
   Siegchance eng/5 dahinter, Rang 5 | 10: Sim 2027 (89/63/80/85/51) 11/6 | 22/16 (vorher 10/6 | 15/10), heute (60/27/41/72/44) 13/6 | 26/19, ausgeglichen 1/3 | 3/6. */
/* 3.235 (Pauls Einwand 30.12.: „idR zu stark, weil sie für viele der Charaktere die beste Wahl ist“): Der beste Wert hebt die Abwehr höchstens um 25 Level
   (DUEL2_P.ana). Vorher wuchs Analyse mit der Lücke zwischen bestem und schwächstem Wert und lag auf Rang 10 bei 5 von 6 Beispiel-Charakteren vorn.
   Summe eng + 5 dahinter, Rang 10, vorher → jetzt (beste andere): Geschäftsmann 69 → 43 (43), Bodybuilder 52 → 26 (34), Läufer 57 → 27 (32),
   Familienvater 45 → 38 (42), Student 49 → 34 (52), Aussteiger 53 → 33 (36), Paul etwa 42 → 36 (49). Verworfen: 5 % je Rang ohne Grenze (Paul 32, Extreme weiter vorn). */
function skBuildQ(d, A) { A = A || skVec(); const m = A.reduce((a, b) => a + b, 0) / 5; if (!(m > 0)) return 1;
  const q = Math.pow(A[SK_AB.indexOf(d.ab)] / m, SK2[d.id].k); return clamp(q, 0.4, 2.5); }
function skP(d, r, A) {
  if (duelVer() !== 2) return d.p(r);
  A = A || skVec(); const c = SK2[d.id], i = SK_AB.indexOf(d.ab), m = A.reduce((a, b) => a + b, 0) / 5 || 1;
  const dom = c.dom ? clamp(Math.pow(A[i] / Math.max(1, ...A.filter((_, j) => j !== i)), c.domE || 2), 0.2, 2.5) : 1;
  const f = c.F * (1 + (c.G - 1) * Math.max(0, r - 5) / 5 * dom) * skBuildQ(d, A);
  if (d.id === "sinn") return { counter: Math.min(0.9, 0.05 * r * f), eva: 0.08 * r * f };
  /* 3.58 (Pauls Einwand: unausgewogen – Rang 5 schon 100 %, Rang 6 Sprung auf 50 % Lebenspunkte, Rang 7–10 ohne Zuwachs): gleichmäßige Kurve.
     Chance (0,1725 + 0,1035 × Rang) × Build-Faktor, Lebenspunkte nach dem Aufstehen (9 + 5 × Rang) % × Build-Faktor (bis 60 %).
     Summe eng + 5 dahinter, Rang 1/3/5/7/10: VIT-Build 11/22/36/53/57 · ausgeglichen 8/15/23/36/47 · Paul 9/16/27/39/56 · STR-Build 7/15/24/37/49. */
  if (d.id === "unv") { const q = skBuildQ(d, A); return { last: Math.min(1, (0.1725 + 0.1035 * r) * q), lastHp: Math.min(0.6, (0.09 + 0.05 * r) * q) }; }
  const p = d.id === "bers" ? { bers: 0.21 * Math.min(r, 5) + 0.30 * Math.max(0, r - 5) } : d.p(r), o = {};
  for (const k in p) o[k] = k === "lastHp" ? Math.min(0.6, p[k] * f) : SK_CAP[k] ? Math.min(SK_CAP[k], p[k] * f) : p[k] * f;
  if (c.koS) o.koS = Math.min(0.75, o.ko * c.koS * Math.pow(clamp(A[i] / m, 0.4, 2.5), c.koE || 2));
  return o; }
/* 3.55 Rivalen-Fähigkeiten (nur Duell 2.0, Pauls Wunsch: Gegner sollen mitwachsen): Spezialist des stärksten Attributs (voller Platz) und
   Allrounder des zweitstärksten (halber Platz), voll geladen, Rang nach Level: round((L − 40) / 6) – Level 50 ≈ 2, 70 = 5, 90 ≈ 8, 100 = 10.
   Simulation: fängt etwa die Hälfte von Pauls Fähigkeits-Vorsprung auf (erwartete Siege gegen 96 Rivalen: 25,5 → 22,2; mit Berserker Rang 5: 33,0 → 28,9). */
const SK_SPEC = ["bers", "zerm", "haut", "ana", "schw"], SK_ALLR = ["vern", "blitz", "unv", "vorb", "sinn"];   // Reihenfolge wie DUEL_ORDER
const rivalSkRank = L => clamp(Math.round((L - 40) / 6), 0, 10);
/* 3.62 (Pauls Wunsch 21.12.): Signatur-Fähigkeiten nach Charakter statt nach Profil – [Fähigkeit, Gewicht]. Gewicht 1 + 0,5 wie bisher,
   1,25 + 0,25 bei einer klar dominanten Fähigkeit (z. B. Gojō Infinity → Vorbereitet, Nanami 7:3 → Schwachstelle, Kirishima → Eiserne Haut).
   Ohne Eintrag gilt die Regel nach Profil (Spezialist des stärksten Attributs + Allrounder des zweitstärksten). */
const RIVAL_SK = { rv01: [["vorb", 1], ["ana", 0.5]], rv02: [["vorb", 1], ["ana", 0.5]], rv03: [["zerm", 1], ["blitz", 0.5]], rv04: [["haut", 1], ["vern", 0.5]], rv05: [["vern", 1], ["unv", 0.5]], rv06: [["vern", 1], ["haut", 0.5]], rv07: [["vern", 1], ["schw", 0.5]], rv08: [["ana", 1], ["vorb", 0.5]], rv09: [["sinn", 1.25], ["blitz", 0.25]], rv10: [["bers", 1], ["haut", 0.5]], rv11: [["bers", 1], ["blitz", 0.5]], rv12: [["ana", 1], ["sinn", 0.5]], rv13: [["blitz", 1], ["schw", 0.5]], rv14: [["schw", 1], ["ana", 0.5]], rv15: [["vorb", 1], ["ana", 0.5]], rv16: [["blitz", 1.25], ["zerm", 0.25]], rv17: [["schw", 1.25], ["blitz", 0.25]], rv18: [["schw", 1], ["sinn", 0.5]], rv19: [["blitz", 1], ["vern", 0.5]], rv20: [["zerm", 1.25], ["blitz", 0.25]], rv21: [["schw", 1], ["vern", 0.5]], rv22: [["unv", 1.25], ["vorb", 0.25]], rv51: [["vern", 1], ["schw", 0.5]], rv50: [["vern", 1.25], ["haut", 0.25]], rv48: [["blitz", 1], ["schw", 0.5]], rv49: [["vern", 1], ["haut", 0.5]], rv23: [["unv", 1.25], ["bers", 0.25]], rv24: [["blitz", 1], ["bers", 0.5]], rv25: [["bers", 1], ["haut", 0.5]], rv26: [["haut", 1.25], ["unv", 0.25]], rv27: [["unv", 1], ["schw", 0.5]], rv28: [["vorb", 1], ["ana", 0.5]], rv29: [["sinn", 1], ["schw", 0.5]], rv30: [["zerm", 1], ["schw", 0.5]], rv31: [["haut", 1], ["vern", 0.5]], rv32: [["zerm", 1], ["schw", 0.5]], rv33: [["schw", 1], ["vern", 0.5]], rv34: [["bers", 1], ["haut", 0.5]], rv35: [["haut", 1], ["unv", 0.5]], rv36: [["zerm", 1], ["sinn", 0.5]], rv37: [["ana", 1], ["haut", 0.5]], rv38: [["zerm", 1.25], ["ana", 0.25]], rv39: [["unv", 1], ["vern", 0.5]], rv40: [["blitz", 1.25], ["sinn", 0.25]], rv41: [["ana", 1], ["vern", 0.5]], rv42: [["sinn", 1], ["schw", 0.5]], rv43: [["vern", 1], ["haut", 0.5]], rv44: [["vorb", 1], ["vern", 0.5]], rv45: [["zerm", 1.25], ["vorb", 0.25]], rv46: [["zerm", 1], ["blitz", 0.5]], rv47: [["vorb", 1.25], ["sinn", 0.25]], rv52: [["vorb", 1.25], ["vern", 0.25]], rv53: [["bers", 1], ["vern", 0.5]], rv54: [["zerm", 1], ["vern", 0.5]], rv55: [["unv", 1], ["ana", 0.5]], rv56: [["zerm", 1.25], ["haut", 0.25]], rv57: [["ana", 1.25], ["haut", 0.25]], rv58: [["vorb", 1], ["blitz", 0.5]], rv59: [["vern", 1], ["unv", 0.5]], rv60: [["blitz", 1.25], ["vern", 0.25]], rv61: [["vern", 1], ["unv", 0.5]], rv62: [["unv", 1], ["vern", 0.5]], rv63: [["sinn", 1], ["blitz", 0.5]], rv64: [["bers", 1], ["haut", 0.5]], rv65: [["vorb", 1], ["ana", 0.5]], rv66: [["blitz", 1], ["sinn", 0.5]], rv67: [["bers", 1], ["unv", 0.5]], rv68: [["blitz", 1], ["schw", 0.5]], rv69: [["sinn", 1], ["blitz", 0.5]], rv70: [["bers", 1], ["vern", 0.5]], rv71: [["haut", 1.25], ["unv", 0.25]], rv72: [["sinn", 1], ["ana", 0.5]], rv73: [["zerm", 1], ["vorb", 0.5]], rv74: [["vern", 1], ["blitz", 0.5]], rv75: [["blitz", 1], ["schw", 0.5]], rv76: [["schw", 1.25], ["ana", 0.25]], rv77: [["haut", 1.25], ["vern", 0.25]], rv78: [["haut", 1], ["vern", 0.5]], rv79: [["vern", 1], ["blitz", 0.5]], rv80: [["vorb", 1], ["ana", 0.5]], rv81: [["blitz", 1], ["sinn", 0.5]], rv82: [["zerm", 1], ["vorb", 0.5]], rv83: [["blitz", 1.25], ["schw", 0.25]], rv84: [["haut", 1], ["bers", 0.5]], rv85: [["zerm", 1.25], ["ana", 0.25]], rv86: [["vern", 1], ["haut", 0.5]], rv87: [["schw", 1], ["blitz", 0.5]], rv88: [["haut", 1.25], ["unv", 0.25]], rv89: [["blitz", 1], ["sinn", 0.5]], rv90: [["zerm", 1], ["vern", 0.5]], rv91: [["unv", 1.25], ["vorb", 0.25]], rv92: [["vorb", 1], ["sinn", 0.5]], rv93: [["unv", 1], ["ana", 0.5]], rv94: [["ana", 1], ["vorb", 0.5]], rv95: [["bers", 1], ["unv", 0.5]], rv96: [["vern", 1], ["bers", 0.5]], rv98: [["vorb", 1], ["sinn", 0.5]], rvA1: [["vern", 1], ["blitz", 0.5]], rvA2: [["zerm", 1], ["schw", 0.5]] };
Object.assign(RIVAL_SK, { rv95_alt: [["haut", 1], ["unv", 0.5]], rv93_alt: [["vorb", 1], ["ana", 0.5]], rv04_alt: [["vorb", 1], ["sinn", 0.5]], rv44_alt: [["zerm", 1], ["vorb", 0.5]], rv43_alt: [["vorb", 1], ["sinn", 0.5]] });   // 3.187: ausgeschiedene Figuren (RIVAL_GONE)
/* 3.73 (Pauls Wunsch): Jinwoo bekommt eigene Fähigkeiten aus Solo Leveling. Sie schalten sich mit seinem Level frei und nutzen die
   Mechanik einer bestehenden Fähigkeit (gleiche Kampfregeln). Gesamtgewicht wie bei anderen Rivalen 1,5, mit jedem Schatten +0,05
   (8 Schatten: 1,9 – die Schattenarmee macht ihn als Erzrivalen etwas stärker). [ab Level, Name, Untertitel, Symbol, Mechanik, Anteil] */
const JW_SK = [
  [0, "Spurt", "schneller als jeder E-Rang", "💨", "blitz", 1, 67],
  [45, "Mordlust", "Gegner erstarren vor Angst", "🩸", "zerm", 0.8],
  [50, "Verstümmeln", "Dolche zielen auf Schwachstellen", "🗡", "vern", 1, 75],
  [57, "Schattenarmee", "„Erhebe dich.“ – Schatten fangen Treffer ab", "🌑", "vorb", 0],
  [65, "Tarnung", "unsichtbar ausweichen, aus dem Nichts kontern", "👤", "sinn", 0.8],
  [67, "Schattentausch", "tauscht blitzschnell den Platz mit einem Schatten", "🔄", "blitz", 1],
  [75, "Herrscher-Autorität", "unsichtbare Kraft zerschmettert den Gegner", "✋", "vern", 1.2],
  [80, "Herrscherdomäne", "im eigenen Reich stärker, je enger es wird", "👑", "bers", 1]];
function jwSkList(L, r, v) {
  const A = S && S.rivals && S.rivals.arch, nSh = A && typeof JW_SH !== "undefined" ? JW_SH.filter(x => L >= x[0] || (A.jwSh || []).includes(x[1])).length : 0;   // 3.177: auch in der Simulation mit den Schatten seines Levels
  const on = JW_SK.filter(x => L >= x[0] && !(x[6] && L >= x[6])).map(x => ({ x, w: x[4] === "vorb" ? 0.4 + 0.2 * nSh : x[5] }));
  if (!on.length) return [];
  const tot = 1.5 + 0.05 * nSh, sum = on.reduce((a, b) => a + b.w, 0);
  return on.map(({ x, w }) => [Object.assign({}, skDef(x[4]), { name: x[1], sub: x[2], ic: x[3], jw: 1 }), r, Math.round(w / sum * tot * 100) / 100]);
}
function rivalSkList(v, L, id) { const r = rivalSkRank(L); if (!r || duelVer() !== 2) return [];
  if (id === "rvA2") return jwSkList(L, r, v);
  if (id && RIVAL_SK[id]) return RIVAL_SK[id].map(([s, f]) => [skDef(s), r, f]);
  const o = [0, 1, 2, 3, 4].sort((a, b) => v[b] - v[a]); return [[skDef(SK_SPEC[o[0]]), r, 1], [skDef(SK_ALLR[o[1]]), r, 0.5]]; }
function rivalSk(v, L, id) { const l = rivalSkList(v, L, id); if (!l.length) return null; const out = {};
  for (const [d, r, f] of l) { const p = skP(d, r, v); for (const k in p) out[k] = (out[k] || 0) + (k === "lastHp" ? p[k] : p[k] * f); }
  for (const k in SK_CAP) if (out[k]) out[k] = Math.min(SK_CAP[k], out[k]);
  if (id === "rv95" && typeof BROLY_FX !== "undefined") out.rage = BROLY_FX.rage;   // 3.192: Brolys Kampfrausch
  return out; }
/* Text der Wirkung (Sechster Sinn hat in 2.0 eine eigene Mechanik) */
const skTxt = (d, x) => d.id === "sinn" && x.eva != null ? `${pct0(x.counter)} Konter · weicht aus: gegnerische Treffer ≈ −${fmt(x.eva * 25)} Prozentpunkte`
  : d.id === "vern" && x.koS != null ? `${pct0(x.ko)} je Treffer sofort K.o., bei Wucht-Treffern ${pct0(Math.min(0.75, x.ko + x.koS))}` : d.txt(x);
const SK_AB = ["STR", "AGI", "VIT", "INT", "PER"];
const SK_CHARGE_TXT = { STR: "≥ 6 harte Sätze in 7 Tagen", AGI: "2 Läufe oder 90 min Zone 2 in 7 Tagen", VIT: "Tagesziele der letzten 7 Tage ≥ 60 %", get INT() { return `${DEV.name} Ø 5,5 h an den letzten 5 Arbeitstagen`; }, PER: "Arbeitszeit im Schnitt höchstens 42 h" };
function skState() { if (!S.sk) S.sk = { start: Date.now(), base: {}, et: {}, rk: {}, slot: [1, 0, 0, 0, 0], act: [null, null, null, null, null], sw: 0, rkLog: [] }; return S.sk; }
/* 3.32 (Pauls Wunsch „fairer verteilen“): Langsame Messwerte (Einkommen, Vermögen, Rücklagen, Restschuld, passives Einkommen) haben
   Etappen alle 2,5 Level (21 statt 11, je halbe Punkte). (Bis 3.78: jedes Attribut vom Startstand bis Level 100 genau 220 Punkte wert, seit 3.79 je Messwert 220 × Anteil):
   Wer schon hoch startet (z. B. Status), bekommt für die wenigen restlichen Etappen entsprechend mehr (Faktor skFac). */
const SK_FINE = ["stBrutto", "stNetto1", "05ad260a", "80d926d7", "fpassiv1"];
/* 3.77 (Pauls Wunsch, Beispiel Lymphe Level 14): Bei INT/PER/VIT zählen Etappen, die beim Start schon erreicht waren, nicht. Fair umgekehrt:
   Liegt ein solcher Messwert unter Level 50, beginnen seine Etappen direkt über dem jetzigen Stand (z. B. Lymphe 15, 20 … 100),
   damit der weite Weg nach oben in kleinen Schritten zählt. S.sk.from[id] = erste Etappe (einmal festgelegt), sonst 50. */
/* 3.80 (Pauls Korrektur): Der frühere Beginn gilt nur für Lymphe & Bewegung (weiter Weg). Alle anderen Messwerte: ab Level 50,
   bzw. ab dem Startstand, wenn der höher war. */
const SK_LOWFROM = ["ghLymph1"];
/* 3.126 (Pauls Wunsch): Bei Freiheit (PER) zählen die Etappen ab seinem Startpunkt statt ab Level 50 – sonst liegen die Schritte zu weit weg.
   Die erste Etappe ist die nächste über dem Stand beim Start; die 220 × Anteil verteilen sich dann auf den ganzen Weg bis Level 100. */
const SK_LOWAB = ["PER"];
const skLow = (id, ab) => SK_LOWFROM.includes(id) || SK_LOWAB.includes(ab);
const skFrom = id => (S && S.sk && S.sk.from && S.sk.from[id]) || SK_ET.from;
const skStep = id => SK_FINE.includes(id) ? 2.5 : SK_ET.step;
/* 3.78 (Pauls Wunsch): Geld-Etappen in runden Beträgen – Einkommen alle 500 €, Vermögen alle 5.000 € (ab dem Wert bei der ersten Etappe bis zum
   Ziel bei Level 100). Die Punkte des Messwerts werden nach Level-Abstand auf die Teilstücke verteilt (gleich viel wie vorher insgesamt). */
const SK_VSTEP = { stBrutto: 500, stNetto1: 5000 };
/* 3.125 (Pauls Wunsch): Kraft-Etappen in festen Gewichtsschritten – 2,5 kg, wenn jede Etappe dann noch mindestens 1 Punkt bringt, sonst 5 kg (sonst 10).
   Punkte je Etappe nach Level-Abstand wie beim Geld. Gesamtpunkte je Messwert = 220 × Anteil am Attribut (LOCKS der Kraft), verteilt ab Level 50. */
const SK_KRAFT = "181f50d7012026";
function skVStep(id) {
  if (SK_VSTEP[id]) return SK_VSTEP[id];
  const sh = ((typeof LOCKS !== "undefined" && LOCKS[SK_KRAFT]) || {})[id], n = S && S.nodes && S.nodes[id];
  if (!sh || !n || n.unit !== "kg" || refOf(n) == null || goalOf(n) == null) return 0;
  const ref = refOf(n), goal = goalOf(n), v50 = ref + (SK_ET.from - 30) / 70 * (goal - ref), pts = 220 * sh / 100, range = goal - v50;
  for (const st of [2.5, 5, 10]) if (pts * st / range >= 1) return st; return 10;
}
let skLvMem = {};
function skLevels(id) {
  const n = S && S.nodes && S.nodes[id], vs = skVStep(id), from = skFrom(id), key = `${id}|${from}|${n && vs ? refOf(n) + "|" + goalOf(n) : ""}`;
  if (skLvMem[id] && skLvMem[id].k === key) return skLvMem[id].a;
  let a = [];
  if (vs && n && refOf(n) != null && goalOf(n) != null) {
    const ref = refOf(n), goal = goalOf(n), log = n.scale === "log";
    const vOf = L => log ? ref * Math.exp((L - 30) / 70 * Math.log(goal / ref)) : ref + (L - 30) / 70 * (goal - ref);
    const lOf = v => log ? 30 + 70 * Math.log(v / ref) / Math.log(goal / ref) : 30 + 70 * (v - ref) / (goal - ref);
    let v0 = Math.ceil(vOf(from) / vs - 1e-9) * vs;
    if (!SK_VSTEP[id] && v0 - vOf(from) < vs - 1e-6) v0 += vs;   // 3.125 Kraft: keine Mini-Etappe am Anfang – die erste umfasst mindestens einen vollen Schritt
    for (let v = v0; v < goal - 1e-6; v += vs) a.push(lOf(v));
    a.push(100);
  } else { const st = skStep(id), N = Math.round((100 - from) / st) + 1; for (let i = 1; i <= N; i++) a.push(from + (i - 1) * st); }
  skLvMem[id] = { k: key, a }; return a;
}
const skNof = id => skLevels(id).length;
const skIdx = (L, id) => { const a = skLevels(id); let i = 0; while (i < a.length && L >= a[i] - 1e-9) i++; return i; };
const skLvOf = (idx, id) => skLevels(id)[idx - 1];
/* Gewicht je Etappe (Level-Abstand zur vorigen, Standard = Schrittweite) */
const skWAt = (i, id) => { const a = skLevels(id); return skVStep(id) ? (i <= 1 ? Math.max(0.5, a[0] - skFrom(id) + (a.length > 1 ? 0 : 5)) : a[i - 1] - a[i - 2]) : skStep(id); };
/* Messwerte eines Attributs mit Anteil am Attribut; VIT: die Gesundheits-Talente */
function skMeasures(ab) {
  const m = model(), st = sysStats().find(s => s.ab === ab); if (!st) return [];
  const out = [], walk = (id, sh, d) => { for (const c of m.kids[id] || []) { const i = m.info[c.id]; if (!i || i.skip) continue; const s = sh * (i.share || 0); if (!(s > 0)) continue;
    if ((ab === "VIT" && d === 0) || !(m.kids[c.id] || []).length) out.push({ id: c.id, n: c, sh: s, L: i.level || 0 }); else walk(c.id, s, d + 1); } };
  walk(st.id, 1, 0); return out;
}
const skLvVal = (n, v) => levelForValue(Object.assign({}, n, { cur: v }));
/* Etappen je Messwert: {got (zählt), now (erreicht absolut), base} */
function skEval() {
  const sk = skState(), out = {}; let ch = false;
  if (sk.fromV !== 2) {   // 3.80: frühere Beginne außer Lymphe zurücknehmen (dort war noch nichts verdient)
    sk.fromV = 2; ch = true;
    for (const id of Object.keys(sk.from || {})) if (!SK_LOWFROM.includes(id) && sk.from[id] !== SK_ET.from) { sk.from[id] = SK_ET.from; sk.et[id] = 0; sk.base[id] = 0; }   // alle lagen unter 50
  }
  if (sk.vstepV !== 1) {   // 3.78: Indizes der Geld-Messwerte auf die neuen Teilstücke umrechnen
    sk.vstepV = 1; ch = true;
    for (const id of Object.keys(SK_VSTEP)) {
      const n = S.nodes[id]; if (!n || sk.base[id] == null) continue;
      const oldLv = i => i > 0 ? SK_ET.from + (i - 1) * 2.5 : -1, L = levelForValue(n);
      if ((sk.et[id] || 0) <= sk.base[id]) { sk.base[id] = skIdx(L, id); sk.et[id] = sk.base[id]; }
      else { sk.base[id] = skIdx(oldLv(sk.base[id]), id); sk.et[id] = Math.max(skIdx(oldLv(sk.et[id]), id), sk.base[id]); }
    }
  }
  if (sk.lowV !== 1) {   // 3.126: Freiheit-Messwerte unter Level 50 ohne verdiente Etappe neu ab dem jetzigen Stand beginnen
    sk.lowV = 1; ch = true;
    for (const ab of SK_LOWAB) for (const x of skMeasures(ab)) { const id = x.id;
      if (x.L < SK_ET.from && sk.from && sk.from[id] === SK_ET.from && !((sk.et[id] || 0) > (sk.base[id] || 0))) { delete sk.from[id]; delete sk.base[id]; delete sk.et[id]; } }
  }
  for (const ab of SK_AB) {
    out[ab] = [];
    for (const x of skMeasures(ab)) {
      let reached = 0, base = 0, bestL = 0;
      if ((ab === "STR" || ab === "AGI") && x.n.kind === "wert") {
        for (const h of x.n.hist || []) if (h[0] >= sk.start) { const Lh = skLvVal(x.n, Array.isArray(h[1]) ? h[1][0] : h[1]); bestL = Math.max(bestL, Lh); reached = Math.max(reached, skIdx(Lh, x.id)); }
      } else {
        const now = skIdx(x.L, x.id);
        if (ab === "INT" || ab === "PER" || ab === "VIT") {
          if (!sk.from) sk.from = {};
          if (sk.from[x.id] == null) { const st = skStep(x.id); sk.from[x.id] = skLow(x.id, ab) && x.L < SK_ET.from && (sk.base[x.id] || 0) === 0 && !(sk.et[x.id] > 0) ? Math.max(st, (Math.floor((x.L + st / 2) / st + 1e-9) + 1) * st) : SK_ET.from; ch = true; }
          const now2 = skIdx(x.L, x.id);
          if (sk.base[x.id] == null) { sk.base[x.id] = now2; ch = true; } base = sk.base[x.id];
          if ((sk.et[x.id] || 0) < now2) { sk.et[x.id] = now2; ch = true; }
        }
        if ((sk.et[x.id] || 0) < now) { sk.et[x.id] = now; ch = true; }
        reached = sk.et[x.id] || 0;
      }
      const got = Math.max(0, reached - base), N = skNof(x.id), ws = []; for (let i = 1; i <= N; i++) ws.push(x.sh * 20 * skWAt(i, x.id) / SK_ET.step);
      const rest = ws.slice(base).reduce((a, b) => a + b, 0);
      out[ab].push({ id: x.id, n: x.n, sh: x.sh, L: x.L, reached, base, got, N, ws, rest, w: N > base ? rest / (N - base) : 0, bestL });
    }
    /* 3.79 (Pauls Wunsch): Jeder Messwert ist 220 × Anteil am Attribut wert (Einkommen 35 % = 77 Punkte), verteilt nach Level-Abstand auf alle
       seine Etappen – repräsentativ für sein Gewicht im Attribut, nicht für den Restweg. Vor dem Start erreichte Etappen bringen nichts. */
    const shSum = out[ab].reduce((a, x) => a + x.sh, 0) || 1;
    /* 3.80 (Pauls Korrektur): die Punkte des Messwerts (220 × Anteil) verteilen sich auf die Etappen ab dem Start (ab Level 50 bzw. höherem
       Startstand) bis Level 100 – vor dem Start erreichte Etappen sind weder Punkte noch Anzeige. */
    for (const x of out[ab]) { const T = 220 * x.sh / shSum, W = x.ws.slice(x.base).reduce((a, b) => a + b, 0) || 1; x.tot = T; x.wsf = x.ws.map((w, i) => i < x.base ? 0 : w / W * T);
      const open = x.wsf.slice(x.base); x.wf = open.length ? open.reduce((a, b) => a + b, 0) / open.length : 0;
      x.pts = x.wsf.slice(x.base, Math.max(x.base, x.reached)).reduce((a, b) => a + b, 0);
      /* 3.127 (Pauls Wunsch): Ein Messwert, der beim Start schon ganz oben stand (keine offene Etappe), schreibt seine Punkte einmalig gut –
         sonst wäre gerade der best erfüllte Wert nichts wert (bei Paul: Wasser). */
      if (x.base > 0 && x.base >= x.N) { x.pts = T; x.full = true; }
      /* 3.125: Beim Umstieg auf Gewichtsschritte geht kein verdienter Punkt verloren – der Stand nach den alten 5-Level-Etappen bleibt als Untergrenze. */
      if (ab === "STR" && !SK_VSTEP[x.id] && skVStep(x.id)) { if (!sk.kfloor) sk.kfloor = {};
        if (sk.kfloor[x.id] == null) { const oi = x.bestL >= SK_ET.from - 1e-9 ? Math.min(SK_ET.n, Math.floor((x.bestL - SK_ET.from) / SK_ET.step + 1e-9) + 1) : 0; sk.kfloor[x.id] = T * oi / SK_ET.n; ch = true; }
        if (sk.kfloor[x.id] > x.pts) { x.floor = sk.kfloor[x.id]; x.pts = sk.kfloor[x.id]; } } }
    /* 3.179: x.lin = lineare Punkte, x.pts = tatsächliche (Kurve auf das ganze Attribut, je Messwert anteilig), x.nx = was seine nächste Etappe jetzt bringt */
    const sLin = out[ab].reduce((a, x) => a + x.pts, 0), k = sLin > 0 ? skCurve(sLin) / sLin : 1; out[ab].lin = sLin; out[ab].k = k;
    for (const x of out[ab]) { x.lin = x.pts; x.pts = x.lin * k; const i = Math.max(x.reached, x.base); x.nx = i < x.N ? skCurve(sLin + skAdd(x, i + 1)) - skCurve(sLin) : 0; }
  }
  if (ch) saveState();
  return out;
}
/* Lineare Punkte, die dazukommen, wenn der Messwert Etappe i erreicht (die Untergrenze aus 3.125 ist schon gutgeschrieben) */
const skAdd = (x, i) => Math.max(0, x.wsf.slice(x.base, i).reduce((a, b) => a + b, 0) - x.lin);
let skPtsMem = { k: "" };
function skPoints() {
  const k = `${ver}|${dayStart(Date.now())}`; if (skPtsMem.k === k && skPtsMem.S === S) return skPtsMem.v;
  /* 3.33 (Pauls Wunsch): 10 % aller verdienten Punkte gehen in einen freien Topf (ohne Verlust auf jedes Attribut verteilbar),
     dazu Umtausch 2 : 1 zwischen Attributen. raw = verdient, own = 80 % davon, fx = aus dem Topf zugeteilt, cv = Umtausch. */
  const ev = skEval(), sk = skState(), v = { ev, raw: {}, earn: {}, spent: {}, free: {}, total: 0, pool: 0, poolFree: 0 };
  const fx = {}, cin = {}, cout = {}; for (const ab of SK_AB) { fx[ab] = 0; cin[ab] = 0; cout[ab] = 0; }
  for (const a of sk.fx || []) fx[a.ab] = (fx[a.ab] || 0) + a.n;
  for (const c of sk.cv || []) { cout[c.from] += c.n; cin[c.to] += c.n / 2; }
  /* 3.45 (Pauls Wunsch): jeder ganze verdiente Punkt ist sichtbar. Je Attribut n ganze Punkte: das Attribut bekommt 90 % abgerundet,
     der Rundungsrest kommt zusätzlich in den Topf (3 → 2 + 1, 10 → 9 + 1, 20 → 18 + 2). Beides wächst nur, der Topf ist nie kleiner als vorher. */
  let rawSum = 0, whole = 0, pool = 0;
  for (const ab of SK_AB) {
    const raw = skCurve(ev[ab].lin), q = skSplit(raw), own = q.own; v.raw[ab] = raw; rawSum += raw; whole += q.n; pool += q.pool;
    v.spent[ab] = SKILLS.filter(s => s.ab === ab).reduce((s, d) => s + SK_COST[skRank(d.id)], 0);
    v.earn[ab] = Math.floor(own + fx[ab] + cin[ab] - cout[ab] + 1e-6); v.free[ab] = v.earn[ab] - v.spent[ab];
  }
  v.total = whole; v.pool = Math.max(pool, Math.floor(rawSum * SK_FLEX + 1e-6)); v.poolFree = v.pool - Object.values(fx).reduce((a, b) => a + b, 0);
  /* 3.74 (Pauls Wunsch): ★ Bonus-Attribut liefert 1 Fähigkeitspunkt je erreichtem Level (0 → 100, also bis 100 Punkte), direkt in den freien Topf.
     Zählt die Übung, nicht Wertung/Reife/Ruhen. Nach „Neu ausrichten“ bleibt der Höchststand (S.ba.skp), neue Punkte erst darüber. */
  v.ba = baSkPts(); v.total += v.ba; v.pool += v.ba; v.poolFree += v.ba;
  v.tw = typeof arenaSkPts === "function" ? arenaSkPts() : 0; v.total += v.tw; v.pool += v.tw; v.poolFree += v.tw;   // 3.183: +10 je Turniersieg
  v.rd = typeof raidSkPts === "function" ? raidSkPts() : 0; v.total += v.rd; v.pool += v.rd; v.poolFree += v.rd;   // 3.211: Raid-Hauptpreis
  v.wdp = typeof wdSkPts === "function" ? wdSkPts() : 0; v.total += v.wdp; v.pool += v.wdp; v.poolFree += v.wdp;   // 3.211: jeder 5. Außenseiter-Sieg im Wochenduell
  skPtsMem = { k, S, v }; return v;
}
/* 3.179: einmalige Meldung, wie viele Punkte die neue Kurve auf das bisher Verdiente dazugibt */
function skCurveNews() { const sk = S && S.rulesV && S.sk; if (!sk || sk.crvV === 1) return null; const P = skPoints(), d = SK_AB.reduce((a, ab) => a + skSplit(P.raw[ab]).n - skSplit(P.ev[ab].lin).n, 0);
  sk.crvV = 1; saveState(); return d > 0 ? `✦ Die ersten 150 Punkte je Attribut sind jetzt leichter zu verdienen. Du bekommst dafür <b>+${fmt(d)} Fähigkeitspunkte</b>.` : null; }
/* 3.75 (Pauls Wunsch): wie ein Attribut bis 220 Punkte, am Level gemessen, fast linear und leicht ansteigend: Punkte = ⌊220 × (L ÷ 100)^1,15⌋
   (≈ 1,6 je Level am Anfang, ≈ 2,5 am Ende; Level 10 = 15, 25 = 44, 50 = 99, 75 = 157, 100 = 220). */
const BA_SK_MAX = 220, BA_SK_E = 1.15;
const baSkAt = L => Math.floor(BA_SK_MAX * Math.pow(clamp(L, 0, 100) / 100, BA_SK_E) + 1e-6);
function baSkPts() { if (typeof baStats !== "function" || !S || !S.ba || !S.ba.on) return 0; let L = 0; try { L = baStats().L; } catch (e) {} return Math.max(S.ba.skp || 0, baSkAt(L)); }
function baSkNext() { let L = 0; try { L = baStats().L; } catch (e) {} const have = baSkPts(); if (have >= BA_SK_MAX) return null; let lo = L, hi = 100; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (baSkAt(m) > have) hi = m; else lo = m; } return hi; }
const skRank = id => Math.min(SK_MAXR, (S && S.sk && S.sk.rk && S.sk.rk[id]) || 0);
const skSlotPct = i => { const st = (S && S.sk && S.sk.slot ? S.sk.slot[i] : i === 0 ? 1 : 0) || 0; return st ? SK_SLOTS[i][st - 1][0] / 100 : 0; };
/* Ladung 0,3–1 je Attribut zum Zeitpunkt t */
let skChMem = { k: "" };
function skCharge(ab, t = Date.now()) {
  t = Math.min(t, Date.now());   // 3.231: für künftige Kämpfe zählt der Stand jetzt. Vorher sah die Ladung für Sonntag schon am Montag nur leere Tage (30 %): Wochenduell-Chancen zu niedrig, Gegner zu schwach
  const k = `${ver}|${Math.floor(t / 3600e3)}`; if (skChMem.k !== k || skChMem.S !== S) skChMem = { k, S, v: {} };
  if (skChMem.v[ab] != null) return skChMem.v[ab];
  let x = 1;
  try {
    if (ab === "STR") x = keepSetsAt(keepSetList(), t) / KEEP_SETS;
    else if (ab === "AGI") { const z = typeof zoneMainTid === "function" ? zoneMainTid() : null; let min = 0, runs = 0; if (z) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === z && e.t > t - 7 * DAY && e.t <= t) { min += +e.a || 0; if (e.run) runs++; } x = z ? Math.max(min / 90, runs / 2) : 1; }
    else if (ab === "INT") { if (typeof devTid === "function" && devTid()) { const M = devDayMap(); let n = 0, h = 0; for (let d = dayAdd(dayStart(t), -1), g = 0; n < 5 && g < 21; d = dayAdd(d, -1), g++) if (devExpected(d)) { h += Math.min(DEV.max, M[d] || 0); n++; } x = n ? (h / n) / SK_INT_H : 1; } }   // 3.24: feste 5,5 h statt eigener Schnitt (Pauls Wunsch)
    else if (ab === "PER") { const n = S.nodes["49ace320"], c = n ? +n.cur : NaN; x = isFinite(c) ? (c <= 42 ? 1 : 1 - (c - 42) / 8 * 0.7) : 1; }
    else if (ab === "VIT") { let s = 0, n = 0; for (let k2 = 1; k2 <= 7; k2++) { const gs = dayGoals(dayAdd(dayStart(t), -k2)); if (gs.length) { s += gs.reduce((a, y) => a + y[1], 0) / gs.length; n++; } } x = n ? (s / n) / 0.6 : 1; }
  } catch (e) { x = 1; }
  return (skChMem.v[ab] = clamp(x, 0.3, 1));
}
/* Kampf-Parameter für Paul (Seite 0): aktive Plätze × Rang × Ladung; null ohne aktive Fähigkeit */
function skParams(t = Date.now(), tour = false, pmO = null) {   // tour: Turnierkampf – nur dort wirkt der Trank der Meisterschaft (3.141)
  if (!S || !S.sk) return null; const sk = S.sk, L = [];
  (sk.act || []).forEach((id, i) => { const d = id && skDef(id), r = d ? skRank(id) : 0, f = skSlotPct(i); if (!d || !r || !f) return;
    const pm = pmO || (tour && typeof potionSkToday === "function" ? potionSkToday(t) : null), c = skCharge(d.ab, t), q = f * (pm ? Math.max(c, Math.min(pm.skMax, c * pm.sk)) : c); /* 3.142: Trank der Meisterschaft – Ladung ×2, höchstens 125 % */ L.push([d, r, q]); });
  return skMix(L);
}
/* Aktive Fähigkeiten [Definition, Rang, Platz × Ladung] zu Kampf-Parametern zusammenfassen; A = eigenes Profil (Simulation, 3.151), sonst das jetzige */
function skMix(L, A) {
  const out = {}; if (!L.length) return null;
  for (const [d, r, q] of L) { const p = skP(d, r, A); for (const k in p) out[k] = (out[k] || 0) + (k === "lastHp" ? p[k] : p[k] * q); }
  if (out.ini) out.ini = Math.min(1, out.ini); if (out.extra) out.extra = Math.min(0.9, out.extra); if (out.counter) out.counter = Math.min(0.9, out.counter); if (out.last) out.last = Math.min(1, out.last);
  if (out.decoy) out.decoy = Math.min(0.75, out.decoy); if (out.dfb) out.dfb = Math.min(0.75, out.dfb); if (out.tac) out.tac = Math.min(0.75, out.tac); if (out.haut) out.haut = Math.min(0.75, out.haut); if (out.ko) out.ko = Math.min(0.75, out.ko);
  for (const k in out) out[k] = Math.round(out[k] * 1000) / 1000;
  return out;
}
/* Wirkung im engen Kampf (gleich starker Gegner, ausgeglichenes Profil): Siegchance ohne → mit */
let skEvenMem = { k: "" };
function skEvenOdds() {
  const sp = skParams(), k = `${ver}|${duelVer()}|${JSON.stringify(sp)}`; if (skEvenMem.k === k) return skEvenMem.v;
  let v = null;
  if (sp && typeof tourMyVec === "function") { const A = tourMyVec(); v = { p0: skRefChance(A, 0, null), p1: skRefChance(A, 0, sp) }; }   // 3.26: echte Rivalen-Profile
  skEvenMem = { k, v }; return v;
}
/* 3.25 (Pauls Wunsch): Was bringen die nächsten Ränge? Siegchance-Gewinn mit deinem Profil, volle Ladung, voller Platz,
   gegen einen gleich starken (ausgeglichenen) Gegner und gegen einen 5 Level stärkeren. Gleicher Zufall mit und ohne (fairer Vergleich). */
const SK_GAPS = [0, 5];
/* 3.26: Vergleich gegen echte Rivalen-Profile (jedes 4. aus RIVAL_PROFILE, ≈ 25) statt gegen einen künstlich ausgeglichenen Gegner –
   der hatte keine „stärkste Waffe“ und benachteiligte z. B. Analyse (Pauls Einwand). Je Profil 80 Kämpfe, gleicher Zufall mit/ohne. */
const skRefProfs = () => dlRefs().map(rvProf);   // gleiche Messlatte wie das Duelllevel
function skRefChance(A, gap, sp, K0) { const K = K0 != null ? K0 : duelF(A); const run = s => { let w = 0, n = 0; skRefProfs().forEach((pr, j) => { const B = duelFit(pr, K + gap, 200), rnd = duelRng(7919 * (j + 1) + gap); for (let k = 0; k < 80; k++) { if (duelFight(A, B, rnd, null, s)) w++; n++; } }); return w / n; };
  const p0 = run(null); return sp ? p0 + (typeof SK_W !== "undefined" ? SK_W : 1) * (run(sp) - p0) : p0; }   // 3.152: Fähigkeiten zählen zu SK_W wie im Kampf
let skGainMem = { k: "", v: {} };
/* 3.141: Was bringt der Trank der Meisterschaft? Enger Kampf mit deinem Profil: ohne Fähigkeiten · heute (Ladung) · mit Trank */
let skPotMem = { k: "", v: null };
function skPotionOdds() {
  const sp = skParams(), m = POTIONS.find(x => x.id === "meister"), k = `${ver}|${duelVer()}|${JSON.stringify(sp)}`; if (skPotMem.k === k) return skPotMem.v;
  let v = null; if (sp && typeof tourMyVec === "function") { const A = tourMyVec(); v = { p0: skRefChance(A, 0, null), p1: skRefChance(A, 0, sp), p2: skRefChance(A, 0, skParams(Date.now(), false, m)) }; }
  skPotMem = { k, v }; return v;
}
/* 3.129 (Pauls Wunsch): Prognose in drei (vier) Fällen – jetzt, ohne Ordnungs-Malus (Status mit vollem Lebensstandard und ohne Malus),
   Gesundheits-Boni voll (Fasten und Sauna/Bad auf Maximum) und beides. Die Gegner bleiben so stark wie jetzt (dein heutiger Kampfwert),
   damit man sieht, was der stärkere Status bzw. die bessere Gesundheit selbst bringt. */
const SK_SCEN = [["now", "Jetzt"], ["ord", "Ohne Ordnungs-Malus"], ["boni", "Gesundheits-Boni voll"], ["both", "Beides"]];
function skScenDL(sc) {
  const dL = {}, txt = [];
  if (sc === "ord" || sc === "both") { const l = typeof ordStatusLoss === "function" && S.ord ? ordStatusLoss().total : 0; if (l > 0.05) { dL.fdd59cf2 = l; txt.push(`Status +${fmt1(l)}`); } }
  if (sc === "boni" || sc === "both") { const B = typeof levelBoni === "function" ? levelBoni(HEALTH_ATTR) : [], d = B.reduce((a, b) => a + Math.max(0, b.max - b.v), 0); if (d > 0.05) { dL[HEALTH_ATTR] = d; txt.push(`Gesundheit +${fmt1(d)}`); } }
  return { dL, txt };
}
function skGain(sp, gap, sc = "now") {
  const A0 = typeof tourMyVec === "function" ? tourMyVec() : [50, 50, 50, 50, 50], A = sc === "now" ? A0 : tourMyVec(skScenDL(sc).dL), K0 = duelF(A0);
  const k0 = `${ver}|${duelVer()}|${A0.map(x => Math.round(x * 10)).join(",")}`;
  if (skGainMem.k !== k0) skGainMem = { k: k0, v: {} };
  const pre = sc + "|" + A.map(x => Math.round(x * 10)).join(",") + "|", key = pre + gap + "|" + JSON.stringify(sp); if (skGainMem.v[key] != null) return skGainMem.v[key];
  return (skGainMem.v[key] = skRefChance(A, gap, sp, K0) - skBase(gap, sc));
}
function skBase(gap, sc = "now") {
  const A0 = typeof tourMyVec === "function" ? tourMyVec() : [50, 50, 50, 50, 50], A = sc === "now" ? A0 : tourMyVec(skScenDL(sc).dL), K0 = duelF(A0);
  const k0 = `${ver}|${duelVer()}|${A0.map(x => Math.round(x * 10)).join(",")}`; if (skGainMem.k !== k0) skGainMem = { k: k0, v: {} };
  const bk = sc + "|" + A.map(x => Math.round(x * 10)).join(",") + "|base|" + gap; if (skGainMem.v[bk] == null) skGainMem.v[bk] = skRefChance(A, gap, null, K0);
  return skGainMem.v[bk];
}
const skPp = x => `${x >= 0 ? "+" : "−"}${fmt(Math.abs(x * 100))}`;
function openSkRanks(id) {
  const d = skDef(id); if (!d) return; const r0 = skRank(id), P = skPoints();
  const rows = []; for (let r = 1; r <= SK_MAXR; r++) { const sp = skP(d, r), g = SK_GAPS.map(gp => skGain(sp, gp)), need = SK_COST[r] - SK_COST[r0];
    rows.push(`<div class="sheetcard" style="gap:4px;padding:10px 12px${r === r0 ? ";box-shadow:inset 0 0 0 2px var(--gold);background:linear-gradient(180deg,color-mix(in srgb,var(--gold) 14%,transparent),transparent 70%)" : ""}"${r === r0 ? ' aria-current="true"' : ""}><div style="display:flex;justify-content:space-between;gap:8px"><b>Rang ${r}${r === r0 ? ` <span class="chip gold" style="margin-left:4px">jetzt</span>` : ""}</b><span class="small muted num">${SK_COST[r]} Punkte gesamt${r > r0 ? ` · noch ${fmt(Math.max(0, need - P.free[d.ab]))}` : ""}</span></div>
      <span class="small">${esc(skTxt(d, sp))}</span><span class="small num">enger Kampf <b>${skPp(g[0])}</b> · 5 Level dahinter <b>${skPp(g[1])}</b> Prozentpunkte</span></div>`); }
  openSheet(`${sheetHead("Alle Ränge", `${d.ic} ${d.name} · ${d.ab}`)}
    <div class="erk small muted" style="margin-bottom:8px">Siegchance-Gewinn mit deinem jetzigen Profil, voll geladen und auf einem 100-%-Platz, gegen echte Rivalen-Profile (25 Rivalen): gleich stark und 5 Level stärker.</div>
    <div style="display:grid;gap:8px">${rows.join("")}<button class="btn" data-act="close">Schließen</button></div>`);
}
function openSkCompare() {
  const sc = UI.skSc || "now", sd = skScenDL(sc), b0 = SK_GAPS.map(gp => skBase(gp)), bs = SK_GAPS.map(gp => skBase(gp, sc)), pc = x => `${Math.round(x * 100)} %`;
  const was = (g, d) => sc === "now" ? "" : ` <span class="muted">(jetzt ${skPp(d)})</span>`;
  const rows = SKILLS.map(d => { const g5 = SK_GAPS.map(gp => skGain(skP(d, 5), gp, sc)), g10 = SK_GAPS.map(gp => skGain(skP(d, 10), gp, sc)), n5 = sc === "now" ? g5 : SK_GAPS.map(gp => skGain(skP(d, 5), gp)), n10 = sc === "now" ? g10 : SK_GAPS.map(gp => skGain(skP(d, 10), gp));
    return `<div class="sheetcard" style="gap:4px;padding:10px 12px"><div style="display:flex;justify-content:space-between;gap:8px"><b>${d.ic} ${esc(d.name)}</b><span class="small muted">${d.ab} · Rang ${skRank(d.id)}</span></div>
      <span class="small num">Rang 5: eng <b>${skPp(g5[0])}</b>${was(g5[0], n5[0])} · dahinter <b>${skPp(g5[1])}</b>${was(g5[1], n5[1])}</span><span class="small num">Rang 10: eng <b>${skPp(g10[0])}</b>${was(g10[0], n10[0])} · dahinter <b>${skPp(g10[1])}</b>${was(g10[1], n10[1])}</span>
      <button class="link small" style="text-align:left" data-act="skranks" data-id="${d.id}">alle Ränge</button></div>`; }).join("");
  const chips = `<div class="chiprow" role="group" aria-label="Fall" style="margin-bottom:8px">${SK_SCEN.map(([v, l]) => `<button type="button" data-act="skscen" data-id="${v}" aria-pressed="${v === sc}">${l}</button>`).join("")}</div>`;
  const head = `<div class="sheetcard" style="gap:4px;padding:10px 12px;margin-bottom:8px"><span class="small">${sc === "now" ? "Dein Profil wie jetzt." : sd.txt.length ? `Dein Profil mit <b>${sd.txt.join(" · ")}</b> Level, Gegner so stark wie jetzt.` : "Hier fehlt nichts – dieser Fall entspricht deinem jetzigen Stand."}</span>
    <span class="small num">Siegchance ohne Fähigkeit: eng <b>${pc(bs[0])}</b>${sc === "now" ? "" : ` <span class="muted">(jetzt ${pc(b0[0])})</span>`} · dahinter <b>${pc(bs[1])}</b>${sc === "now" ? "" : ` <span class="muted">(jetzt ${pc(b0[1])})</span>`}</span></div>`;
  openSheet(`${sheetHead("Fähigkeiten vergleichen", "Rang 5 und Rang 10")}
    <div class="erk small muted" style="margin-bottom:8px">Prozentpunkte Siegchance, voll geladen, voller Platz. Gerechnet gegen 25 echte Rivalen-Profile: „eng“ = so stark wie du jetzt, „dahinter“ = 5 Level stärker. Wie viel du davon erreichst, hängt an deinen Etappen; die Werte ändern sich mit deinem Profil.</div>
    ${chips}${head}
    <div style="display:grid;gap:8px">${rows}<button class="btn" data-act="close">Schließen</button></div>`, { key: "skcmp", re: openSkCompare });
}
/* ---------- Punkte verteilen (3.33) ---------- */
function skFlexGive(ab, n) { const P = skPoints(), sk = skState(); n = Math.min(Math.floor(n), P.poolFree); if (!(n > 0)) return "Keine freien Punkte im Topf.";
  (sk.fx = sk.fx || []).push({ ab, n, t: Date.now() }); touch(); saveState(); return null; }
function skConvert(from, to, n) { const P = skPoints(), sk = skState(); n = Math.floor(n / SK_CONV) * SK_CONV; if (from === to) return "Bitte zwei verschiedene Attribute wählen.";
  if (!(n >= SK_CONV)) return `Mindestens ${SK_CONV} Punkte.`; if (P.free[from] < n) return `${from} hat nur ${fmt(Math.max(0, P.free[from]))} freie Punkte.`;
  (sk.cv = sk.cv || []).push({ from, to, n, t: Date.now() }); touch(); saveState(); return null; }
/* Rückgängig innerhalb von 24 h, solange die Punkte im Ziel noch frei sind */
function skMoveUndo(kind, i) { const sk = skState(), L = kind === "fx" ? sk.fx : sk.cv, x = L && L[i]; if (!x || Date.now() - x.t > DAY) return "Nur bis 24 h danach.";
  if (kind === "fx" && x.n < 0 && skPoints().poolFree < -x.n) return "Die Topf-Punkte sind schon wieder verteilt.";
  const P = skPoints(), tgt = kind === "fx" ? x.ab : x.to, back = kind === "fx" ? x.n : x.n / SK_CONV; if (P.free[tgt] < back) return "Die Punkte sind schon ausgegeben.";
  L.splice(i, 1); touch(); saveState(); return null; }
function openSkFlex() {
  const P = skPoints(), sk = skState(), now = Date.now(), opt = sel => SK_AB.map(ab => `<option value="${ab}"${ab === sel ? " selected" : ""}>${ab} (${fmt(Math.max(0, P.free[ab]))})</option>`).join("");
  const rows = SK_AB.map(ab => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span><b>${ab}</b> <span class="small muted">${fmt(P.free[ab])} frei</span></span><span style="display:flex;gap:6px">${[1, 5, 10].map(k => `<button class="btn" style="width:auto;padding:6px 10px;font-size:14px" data-act="skflex" data-id="${ab}:${k}" ${P.poolFree >= k ? "" : "disabled"}>+${k}</button>`).join("")}<button class="btn" style="width:auto;padding:6px 10px;font-size:14px" data-act="skflex" data-id="${ab}:${P.poolFree}" ${P.poolFree > 0 ? "" : "disabled"}>alle</button></span></div>`).join("");
  const recent = [...(sk.fx || []).map((x, i) => ["fx", i, x, x.n < 0 ? `${x.ab} → Topf: ${-x.n}` : `Topf → ${x.ab}: ${x.n}`]), ...(sk.cv || []).map((x, i) => ["cv", i, x, `${x.from} → ${x.to}: ${x.n} → ${x.n / SK_CONV}`])].filter(r => now - r[2].t < DAY).sort((a, b) => b[2].t - a[2].t)
    .map(([k, i, x, t]) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="small">${esc(t)} <span class="muted">· ${fmtClock(hourOf(x.t))} Uhr</span></span><button class="link small" data-act="skmoveundo" data-id="${k}:${i}">↶ zurück</button></div>`).join("");
  openSheet(`${sheetHead("Punkte verteilen", `${fmt(P.poolFree)} im freien Topf`)}
    <div style="display:grid;gap:12px">
      <div class="sheetcard" style="gap:8px"><b class="small">Freier Topf</b><span class="erk small muted">10 % der verdienten Punkte plus der Rundungsrest (insgesamt ${fmt(P.pool)}) – ohne Verlust auf jedes Attribut verteilbar.</span>${rows}</div>
      ${(() => { const has = SK_AB.map(ab => [ab, Math.min((sk.fx || []).filter(x => x.ab === ab).reduce((a, x) => a + x.n, 0), Math.max(0, P.free[ab]))]).filter(x => x[1] > 0);
        return has.length ? `<div class="sheetcard" style="gap:8px"><b class="small">Zurück in den Topf</b><span class="erk small muted">Freie Punkte, die aus dem Topf kamen, kannst du jederzeit zurückholen und anders verteilen (3.162).</span>${has.map(([ab, m]) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span><b>${ab}</b> <span class="small muted">${fmt(m)} zurückholbar</span></span><span style="display:flex;gap:6px">${[1, 5, 10].filter(k => k <= m).concat(m > 10 ? [m] : []).map(k => `<button class="btn" style="width:auto;padding:6px 10px;font-size:14px" data-act="sktake" data-id="${ab}:${k}">${k === m && m > 10 ? "alle" : "−" + k}</button>`).join("")}</span></div>`).join("")}</div>` : ""; })()}
      <div class="sheetcard" style="gap:8px"><b class="small">Umtausch 2 : 1</b><span class="erk small muted">Freie Punkte eines Attributs umwandeln: 2 Punkte werden zu 1 Punkt im anderen.</span>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="small">von<select class="input" id="sk-from">${opt("STR")}</select></label><label class="small">nach<select class="input" id="sk-to">${opt("INT")}</select></label></div>
        <div style="display:flex;gap:8px;align-items:center"><input class="input num" id="sk-n" inputmode="numeric" value="10" style="flex:1" aria-label="Punkte abgeben"><button class="btn primary" style="width:auto" data-act="skconv">Umtauschen</button></div>
        <span class="small muted" id="sk-conv-prev">10 Punkte → 5 Punkte</span></div>
      ${recent ? `<div class="sheetcard" style="gap:6px"><b class="small">Letzte 24 h</b>${recent}</div>` : ""}
      <button class="btn" data-act="close">Schließen</button></div>`);
  const upd = () => { const n = Math.floor((+$("#sk-n")?.value || 0) / SK_CONV) * SK_CONV, el = $("#sk-conv-prev"); if (el) el.textContent = `${fmt(n)} Punkte → ${fmt(n / SK_CONV)} Punkte`; };
  $("#sk-n")?.addEventListener("input", upd);
}
/* ---------- 3.162 Neuverteilung (Pauls Wunsch): Turnier-Erfolge erlauben, gelernte Ränge zurückzugeben – so lassen sich Fehl-Builds
   korrigieren. Die meisten Ereignisse zählen einmal, jeder weitere Turniersieg bringt erneut Punkte. Ein Rang zurück kostet so viele
   Neuverteilungs-Punkte, wie er gekostet hat; die Fähigkeitspunkte sind danach im Attribut wieder frei. Freie Topf-Punkte lassen sich
   außerdem jederzeit aus einem Attribut zurück in den Topf holen (solange sie dort nicht ausgegeben sind). ---------- */
const SK_RE_EV = [
  ["s64", "erstes K.-o.", p => p <= 64, 5], ["s40", "Silber-Viertelfinale", p => p >= 33 && p <= 40, 5], ["s36", "Silber-Halbfinale", p => p >= 33 && p <= 36, 5],
  ["s33", "Silber-Sieg", p => p === 33, 10], ["g32", "Gold-K.-o.", p => p <= 32, 10], ["g16", "Achtelfinale", p => p <= 16, 10], ["g8", "Viertelfinale", p => p <= 8, 10],
  ["g4", "Halbfinale", p => p <= 4, 15], ["g2", "Finale", p => p <= 2, 15], ["g1", "erster Turniersieg", p => p === 1, 20]];
const SK_RE_WIN = 10;
function skReAward(p, quiet) {
  const sk = skState(); sk.reEv = sk.reEv || {}; const first = !sk.reEv.g1, out = [];
  for (const [k, nm, f, n] of SK_RE_EV) if (!sk.reEv[k] && f(p)) { sk.reEv[k] = Date.now(); out.push([nm, n]); }
  if (p === 1 && !first) out.push(["weiterer Turniersieg", SK_RE_WIN]);
  const add = out.reduce((a, x) => a + x[1], 0); if (add) { sk.re = (sk.re || 0) + add; sk.reGot = (sk.reGot || 0) + add; touch(); if (!quiet) saveState(); }
  return { add, out };
}
/* 3.165 (Pauls Wunsch): Zurückgeben geht auch gegen viel Gold – 300 Gold je fehlendem Neuverteilungs-Punkt, jede weitere Nutzung mit Gold
   innerhalb eines Jahres +50 %. Vorhandene Neuverteilungs-Punkte werden zuerst verbraucht. */
const SK_RE_GOLD = 300, SK_RE_STEP = 1.5;
function skRetPrice(id) { const sk = skState(), r = skRank(id); if (!r) return null; const c = SK_COST[r] - SK_COST[r - 1], re = Math.min(sk.re || 0, c), need = c - re;
  const uses = (sk.reG || []).filter(t => Date.now() - t < 365 * DAY).length; return { c, re, gold: need ? Math.round(SK_RE_GOLD * need * Math.pow(SK_RE_STEP, uses) / 100) * 100 : 0, uses }; }
function skReturnRank(id) {
  const sk = skState(), d = skDef(id), r = skRank(id); if (!d || !r) return "Kein Rang zum Zurückgeben.";
  const q = skRetPrice(id); if (q.gold && goldBalance() < q.gold) return `Dafür fehlen ${fmt(q.gold - goldBalance())} Gold.`;
  sk.rk[id] = r - 1; sk.re = (sk.re || 0) - q.re; if (!sk.rk[id]) sk.act = sk.act.map(a => a === id ? null : a);
  if (q.gold) { const now = Date.now(), mk = monthKey(now); (sk.reG = sk.reG || []).push(now); (LOGS[mk] = LOGS[mk] || []).push({ id: uid(), t: now, k: "skreset", name: `Fähigkeit zurückgesetzt: ${d.name} Rang ${r}`, g: -q.gold, his: true }); saveLog(mk); }
  sk.rkLog = (sk.rkLog || []).filter(y => !(y.id === id && y.r === r)); touch(); saveState(); return null;
}
function skFlexTake(ab, n) { const P = skPoints(), sk = skState(), had = (sk.fx || []).filter(x => x.ab === ab).reduce((a, x) => a + x.n, 0); n = Math.min(Math.floor(n), had, Math.max(0, P.free[ab]));
  if (!(n > 0)) return had > 0 ? `${ab} hat keine freien Topf-Punkte (schon ausgegeben).` : `${ab} hat keine Punkte aus dem Topf.`;
  (sk.fx = sk.fx || []).push({ ab, n: -n, t: Date.now() }); touch(); saveState(); return null; }
function skReHtml() {
  const sk = skState(), got = sk.reEv || {}, nx = SK_RE_EV.filter(x => !got[x[0]]);
  const list = SK_RE_EV.map(([k, nm, , n]) => `<span class="small${got[k] ? "" : " muted"}">${got[k] ? "✓" : "○"} ${esc(nm)} <span class="num">+${n}</span></span>`).join("<br>");
  return `<div class="sheetcard" style="gap:6px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>♻ Neu verteilen</b><span class="num"><b>${fmt(sk.re || 0)}</b> <span class="small muted">Punkte</span></span></div>
    <span class="erk small muted">Für Turnier-Erfolge darfst du gelernte Ränge zurückgeben und die Punkte neu einsetzen – so lässt sich ein Fehl-Build korrigieren. Ein Rang kostet so viele Neuverteilungs-Punkte, wie er gekostet hat. Die Ereignisse zählen je einmal, jeder weitere Turniersieg bringt +${SK_RE_WIN}. Fehlen Punkte, geht es auch gegen Gold: ${SK_RE_GOLD} je Punkt, jede weitere Nutzung im selben Jahr +50 %.${nx.length ? ` Nächstes: ${esc(nx[0][1])} (+${nx[0][3]}).` : ""}</span>
    <details class="duelhow"><summary class="small muted">Ereignisse</summary><div style="margin-top:6px">${list}<br><span class="small muted">○ jeder weitere Turniersieg +${SK_RE_WIN}</span></div></details></div>`;
}
/* ---------- Aktionen ---------- */
function skBuyRank(id) {
  const d = skDef(id), sk = skState(), r = skRank(id); if (!d || r >= SK_MAXR) return "Höchster Rang erreicht.";
  const P = skPoints(), c = SK_COST[r + 1] - SK_COST[r]; if (P.free[d.ab] < c) return `Dafür fehlen ${fmt(c - P.free[d.ab])} ${d.ab}-Punkte.`;
  sk.rk[id] = r + 1; (sk.rkLog = sk.rkLog || []).push({ id, r: r + 1, t: Date.now() }); sk.rkLog = sk.rkLog.slice(-40); touch(); saveState(); return null;
}
const skUndoRankOk = id => { const L = (S.sk && S.sk.rkLog) || [], x = L.filter(y => y.id === id).pop(); return x && x.r === skRank(id) && Date.now() - x.t < DAY ? x : null; };
function skUndoRank(id) { const x = skUndoRankOk(id); if (!x) return false; S.sk.rk[id] = x.r - 1; S.sk.rkLog = S.sk.rkLog.filter(y => y !== x); if (!S.sk.rk[id]) S.sk.act = S.sk.act.map(a => a === id ? null : a); touch(); saveState(); return true; }
function skSlotNext(i) { const st = skState().slot[i] || 0; return st < SK_SLOTS[i].length ? SK_SLOTS[i][st] : null; }
function skBuySlot(i) {
  const sk = skState(), nx = skSlotNext(i); if (!nx || i === 0) return "Schon voll ausgebaut.";
  if (i > 1 && !sk.slot[i - 1]) return `Erst Platz ${i} öffnen.`;
  const P = skPoints(); if (P.total < nx[2]) return `Dafür fehlen ${fmt(nx[2] - P.total)} Fähigkeitspunkte.`;
  if (goldBalance() < nx[1]) return "Nicht genug Gold.";
  const now = Date.now(), mk = monthKey(now), st = (sk.slot[i] || 0) + 1, e = { id: uid(), t: now, k: "skslot", slot: i, st, name: `Fähigkeits-Platz ${i + 1}: ${nx[0]} %`, g: -nx[1], his: true };
  sk.slot[i] = st; (LOGS[mk] = LOGS[mk] || []).push(e); touch(); saveState(); saveLog(mk); return e;
}
function undoSkSlot(e) { if (e.k !== "skslot" || !S.sk) return; if ((S.sk.slot[e.slot] || 0) === e.st) { S.sk.slot[e.slot] = e.st - 1; if (!S.sk.slot[e.slot]) S.sk.act[e.slot] = null; } }
const skSwitchLeft = () => { const w = ((S.sk && S.sk.sw) || 0) + DAY - Date.now(); return w > 0 ? w : 0; };
function skAssign(i, id) {
  const sk = skState(); if (!sk.slot[i]) return "Platz noch geschlossen.";
  if (id && !skRank(id)) return "Erst Rang 1 lernen.";
  const swap = !!sk.act[i] || (id && sk.act.includes(id));   // nur Tauschen/Leeren zählt als Wechsel; ein leerer Platz lässt sich jederzeit füllen
  if (swap && skSwitchLeft()) return `Nächster Wechsel ab ${fmtClock(hourOf(Date.now() + skSwitchLeft()))} Uhr (einmal am Tag).`;
  sk.act = sk.act.map(a => a === id ? null : a); sk.act[i] = id || null; if (swap) sk.sw = Date.now(); touch(); saveState(); return null;
}
/* ---------- Anzeige ---------- */
function skValTxt(n, L) {
  /* 3.81: Gesundheits-Werte haben eine eigene Level-Formel (healthForm: Level = 100 × Anteil zwischen ref und goal, ggf. konkav) –
     Ziele daraus zurückrechnen statt mit der Messwert-Skala (Lymphe Level 50 = 50 % Tagesnutzen, nicht 28,6 %). */
  const it = typeof healthItem === "function" ? healthItem(n.id) : null;
  if (it && it.curve !== "sleep" && it.ref != null && it.goal != null) {
    const q = clamp(L / 100, 0, 1), xq = it.curve === "concave" ? 1 - Math.sqrt(1 - q) : q, v = it.curve === "pkg" ? protGkg(q * 100) * bodyW() : it.ref + xq * (it.goal - it.ref), u = it.unit || n.unit || "";
    return `${fmtAmt(Math.round(v * 10) / 10)}${u ? " " + u : ""}`;
  }
  const ref = refOf(n), goal = goalOf(n); if (ref == null || goal == null) return `Level ${fmt(L)}`;
  const v = n.scale === "log" ? ref * Math.exp((L - 30) / 70 * Math.log(goal / ref)) : ref + (L - 30) / 70 * (goal - ref), u = n.unit || "";
  if (u === "s") { const s = Math.round(v / 5) * 5; return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; }
  if (/€/.test(u) || Math.abs(v) >= 10000) return `${fmt(Math.round(v / 100) * 100)}${u && !/€/.test(u) ? " " + u : " €"}`;
  return `${fmtAmt(u === "kg" ? Math.ceil(v / 2.5 - 1e-6) * 2.5 : Math.round(v * 10) / 10)}${u ? " " + u : ""}`;   // 3.124: kg aufrunden – das angezeigte Gewicht reicht dann sicher für die Etappe
}
/* 3.76 (Pauls Wunsch): Etappen eines Messwerts antippen → alle Teilziele mit Stand (z. B. Dips 100 kg, 105 kg …) */
function skEtapTxt(x, ab, i) { return x.id !== "stLebSum" && (x.n.kind === "wert" || refOf(x.n) != null) ? skValTxt(x.n, skLvOf(i, x.id)) : `Level ${fmt1(skLvOf(i, x.id))}`; }
/* 3.81 (Pauls Wunsch): aktueller Stand in derselben Einheit wie die Ziele (Euro, kg, % …), sonst Level */
function skNowTxt(x, ab) { if (ab) x.ab = ab;
  const isVal = x.id !== "stLebSum" && (x.n.kind === "wert" || refOf(x.n) != null);
  if (!isVal) return `Level ${fmt1(x.L)}`;
  const it = typeof healthItem === "function" ? healthItem(x.id) : null;
  if (it && it.curve !== "sleep" && it.ref != null) return skValTxt(x.n, x.L);   // Gesundheit: Wert aus dem Level (Fenster wie die Wertung)
  const c = +x.n.cur, u = x.n.unit || "";
  if (x.n.kind === "wert" && isFinite(c) && /€/.test(u)) return `${fmt(Math.round(c))} €`;
  if (x.n.kind === "wert" && isFinite(c) && u !== "s" && (x.ab === "STR" || x.ab === "AGI")) return `${fmtAmt(Math.round(c * 10) / 10)}${u ? " " + u : ""}`;
  return skValTxt(x.n, x.L);
}
/* 3.179: Wo das Attribut auf der Kurve steht */
const skCurveTxt = (ab, raw) => raw < SK_CRV.easy - 0.05 ? `${ab} hat ${fmt(Math.floor(raw + 1e-6))} von 220 Punkten verdient. Bis ${SK_CRV.easy} sind sie leichter zu bekommen, danach bringt jede Etappe knapp halb so viel.` : raw < SK_CRV.full - 0.05 ? `${ab} hat ${fmt(Math.floor(raw + 1e-6))} von 220 Punkten verdient. Die leichten ${SK_CRV.easy} sind geschafft, jetzt bringt jede Etappe knapp halb so viel wie davor.` : `${ab} hat alle 220 Punkte verdient.`;
function openSkEtap(key) {
  const [ab, id] = String(key).split(":"), P = skPoints(), ev = P.ev[ab] || [], x = ev.find(y => y.id === id); if (!x) return;
  const now = Math.max(x.reached, x.base), wert = x.n.kind === "wert" && (ab === "STR" || ab === "AGI"); x.ab = ab;
  const rows = []; if (x.base) rows.push(`<div class="erk small muted" style="padding:4px 0">${x.base} Etappe${x.base === 1 ? "" : "n"} vor dem Start erreicht – ausgeblendet.</div>`);
  for (let i = x.base + 1; i <= x.N; i++) {
    const pre = false, ok = i <= x.reached, nxt = i === now + 1;
    rows.push(`<div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;padding:6px 0;border-bottom:1px solid var(--line)${nxt ? ";color:var(--accent)" : ""}">
      <span><span aria-hidden="true">${ok ? "✅" : pre ? "▫️" : nxt ? "▶️" : "⬜"}</span> <b class="num">${esc(skEtapTxt(x, ab, i))}</b> <span class="small muted">Level ${fmt1(skLvOf(i, x.id))}</span></span>
      <span class="small num ${ok ? "" : "muted"}" style="white-space:nowrap">${pre ? "vor dem Start" : `${ok ? "+" : ""}${fmt2(ok ? x.wsf[i - 1] * ev.k : skCurve(ev.lin + skAdd(x, i)) - skCurve(ev.lin + (i - 1 > now ? skAdd(x, i - 1) : 0)))} P`}</span></div>`);
  }
  const earned = x.pts, open = now < x.N ? skCurve(ev.lin + skAdd(x, x.N)) - skCurve(ev.lin) : 0, raw = P.raw[ab];
  openSheet(`${sheetHead(x.n.name, `${ab} · Etappen`)}
    <div class="sheetcard" style="gap:6px"><div class="small">${x.got} von ${x.N - x.base} Etappen · <b class="num">${fmt1(earned)} P</b> verdient${open > 0 ? ` · noch ${fmt1(open)} P offen` : ""}</div>${x.floor ? `<div class="erk small muted">Stand der früheren 5-Level-Etappen bleibt dir: ${fmt1(x.floor * ev.k)} P. Neue Punkte kommen, sobald die Gewichtsschritte darüber liegen.</div>` : ""}
      <div class="small muted">${wert ? `Zuletzt gemessen <b>${esc(skNowTxt(x))}</b>. Zählt der beste Messwert seit dem Start der Fähigkeiten.` : `Jetzt <b>${esc(skNowTxt(x))}</b>${/^Level/.test(skNowTxt(x)) ? "" : ` (Level ${fmt1(x.L)})`}. Zählt der höchste erreichte Stand${x.base ? "; Etappen, die beim Start schon erreicht waren, zählen nicht" : ""}.`} ${SK_VSTEP[x.id] ? `Teilstücke alle ${fmt(SK_VSTEP[x.id])} €, Punkte nach Level-Abstand. ` : ""}Anteil am Attribut ${fmt(x.sh * 100)} % = <b>${fmt1(x.tot)} von 220 Punkten</b>, wenn alles erreicht ist, verteilt ab ${x.base ? "deinem Startstand" : `Level ${fmt1(skFrom(x.id))}`} bis Level 100.</div>
      <div class="small muted">${esc(skCurveTxt(ab, raw))}${open > 0 ? " Die offenen Etappen unten sind so gerechnet, als kämen sie als Nächstes." : ""}</div></div>
    <div style="margin-top:8px">${rows.join("")}</div>
    <div class="btnrow" style="margin-top:12px"><button class="btn" data-act="close">Schließen</button></div>`);
}
/* Balken 0–220 mit Marke bei 150 */
const skCurveBar = raw => `<div style="position:relative">${bar(clamp(raw / SK_CRV.full, 0, 1), "thin")}<span aria-hidden="true" style="position:absolute;top:-2px;bottom:-2px;left:${(SK_CRV.easy / SK_CRV.full * 100).toFixed(1)}%;width:2px;background:var(--ink);opacity:.55"></span></div>`;
function skAbCard(ab, P) {
  const st = sysStats().find(s => s.ab === ab), ev = P.ev[ab] || [], ch = skCharge(ab);
  const rows = ev.slice().sort((a, b) => b.sh - a.sh).map(x => { const nx = Math.max(x.reached, x.base) + 1, done = nx > x.N;
    const nextTxt = done ? (x.full ? `schon beim Start ganz oben · ${fmt1(x.pts)} P gutgeschrieben` : "alle Etappen erreicht") : `nächste Etappe: <b>${esc(x.id !== "stLebSum" && (x.n.kind === "wert" || refOf(x.n) != null) ? skValTxt(x.n, skLvOf(nx, x.id)) : `Level ${skLvOf(nx, x.id)}`)}</b>${x.n.kind === "wert" && (ab === "STR" || ab === "AGI") ? "" : ` (jetzt ${esc(skNowTxt(x, ab))})`}`;
    return `<button type="button" class="small" data-act="sketap" data-id="${esc(ab + ":" + x.id)}" style="display:flex;justify-content:space-between;gap:8px;width:100%;text-align:left;background:none;border:0;padding:2px 0;color:inherit;font:inherit;cursor:pointer" aria-label="${esc(x.n.name)}: alle Etappen ansehen"><span>${esc(x.n.name)} <span class="muted">· ${nextTxt}</span></span><span class="num muted" style="white-space:nowrap">${x.got}/${x.N - x.base}${done ? ` · ${fmt1(x.pts)} P` : ` · +${fmt1(x.nx)} P`} ›</span></button>`; }).join("");
  const sk = skState(); const cards = SKILLS.filter(s => s.ab === ab).map(d => { const r = skRank(d.id), c = r < SK_MAXR ? SK_COST[r + 1] - SK_COST[r] : null, can = c != null && P.free[ab] >= c, und = skUndoRankOk(d.id), slot = (S.sk.act || []).indexOf(d.id);
    return `<div class="perk${r ? " on" : ""}"><div class="perk-main"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${d.ic} ${esc(d.name)}</b><span class="small muted num">Rang ${r} / ${SK_MAXR}</span></div>
      <span class="small muted">${esc(d.sub)}${slot >= 0 ? ` · aktiv auf Platz ${slot + 1}` : ""}</span>
      ${duelVer() === 2 ? `<span class="small muted">${SK2[d.id].all ? "Allrounder – für jeden Build" : d.id === "ana" ? `Feste Werte für jeden Build · gleicht schwache Abwehr aus, um höchstens ${DUEL2_P.ana} Level` : `Spezialist – ${d.ab}-Builds`}${SK2[d.id].k ? ` · bei dir <b class="num" style="color:var(--ink)">×${fmt2(skBuildQ(d))}</b>` : ""}</span>` : ""}
      <span class="small">${r ? `Jetzt: <b>${esc(skTxt(d, skP(d, r)))}</b>` : `<span class="muted">noch nicht gelernt</span>`}</span>
      ${c != null ? `<div class="perk-next"><span class="small">Rang ${r + 1}: <b>${esc(skTxt(d, skP(d, r + 1)))}</b><br><span class="muted">${can ? "jetzt möglich" : `noch ${fmt(c - P.free[ab])} Punkte`}</span></span>
        <button class="btn${can ? " gold" : ""}" data-act="skrank" data-id="${d.id}" ${can ? "" : "disabled"} aria-label="${esc(d.name)} Rang ${r + 1} für ${c} Punkte">${c} P</button></div>` : `<span class="small" style="color:var(--gold);font-weight:700">Höchster Rang erreicht</span>`}
      ${und ? `<button class="link small" style="text-align:left" data-act="skundo" data-id="${d.id}">↶ Rang ${r} zurückgeben (bis 24 h nach dem Lernen)</button>` : r ? (q => `<button class="link small" style="text-align:left" data-act="skreturn" data-id="${d.id}"${q.gold > goldBalance() ? " disabled" : ""}>♻ Rang ${r} zurückgeben – ${[q.re ? `${q.re} Neuverteilungs-Punkte` : "", q.gold ? `${fmt(q.gold)} Gold${q.gold > goldBalance() ? " (zu wenig)" : ""}` : ""].filter(Boolean).join(" + ")}, ${q.c} ${ab}-Punkte wieder frei</button>`)(skRetPrice(d.id)) : ""}</div></div>`; }).join("");   // 3.162
  return `<section><div class="sechead"><h3>${esc(ab)} <span class="small muted">${esc(typeof duelRole === "function" ? duelRole(ab) : "")}</span></h3><span class="small muted num">${fmt(P.free[ab])} von ${fmt(P.earn[ab])} Punkten frei</span></div>
    <div class="sheetcard" style="gap:6px;margin-bottom:10px"><div class="small" style="display:flex;justify-content:space-between;gap:8px"><b>Ladung ${fmt(ch * 100)}\u00a0%</b><span class="muted">${esc(SK_CHARGE_TXT[ab])}</span></div>${bar(ch, "thin")}
      <div class="small" style="display:flex;justify-content:space-between;gap:8px;margin-top:4px"><b>Verdient ${fmt(Math.floor(P.raw[ab] + 1e-6))} von 220</b><span class="muted">${P.raw[ab] < SK_CRV.easy - 0.05 ? `noch ${fmt(Math.ceil(SK_CRV.easy - P.raw[ab] - 1e-6))} leichte Punkte` : P.raw[ab] < SK_CRV.full - 0.05 ? "leichter Teil geschafft" : "alles erreicht"}</span></div>${skCurveBar(P.raw[ab])}
      <details class="duelhow"><summary class="small muted">Etappen · ${ev.reduce((s, x) => s + x.got, 0)} erreicht</summary><div style="display:grid;gap:6px;margin-top:6px">${rows || `<span class="small muted">Keine Messwerte.</span>`}</div></details></div>
    <div class="perktree free">${cards}</div></section>`;
}
function viewSkills() {
  const sk = skState(), P = skPoints(), bal = goldBalance(), eo = skEvenOdds();
  let h = `<div class="erk small muted" style="margin-bottom:12px">Fähigkeiten verdienst du dir mit echten Messungen: Jeder Messwert hat Etappen ab Level 50 in 5er-Schritten bis 100 (Kraft in Gewichtsschritten von 2,5 bzw. 5 kg, Einkommen und Vermögen in 500- bzw. 5000-€-Schritten). Jede erreichte Etappe bringt Punkte für das Attribut, nach dem Anteil des Messwerts. Jedes Attribut ist von deinem Startstand bis Level 100 insgesamt 220 Punkte wert: Wer hoch startet, bekommt für die wenigen restlichen Etappen mehr. Die ersten 150 Punkte hast du schon nach der Hälfte dieses Wegs, die letzten 70 brauchen die zweite Hälfte. Gezählt wird nur, was du ab dem Start erreichst: bei Kraft und Ausdauer jeder neue Test, bei Status, Freiheit und Gesundheit nur Etappen über deinem Stand beim Start. Mit den Punkten lernst du Ränge (Rang 5 = 70, Rang 10 = 220 Punkte). 10 % aller Punkte kommen in einen freien Topf, den du beliebig verteilst; dazu kannst du Punkte 2 : 1 umtauschen. Aktiv wirkt eine Fähigkeit nur auf einem Platz, und voll nur mit laufendem Grind (Ladung).${duelVer() === 2 ? " Je Attribut gibt es einen Spezialisten (stark im passenden Build, wächst mit dem Attribut) und einen Allrounder (für jeden Build). Der Faktor „bei dir ×…“ zeigt, wie gut eine Fähigkeit zu deinem Build passt. Analyse hat keinen solchen Faktor, ihre Prozente gelten für jeden Build." : ""}</div>`;
  h += `<section><div class="sechead"><h3>Plätze</h3><span class="small muted num">${fmt(P.total)} Punkte verdient</span></div><div class="sheetcard" style="gap:10px">`;
  for (let i = 0; i < 5; i++) {
    const st = sk.slot[i] || 0, pc = skSlotPct(i), id = sk.act[i], d = id && skDef(id), nx = skSlotNext(i), prevOpen = i < 2 || sk.slot[i - 1];
    const can = nx && i > 0 && prevOpen && P.total >= nx[2] && bal >= nx[1];
    h += `<div style="display:grid;gap:4px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span><b>Platz ${i + 1}</b> <span class="small muted">${st ? `Wirkung ${fmt(pc * 100)}\u00a0%` : "geschlossen"}</span></span>
      ${st ? `<button class="btn" style="width:auto;padding:6px 10px;font-size:14px" data-act="skslotpick" data-id="${i}">${d ? `${d.ic} ${esc(d.name)}` : "Fähigkeit wählen"}</button>` : ""}</div>
      ${nx && i > 0 ? `<div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="small muted">${st ? `Ausbau auf ${nx[0]}\u00a0%` : `Öffnen mit ${nx[0]}\u00a0%`}: ${fmt(nx[2])} Fähigkeitspunkte${P.total >= nx[2] ? " ✓" : ` (noch ${fmt(nx[2] - P.total)})`} + Gold${!prevOpen ? ` · erst Platz ${i} öffnen` : ""}</span>
        <button class="btn${can ? " gold" : ""}" style="width:auto;padding:6px 10px;font-size:14px;flex:none" data-act="skslot" data-id="${i}" ${can ? "" : "disabled"} aria-label="Platz ${i + 1} ${st ? "ausbauen" : "öffnen"} für ${fmt(nx[1])} Gold">${coin}${fmt(nx[1])}</button></div>` : i > 0 ? `<span class="small" style="color:var(--gold)">voll ausgebaut</span>` : ""}</div>`;
  }
  h += `${eo ? `<div class="small">Deine aktiven Fähigkeiten im engen Kampf (gleich starke Rivalen, jetzige Ladung): <b class="num">${fmt(eo.p0 * 100)} % → ${fmt(eo.p1 * 100)} %</b></div>` : ""}
    <button class="btn" data-act="skcompare">Alle Fähigkeiten vergleichen</button>
    <button class="btn${P.poolFree > 0 ? " gold" : ""}" data-act="skflexopen">Punkte verteilen${P.poolFree > 0 ? ` · ${fmt(P.poolFree)} im freien Topf` : ""}</button>
    ${skReHtml()}
    ${S.ba && S.ba.on ? `<div class="small muted">★ ${esc(S.ba.name)}: ${fmt(P.ba)} Punkte im freien Topf (je Level ≈ 2, bis 220).</div>` : `<div class="erk small muted">★ Bonus-Attribut (Schatz → Bonus): bringt später bis 220 Punkte in den freien Topf (je Level ≈ 2).</div>`}
    <div class="erk small muted">Wechseln einmal am Tag. Wirkung im Rundenkampf: in Rivalen-Duellen und im Turnier, dort voll auf die Siegchance.</div></div></section>`;
  for (const ab of SK_AB) h += skAbCard(ab, P);
  return h;
}
function openSkSlot(i) {
  const sk = skState(), own = SKILLS.filter(d => skRank(d.id)), cur = sk.act[i], left = !!skSwitchLeft() && !!cur;
  openSheet(`${sheetHead(`Platz ${i + 1}`, `Wirkung ${fmt(skSlotPct(i) * 100)} %`)}
    <div style="display:grid;gap:8px">${own.length ? own.map(d => `<button class="btn${d.id === cur ? " primary" : ""}" data-act="skassign" data-id="${i}:${d.id}" ${left ? "disabled" : ""}>${d.ic} ${esc(d.name)} · Rang ${skRank(d.id)}${(sk.act.indexOf(d.id) >= 0 && sk.act.indexOf(d.id) !== i) ? ` (jetzt Platz ${sk.act.indexOf(d.id) + 1})` : ""}</button>`).join("") : `<div class="small muted">Noch keine Fähigkeit gelernt.</div>`}
      ${cur ? `<button class="btn" data-act="skassign" data-id="${i}:" ${left ? "disabled" : ""}>Platz leeren</button>` : ""}
      ${left ? `<div class="small muted">Nächster Wechsel ab ${fmtClock(hourOf(Date.now() + skSwitchLeft()))} Uhr (einmal am Tag).</div>` : ""}
      <button class="btn" data-act="close">Schließen</button></div>`);
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "skrank") { const d = skDef(id); if (!d) return; const r = skRank(id), c = SK_COST[r + 1] - SK_COST[r]; if (!armed(b, `Rang ${r + 1} für ${c} Punkte?`)) return; const err = skBuyRank(id); if (err) { toast(esc(err)); return; } render(); toast(`${d.ic} ${esc(d.name)} Rang ${r + 1} gelernt`); }
  else if (a === "skreturn") { const d = skDef(id); if (!d) return; const r = skRank(id), c = SK_COST[r] - SK_COST[r - 1]; const q = skRetPrice(id); if (!armed(b, `Rang ${r} zurückgeben für ${[q.re ? `${q.re} Neuverteilungs-Punkte` : "", q.gold ? `${fmt(q.gold)} Gold` : ""].filter(Boolean).join(" + ")}?`)) return; const err = skReturnRank(id); if (err) { toast(esc(err)); return; } render(); toast(`♻ ${d.ic} ${esc(d.name)} jetzt Rang ${r - 1} – ${c} ${d.ab}-Punkte wieder frei`); }   // 3.162
  else if (a === "sktake") { const [ab, n] = id.split(":"); const err = skFlexTake(ab, +n); if (err) { toast(esc(err)); return; } render(); openSkFlex(); toast(`${ab} → Topf`); }
  else if (a === "skundo") { if (skUndoRank(id)) { render(); toast("Rang zurückgegeben"); } }
  else if (a === "skslot") { const i = +id, nx = skSlotNext(i); if (!nx) return; if (!armed(b, `${fmt(nx[1])} Gold?`)) return; const r = skBuySlot(i); if (typeof r === "string") { toast(esc(r)); return; } render(); toast(`Platz ${i + 1}: ${nx[0]} % · ${goldTxt(r.g)}`, r.id); }
  else if (a === "skslotpick") openSkSlot(+id);
  else if (a === "skranks") openSkRanks(id);
  else if (a === "skcompare") openSkCompare();
  else if (a === "skscen") { UI.skSc = id; openSkCompare(); }
  else if (a === "skflexopen") openSkFlex();
  else if (a === "sketap") openSkEtap(id);
  else if (a === "skflex") { const [ab, n] = id.split(":"); const err = skFlexGive(ab, +n); if (err) { toast(esc(err)); return; } render(); openSkFlex(); toast(`+${fmt(+n)} Punkte für ${ab}`); }
  else if (a === "skconv") { const f = $("#sk-from")?.value, t = $("#sk-to")?.value, n = +$("#sk-n")?.value || 0; const err = skConvert(f, t, n); if (err) { toast(esc(err)); return; } const m = Math.floor(n / SK_CONV) * SK_CONV; render(); openSkFlex(); toast(`${f} → ${t}: ${fmt(m)} → ${fmt(m / SK_CONV)} Punkte`); }
  else if (a === "skmoveundo") { const [k, i] = id.split(":"); const err = skMoveUndo(k, +i); if (err) { toast(esc(err)); return; } render(); openSkFlex(); toast("Zurückgenommen"); }
  else if (a === "skassign") { const [i, sid] = id.split(":"); const err = skAssign(+i, sid || null); if (err) { toast(esc(err)); return; } closeSheet(); render(); toast(sid ? `${skDef(sid).ic} ${esc(skDef(sid).name)} auf Platz ${+i + 1}` : `Platz ${+i + 1} geleert`); }
});
