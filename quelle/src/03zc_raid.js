/* ========== Raid (3.204, ab 3.214 mit Pokémon) ==========
   3.204 (Pauls Wunsch, 28.12.2026): Jede 4. Woche (ab Montag 04.01.2027) ein Boss, eine Woche lang; belohnt Beständigkeit statt einzelner Kämpfe –
   „es soll nicht viel geschenkt geben und harter Einsatz belohnt werden“.
   3.209: Jeden Tag greifst du mit deinem Duelllevel des Tages an – Kampfwert mit der Tageswertung als Form, Fähigkeiten, Waffe, Rüstung, Relikte, Trank.
   - Angriff mit der Boss-Stärke = ein Siebtel Schaden, je Duelllevel mehr oder weniger 1/15 davon (höchstens das 1,5-Fache, unter Stärke − 15 nichts).
   - Unter 40 % Tageswertung heilt der Boss 5 %, und du verlierst eines von drei Leben. Abgeschlossene Tage behalten ihr Duelllevel (R.dl).
   - Grundstärke: beim ersten Raid dein Duelllevel bei deiner Form der 28 Tage davor + 6 Punkte, danach Sieg +2, Niederlage −1 (S.raid.lvl).
   3.211: Hauptpreis bis Dienstag 23:59 wählbar – Gold oder Fähigkeitspunkte.
   3.214 (Pauls Wunsch, 29.12.2026: „Raid-Bosse auf Pokémon umstellen … einfach besiegen mit meinem Duelllevel … nur bis zur dritten Generation“):
   - Raid-Sterne im Wechsel ★3, ★4, ★3, ★5: Stärke Grundstärke −0,5 / ±0 / +1 (Simulation: 1 Duelllevel ≈ 5 % Tageswertung; gute Woche ≈ 70 / 55 / 25 %), Truhe episch / legendär / mythisch, Gold 2 / 3 / 4 Ø-Tage + ½ je Leben,
     Punkte ★3 1 nur ohne verlorenes Leben, ★4 1 (2 ohne), ★5 2 (3 ohne).
   - Jedes Pokémon hat eine Eigenheit (RAID_MON). Typen wirken nur über den Begleiter (Paul: Typ-Attacken je Alltagsbereich „unnötig spezifisch“).
   - Fangen nach dem Sieg: Pokébälle = 1 + übrige Leben + übrige Tage, Fangchance je Ball ★3 40 %, ★4 25 %, ★5 15 %. Entkommt es, kommt es später wieder.
   - Pokédex (S.raid.dex), Begleiter (bis Dienstag): Typ sehr effektiv gegen den Boss → +10 % Schaden, doppelt → +20 %.
   - Ab 15 gefangenen Pokémon erscheint einmal Mew als geheimer ★5-Raid.
   - Grundstärke nach einem Sieg +1 statt +2 (sonst hätte jeder Sieg ≈ 10 % bessere Wochen verlangt), nach einer Niederlage −1.
   - 3.219 (Pauls Wunsch „weitere Pokémon unter zwei und drei Sterne, insbesondere Metagross, Brutalanda, Quappo, Nachtara, Lapras, Arkani, Tornupto,
     Impergator“): neue Stufe ★2 (Grundstärke −1,5, seltene Truhe, 1 Ø-Tag + ½ je Leben, keine Punkte, Fangchance 55 % je Ball; normale Woche ≈ 58 %,
     gute ≈ 90 %), dazu 10 ★2- und 10 ★3-Pokémon (alle Starter-Endstufen der Generationen 1–3 in ★3). Reihenfolge ★3, ★2, ★4, ★3, ★2, ★5.
   - 3.223 (Paul): Latias & Latios sind keine Raid-Pokémon mehr.
   - Pokémon sind geschützte Figuren: Die App zeigt Namen und Typ-Abzeichen; eigene Bilder bleiben auf dem Gerät (KEY_RIVALS, Schlüssel „pk:<id>“). */
const RAID = { every: 4, lives: 3, bad: 0.4, heal: 5, band: 15, maxDay: 1.5, lifeGold: 0.5, ref: 28, over: 0.06, win: 1, lose: 1, pattern: [3, 2, 4, 3, 2, 5], mewAt: 15,
  star: { 2: { off: -1.5, chest: 2, gold: 1, sk: [0, 0], ball: 0.55 }, 3: { off: -0.5, chest: 3, gold: 2, sk: [0, 1], ball: 0.4 }, 4: { off: 0, chest: 4, gold: 3, sk: [1, 2], ball: 0.25 }, 5: { off: 1, chest: 5, gold: 4, sk: [2, 3], ball: 0.15 } } };
const raidPickEnd = R => dayAdd(R.ws, 2) + DAY - 1;   // Dienstag 23:59
const raidSkPts = () => (S && S.raid && S.raid.skp) || 0;
const RAID_FIRST = () => RAID.first || weekStart(new Date(2027, 0, 4, 12).getTime());
/* Typen (Symbol, Farbe) und Typentabelle der 2.–3. Generation: je verteidigendem Typ [Schwächen, Resistenzen, Immunitäten] */
const PK_T = { Normal: ["⚪", "#A8A878"], Feuer: ["🔥", "#F08030"], Wasser: ["💧", "#6890F0"], Pflanze: ["🌿", "#78C850"], Elektro: ["⚡", "#F8D030"], Eis: ["❄️", "#98D8D8"],
  Kampf: ["🥊", "#C03028"], Gift: ["☠️", "#A040A0"], Boden: ["🟤", "#E0C068"], Flug: ["🌪️", "#A890F0"], Psycho: ["🔮", "#F85888"], Käfer: ["🐛", "#A8B820"],
  Gestein: ["🪨", "#B8A038"], Geist: ["👻", "#705898"], Drache: ["🐉", "#7038F8"], Unlicht: ["🌑", "#705848"], Stahl: ["⚙️", "#B8B8D0"] };
const PK_DEF = {
  Normal: [["Kampf"], [], ["Geist"]], Feuer: [["Wasser", "Boden", "Gestein"], ["Feuer", "Pflanze", "Eis", "Käfer", "Stahl"], []],
  Wasser: [["Elektro", "Pflanze"], ["Feuer", "Wasser", "Eis", "Stahl"], []], Pflanze: [["Feuer", "Eis", "Gift", "Flug", "Käfer"], ["Wasser", "Elektro", "Pflanze", "Boden"], []],
  Elektro: [["Boden"], ["Elektro", "Flug", "Stahl"], []], Eis: [["Feuer", "Kampf", "Gestein", "Stahl"], ["Eis"], []], Kampf: [["Flug", "Psycho"], ["Käfer", "Gestein", "Unlicht"], []],
  Gift: [["Boden", "Psycho"], ["Pflanze", "Kampf", "Gift", "Käfer"], []], Boden: [["Wasser", "Pflanze", "Eis"], ["Gift", "Gestein"], ["Elektro"]],
  Flug: [["Elektro", "Eis", "Gestein"], ["Pflanze", "Kampf", "Käfer"], ["Boden"]], Psycho: [["Käfer", "Geist", "Unlicht"], ["Kampf", "Psycho"], []],
  Käfer: [["Feuer", "Flug", "Gestein"], ["Pflanze", "Kampf", "Boden"], []], Gestein: [["Wasser", "Pflanze", "Kampf", "Boden", "Stahl"], ["Normal", "Feuer", "Gift", "Flug"], []],
  Geist: [["Geist", "Unlicht"], ["Gift", "Käfer"], ["Normal", "Kampf"]], Drache: [["Eis", "Drache"], ["Feuer", "Wasser", "Elektro", "Pflanze"], []],
  Unlicht: [["Kampf", "Käfer"], ["Geist", "Unlicht"], ["Psycho"]],
  Stahl: [["Feuer", "Kampf", "Boden"], ["Normal", "Pflanze", "Eis", "Flug", "Psycho", "Käfer", "Gestein", "Geist", "Drache", "Unlicht", "Stahl"], ["Gift"]] };
const pkEff = (a, def) => def.reduce((m, d) => { const T = PK_DEF[d]; return m * (T[0].includes(a) ? 2 : T[1].includes(a) ? 0.5 : T[2].includes(a) ? 0 : 1); }, 1);
const pkWeak = def => Object.keys(PK_T).map(a => [a, pkEff(a, def)]).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]);
/* Eigenheiten. c = { i (0 = Montag), s (Tageswertung), dl, req, hp (Anteil vor dem Tag), prevS, bad }.
   m(c) Faktor auf den Schaden, heal(c) Heilung (Standard: unter bad 5 %), hp Lebenspunkte, days letzte Frist, up(i) Stärke-Zuschlag, lifeAt Grenze für
   Lebensverlust, lifeN Leben je schwachem Tag, flee Wanderer, revive Wiedergeburt, pot Wirkung der Tränke, noBuddy, duo, mew, gone (Text bei Ablauf der Frist) */
const RAID_MON = [
  { id: "glurak", n: "Glurak", ty: ["Feuer", "Flug"], st: 3, tr: "Großbrand", tx: "Unter einem Drittel seiner Lebenspunkte heilt er an schwachen Tagen doppelt (10 %).", heal: c => c.s < c.bad ? (c.hp < 1 / 3 ? 10 : 5) : 0 },
  { id: "turtok", n: "Turtok", ty: ["Wasser"], st: 3, tr: "Panzerschutz", tx: "Am Montag zieht er sich in seinen Panzer zurück: halber Schaden.", m: c => c.i === 0 ? 0.5 : 1 },
  { id: "bisaflor", n: "Bisaflor", ty: ["Pflanze", "Gift"], st: 3, tr: "Egelsamen", tx: "Er heilt 2 % an jedem Tag unter seiner Stärke.", heal: c => (c.s < c.bad ? 5 : 0) + (c.dl < c.req ? 2 : 0) },
  { id: "gengar", n: "Gengar", ty: ["Geist", "Gift"], st: 3, tr: "Fluch", tx: "Ein Tag unter 40 % Tageswertung kostet dich gleich 2 Leben.", lifeN: 2 },
  { id: "garados", n: "Garados", ty: ["Wasser", "Flug"], st: 3, tr: "Bedroher", tx: "Am Montag und Dienstag schüchtert er dich ein: ×0,75 Schaden.", m: c => c.i <= 1 ? 0.75 : 1 },
  { id: "machomei", n: "Machomei", ty: ["Kampf"], st: 3, tr: "Adrenalin", tx: "An jedem Tag unter 50 % Tageswertung heilt er 8 % (unter 40 % verlierst du dazu ein Leben).", heal: c => c.s < 0.5 ? 8 : 0 },
  { id: "relaxo", n: "Relaxo", ty: ["Normal"], st: 3, tr: "Speckschicht", tx: "130 % Lebenspunkte. Am Wochenende schläft er: Samstag und Sonntag ×1,25 Schaden, und er heilt nicht.", hp: 130, m: c => c.i >= 5 ? 1.25 : 1, heal: c => c.i >= 5 ? 0 : c.s < c.bad ? 5 : 0 },
  { id: "simsala", n: "Simsala", ty: ["Psycho"], st: 3, tr: "Teleport", tx: "Steht er am Sonntag noch, teleportiert er sich weg – du musst ihn bis Samstag besiegen.", days: 6, gone: "hat sich am Sonntag wegteleportiert" },
  { id: "metagross", n: "Metagross", ty: ["Stahl", "Psycho"], st: 3, tr: "Neutraltorso", tx: "Sein Stahlkörper dämpft deine Tränke: Sie wirken nur halb.", pot: 0.5 },
  { id: "brutalanda", n: "Brutalanda", ty: ["Drache", "Flug"], st: 3, tr: "Wutanfall", tx: "Ab Donnerstag tobt er: Jeder Tag unter seiner Stärke heilt ihn 3 %.", heal: c => (c.s < c.bad ? 5 : 0) + (c.i >= 3 && c.dl < c.req ? 3 : 0) },
  { id: "lapras", n: "Lapras", ty: ["Wasser", "Eis"], st: 3, tr: "Gesang", tx: "Nach einem Tag unter 50 % Tageswertung singt er dich in den Schlaf: Der nächste Tag macht halben Schaden.", m: c => c.prevS != null && c.prevS < 0.5 ? 0.5 : 1 },
  { id: "arkani", n: "Arkani", ty: ["Feuer"], st: 3, tr: "Bedroher", tx: "Am Montag schüchtert er dich ein: ×0,6 Schaden.", m: c => c.i === 0 ? 0.6 : 1 },
  { id: "tornupto", n: "Tornupto", ty: ["Feuer"], st: 3, tr: "Eruption", tx: "Solange er über 50 % Lebenspunkte hat, lodert er: ×0,85 Schaden.", m: c => c.hp > 0.5 ? 0.85 : 1 },
  { id: "impergator", n: "Impergator", ty: ["Wasser"], st: 3, tr: "Grimasse", tx: "Tage unter seiner Stärke machen nur ×0,8 Schaden.", m: c => c.dl < c.req ? 0.8 : 1 },
  { id: "meganie", n: "Meganie", ty: ["Pflanze"], st: 3, tr: "Synthese", tx: "Er heilt 3 % an jedem Tag unter seiner Stärke.", heal: c => (c.s < c.bad ? 5 : 0) + (c.dl < c.req ? 3 : 0) },
  { id: "gewaldro", n: "Gewaldro", ty: ["Pflanze"], st: 3, tr: "Doppelteam", tx: "Dienstag, Donnerstag und Samstag trifft dein Angriff oft nur ein Abbild: ×0,75 Schaden.", m: c => c.i % 2 === 1 ? 0.75 : 1 },
  { id: "lohgock", n: "Lohgock", ty: ["Feuer", "Kampf"], st: 3, tr: "Protzer", tx: "Er baut jeden zweiten Tag auf: Mittwoch +1 Duelllevel, Freitag +2, Sonntag +3.", up: i => Math.floor(i / 2) },
  { id: "sumpex", n: "Sumpex", ty: ["Wasser", "Boden"], st: 3, tr: "Lehmschuss", tx: "Bleibst du an einem Tag unter seiner Stärke, bremst er dich: Der nächste Tag macht ×0,75 Schaden.", m: c => c.prevBelow ? 0.75 : 1 },
  { id: "quappo", n: "Quappo", ty: ["Wasser", "Kampf"], st: 2, tr: "Bauchtrommel", tx: "Ab Mittwoch hat er sich aufgepumpt: 1 Duelllevel stärker.", up: i => i >= 2 ? 1 : 0 },
  { id: "nachtara", n: "Nachtara", ty: ["Unlicht"], st: 2, tr: "Mondschein", tx: "An jedem Tag unter 50 % Tageswertung heilt er sich im Mondlicht 3 %.", heal: c => (c.s < c.bad ? 5 : 0) + (c.s < 0.5 ? 3 : 0) },
  { id: "psiana", n: "Psiana", ty: ["Psycho"], st: 2, tr: "Reflektor", tx: "Montag bis Mittwoch schirmt er sich ab: ×0,8 Schaden.", m: c => c.i <= 2 ? 0.8 : 1 },
  { id: "aquana", n: "Aquana", ty: ["Wasser"], st: 2, tr: "Säurepanzer", tx: "Er löst sich halb in Wasser auf und hält länger durch: 115 % Lebenspunkte.", hp: 115 },
  { id: "blitza", n: "Blitza", ty: ["Elektro"], st: 2, tr: "Agilität", tx: "Er ist blitzschnell: Tage unter seiner Stärke machen nur ×0,75 Schaden.", m: c => c.dl < c.req ? 0.75 : 1 },
  { id: "flamara", n: "Flamara", ty: ["Feuer"], st: 2, tr: "Feuerfänger", tx: "Zum Wochenende lodert er auf: ab Freitag ×0,8 Schaden.", m: c => c.i >= 4 ? 0.8 : 1 },
  { id: "scherox", n: "Scherox", ty: ["Käfer", "Stahl"], st: 2, tr: "Eisenabwehr", tx: "Sein Panzer schluckt Volltreffer: Ein Tag bringt höchstens das 1,2-Fache eines Siebtels (statt 1,5).", m: c => { const f = clamp((c.dl - (c.req - RAID.band)) / RAID.band, 0, RAID.maxDay); return f > 1.2 ? 1.2 / f : 1; } },
  { id: "skaraborn", n: "Skaraborn", ty: ["Käfer", "Kampf"], st: 2, tr: "Hexaplaga", tx: "Unter einem Drittel seiner Lebenspunkte heilt er an schwachen Tagen doppelt (10 %).", heal: c => c.s < c.bad ? (c.hp < 1 / 3 ? 10 : 5) : 0 },
  { id: "rizeros", n: "Rizeros", ty: ["Boden", "Gestein"], st: 2, tr: "Steinhaupt", tx: "120 % Lebenspunkte, dafür heilt er nie.", hp: 120, heal: () => 0 },
  { id: "tohaido", n: "Tohaido", ty: ["Wasser", "Unlicht"], st: 2, tr: "Rauhaut", tx: "Wer ihn hart trifft, verletzt sich: Schaden über ein Siebtel zählt nur halb.", m: c => { const f = clamp((c.dl - (c.req - RAID.band)) / RAID.band, 0, RAID.maxDay); return f > 1 ? (1 + (f - 1) / 2) / f : 1; } },
  { id: "arktos", n: "Arktos", ty: ["Eis", "Flug"], st: 4, tr: "Blizzard", tx: "Tage unter seiner Stärke machen nur halben Schaden.", m: c => c.dl < c.req ? 0.5 : 1 },
  { id: "zapdos", n: "Zapdos", ty: ["Elektro", "Flug"], st: 4, tr: "Donnerwelle", tx: "Nach einem Tag unter 50 % Tageswertung bist du paralysiert: Der nächste Tag macht halben Schaden.", m: c => c.prevS != null && c.prevS < 0.5 ? 0.5 : 1 },
  { id: "lavados", n: "Lavados", ty: ["Feuer", "Flug"], st: 4, tr: "Sonnentag", tx: "Unter der Sonne glüht er: Mittwoch bis Freitag ×0,75 Schaden, am Wochenende ×1,25.", m: c => c.i >= 2 && c.i <= 4 ? 0.75 : c.i >= 5 ? 1.25 : 1 },
  { id: "raikou", n: "Raikou", ty: ["Elektro"], st: 4, tr: "Wanderer", tx: "Bleibst du zwei Tage in Folge unter seiner Stärke, zieht er weiter – der Raid ist verloren.", flee: true },
  { id: "entei", n: "Entei", ty: ["Feuer"], st: 4, tr: "Wanderer", tx: "Bleibst du zwei Tage in Folge unter seiner Stärke, zieht er weiter – der Raid ist verloren.", flee: true },
  { id: "suicune", n: "Suicune", ty: ["Wasser"], st: 4, tr: "Wanderer", tx: "Bleibst du zwei Tage in Folge unter seiner Stärke, zieht er weiter – der Raid ist verloren.", flee: true },
  { id: "dragoran", n: "Dragoran", ty: ["Drache", "Flug"], st: 4, tr: "Drachentanz", tx: "Er wird jeden Tag um 1 Duelllevel stärker.", up: i => i },
  { id: "despotar", n: "Despotar", ty: ["Gestein", "Unlicht"], st: 4, tr: "Sandsturm", tx: "Er heilt 3 % an jedem Tag unter 60 % Tageswertung. Am Sonntag gräbt er sich ein – du musst ihn bis Samstag besiegen.", days: 6, gone: "hat sich am Sonntag eingegraben", heal: c => (c.s < c.bad ? 5 : 0) + (c.s < 0.6 ? 3 : 0) },
  { id: "mewtu", n: "Mewtu", ty: ["Psycho"], st: 5, tr: "Genesung", tx: "Er heilt 4 % an jedem Tag unter seiner Stärke.", heal: c => (c.s < c.bad ? 5 : 0) + (c.dl < c.req ? 4 : 0) },
  { id: "lugia", n: "Lugia", ty: ["Psycho", "Flug"], st: 5, tr: "Erzwinger", tx: "Sein Druck halbiert die Wirkung deiner Tränke.", pot: 0.5 },
  { id: "hooh", n: "Ho-Oh", ty: ["Feuer", "Flug"], st: 5, tr: "Wiedergeburt", tx: "Fällt er vor Freitag, steht er einmal mit 25 % Lebenspunkten wieder auf.", revive: 25 },
  { id: "kyogre", n: "Kyogre", ty: ["Wasser"], st: 5, tr: "Wassersprudel", tx: "Solange er über 50 % Lebenspunkte hat, machst du ×0,8 Schaden, darunter ×1,2.", m: c => c.hp > 0.5 ? 0.8 : 1.2 },
  { id: "groudon", n: "Groudon", ty: ["Boden"], st: 5, tr: "Erdbeben", tx: "Schon ein Tag unter 50 % Tageswertung kostet dich ein Leben und heilt ihn 5 %.", lifeAt: 0.5 },
  { id: "rayquaza", n: "Rayquaza", ty: ["Drache", "Flug"], st: 5, tr: "Klimaschutz", tx: "Hebt alle Vorteile auf: Dein Begleiter wirkt nicht. Dazu 120 % Lebenspunkte.", hp: 120, noBuddy: true },
  { id: "regirock", n: "Regirock", ty: ["Gestein"], st: 5, tr: "Neutraltorso", tx: "Tränke wirken bei ihm nicht.", pot: 0 },
  { id: "regice", n: "Regice", ty: ["Eis"], st: 5, tr: "Neutraltorso", tx: "Tränke wirken bei ihm nicht.", pot: 0 },
  { id: "registeel", n: "Registeel", ty: ["Stahl"], st: 5, tr: "Neutraltorso", tx: "Tränke wirken bei ihm nicht.", pot: 0 },
  { id: "deoxys", n: "Deoxys", ty: ["Psycho"], st: 5, tr: "Formwandel", tx: "Montag und Donnerstag Verteidigungsform (×0,6 Schaden), Dienstag und Freitag Angriffsform (×1,4, aber schwache Tage heilen ihn doppelt).", m: c => [0.6, 1.4, 1, 0.6, 1.4, 1, 1][c.i], heal: c => c.s < c.bad ? (c.i === 1 || c.i === 4 ? 10 : 5) : 0 },
  { id: "mew", n: "Mew", ty: ["Psycho"], st: 5, secret: true, tr: "Verwandlung", tx: "Mew verwandelt sich in dich: Ab Dienstag ist seine Stärke dein Duelllevel vom Vortag, mindestens die ★5-Stärke.", mew: true }
];
const raidMon = id => RAID_MON.find(m => m.id === id) || null;
const raidStars = n => "★".repeat(n);
const PK_STAR_C = { 2: "#4DA8FF", 3: "#A98BFF", 4: "#F2A93B", 5: "#FF4F7B" };
const raidIdx = ws => { const f = RAID_FIRST(), k = Math.round((ws - f) / (7 * DAY)); return k >= 0 && k % RAID.every === 0 ? k / RAID.every : null; };
function raidState() { if (!S.raid) S.raid = { cur: null, hist: [], won: {} }; if (!S.raid.dex) S.raid.dex = {}; return S.raid; }
const raidCaught = () => RAID_MON.filter(m => ((S && S.raid && S.raid.dex) || {})[m.id]?.caught);
/* 3.220 (Pauls Wunsch: „zum Start eines der ★2-Pokémon … zunächst nur ★2 … höhere Sterne erst, wenn man ein Pokémon der Stufe darunter besiegt hat,
   gekoppelt an Duelllevel bzw. Rang und Form – ca. ab Rang C ★2, ab B ★3 … mit weniger Rang unter guten Bedingungen wie Form oder guten Raid-Ergebnissen
   trotzdem höher“): Raid-Stufen.
   - Rang = dein Rang in der Rangliste (Duelllevel mit Form, tierOf(archRef)): C → bis ★2, B → ★3, A → ★4, S und Legende → ★5. Unter C zeigt sich kein Pokémon.
   - Leiter: höchstens eine Stufe über deinem besten besiegten Pokémon (S.raid.best, zu Beginn also ★2).
   - Lockruf = eine Stufe über deinem Rang (wenn die Leiter sie erlaubt), garantiert für diesen Raid: starke Form (Ø-Tageswertung der 28 Tage ≥ 80 %),
     ein makelloser letzter Raid (kein Leben verloren) oder zwei Raid-Siege in Folge.
   - Ohne Lockruf wechseln die Sterne nach RAID.pattern, begrenzt auf die freigeschaltete Stufe. Festgelegt wird am Montag des Raids. */
RAID.lockForm = 0.8;
const raidRankIdx = (now = Date.now()) => { try { return Math.max(0, RANG_TX.indexOf(tierOf(archRef(now)))); } catch (e) { return 3; } };
const raidDoneL = st => (st.hist || []).filter(r => r.res && raidMon(r.id));
function raidLock(ref, st) { const L = raidDoneL(st).slice(-2), last = L[L.length - 1];
  const form = ref >= RAID.lockForm, clean = !!(last && last.res.win && last.res.lives >= RAID.lives), streak = L.length >= 2 && L.every(r => r.res.win);
  return { form, clean, streak, on: form || clean || streak }; }
const RAID_LOCK_TX = { form: "starke Form", clean: "makelloser letzter Raid", streak: "zwei Raid-Siege in Folge" };
function raidStage(k, ref, now = Date.now()) {
  const st = raidState(), ri = raidRankIdx(now), rankCap = Math.min(5, ri), ladder = Math.min(5, Math.max(1, st.best || 1) + 1), lock = raidLock(ref, st);
  const base = Math.min(ladder, rankCap), up = Math.min(ladder, rankCap + 1), lockUp = lock.on && up > base && up >= 2;
  const star = lockUp ? up : base >= 2 ? Math.min(base, RAID.pattern[k % RAID.pattern.length]) : null;
  return { ri, rankCap, ladder, lock, base, up, lockUp, ref, star };
}
/* Ø-Tageswertung der letzten 28 Tage bis heute – für die Vorschau vor dem Raid */
const raidRefNow = (now = Date.now()) => raidRef(dayAdd(dayStart(now), 1));
/* 3.219: Reihenfolge der ★3 – Pauls Wünsche früh, Glurak bleibt der erste (übrige Sterne in Listenreihenfolge) */
const RAID_ROT = { 3: ["glurak", "brutalanda", "impergator", "metagross", "tornupto", "lapras", "arkani", "turtok", "gengar", "bisaflor", "garados", "machomei", "relaxo", "simsala", "meganie", "gewaldro", "lohgock", "sumpex"] };
/* Welches Pokémon kommt im Raid Nr. k? Sterne nach RAID.pattern; innerhalb der Sterne der Reihe nach, noch nicht gefangene zuerst – wer entkommt, kommt später wieder */
function raidPick(star) {
  const st = raidState(), dex = st.dex;
  if (star === 5 && raidCaught().length >= RAID.mewAt && !(dex.mew && dex.mew.seen)) return raidMon("mew");
  const R0 = RAID_ROT[star] || [], L = R0.map(raidMon).filter(Boolean).concat(RAID_MON.filter(m => m.st === star && !m.secret && !R0.includes(m.id))), n = (st.cnt && st.cnt[star]) || 0;
  for (let a = 0; a < L.length; a++) { const m = L[(n + a) % L.length]; if (!(dex[m.id] && dex[m.id].caught)) return m; }
  return L[n % L.length];
}
/* Begleiter: +10 % Schaden, wenn einer seiner Typen sehr effektiv ist, +20 % bei doppelter Schwäche */
function raidBuddyEff(bid, M) { const b = raidMon(bid); if (!b || !M || M.noBuddy) return 0; const e = Math.max(...b.ty.map(t => pkEff(t, M.ty))); return e >= 4 ? 0.2 : e >= 2 ? 0.1 : 0; }
/* 3.216 (Pauls Wunsch „ansprechender und grafisch … Pokémon hinterlegen … auch als GIF“): Bilder lädt Paul selbst hoch – Claude liefert keine
   Pokémon-Grafiken (geschützte Figuren). Gespeichert in IndexedDB („grind-media“), weil animierte GIFs für localStorage zu groß sind; nur auf dem Gerät,
   nicht im Backup. GIF/WebP bis 4,5 MB (3.218, vorher 2,5) bleiben animiert, sonst Standbild (max. 256 px, PNG mit Transparenz). */
/* 3.218 (Pauls Wunsch „maximale Größe auf 4,5 MB erhöhen“): Bilder als Blob in IndexedDB, angezeigt über kurze Objekt-URLs statt riesiger data:-URLs –
   so bleibt das Rendern auch mit vielen großen GIFs schnell. Alte Einträge (data:-URL aus 3.216/3.217) werden beim Laden umgewandelt. */
const PK_MAX = 4.5e6;
const dataToBlob = u => { const k = u.indexOf(","), mime = (u.slice(0, k).match(/data:([^;,]+)/) || [])[1] || "image/png", bin = atob(u.slice(k + 1)), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: mime }); };
const PKDB = { db: null, map: {}, type: {}, ready: false,
  open() { return new Promise(res => { try { const r = indexedDB.open("grind-media", 1); r.onupgradeneeded = () => r.result.createObjectStore("pk"); r.onsuccess = () => { this.db = r.result; res(this.db); }; r.onerror = () => res(null); } catch (e) { res(null); } }); },
  show(id, blob) { if (this.map[id]) try { URL.revokeObjectURL(this.map[id]); } catch (e) {} if (!blob) { delete this.map[id]; delete this.type[id]; return; } this.map[id] = URL.createObjectURL(blob); this.type[id] = blob.type || ""; },
  async load() { const db = await this.open(), conv = []; const done = () => { this.ready = true; conv.forEach(([k, v]) => this.put(k, dataToBlob(v))); this.migrate(); try { if (S && Object.keys(this.map).length && typeof render === "function") render(); } catch (e) {} };
    if (!db) return done(); try { const q = db.transaction("pk", "readonly").objectStore("pk").openCursor(); q.onsuccess = () => { const c = q.result; if (c) { const v = c.value; if (typeof v === "string") { try { this.show(c.key, dataToBlob(v)); conv.push([c.key, v]); } catch (e) {} } else if (v) this.show(c.key, v); c.continue(); } else done(); }; q.onerror = done; } catch (e) { done(); } },
  put(id, blob) { this.show(id, blob); if (!this.db) return Promise.resolve(false);
    return new Promise(res => { try { const tx = this.db.transaction("pk", "readwrite"), o = tx.objectStore("pk"); if (blob == null) o.delete(id); else o.put(blob, id); tx.oncomplete = () => res(true); tx.onerror = () => res(false); tx.onabort = () => res(false); } catch (e) { res(false); } }); },
  migrate() { try { const E = typeof rivalEditLoad === "function" ? rivalEditLoad() : null; if (!E) return; let ch = false;   // Bilder aus 3.215 (localStorage) umziehen
    for (const k of Object.keys(E)) if (k.startsWith("pk:")) { const id = k.slice(3); if (E[k] && E[k].img && !this.map[id]) this.put(id, dataToBlob(E[k].img)); delete E[k]; ch = true; }
    if (ch) rivalEditSave(); } catch (e) {} } };
if (typeof indexedDB !== "undefined") PKDB.load();
const monAnim = id => /gif|webp|apng/.test(PKDB.type[id] || "");
const monImg = id => PKDB.map[id] || null;
const monGrad = M => { const t1 = PK_T[M.ty[0]][1], t2 = PK_T[M.ty[1] || M.ty[0]][1]; return `linear-gradient(135deg,${t1},${t2})`; };
function monAvatar(id, size = 44) {
  const M = raidMon(id); if (!M) return ""; const img = monImg(id), c = PK_STAR_C[M.st];
  return `<span aria-hidden="true" style="width:${size}px;height:${size}px;border-radius:50%;flex:none;display:grid;place-items:center;overflow:hidden;font-size:${Math.round(size * 0.44)}px;background:${monGrad(M)};border:2px solid ${c}">${img ? `<img src="${img}" alt="" style="width:92%;height:92%;object-fit:contain">` : PK_T[M.ty[0]][0]}</span>`;
}
(function raidCss() { if (typeof document === "undefined" || document.getElementById("raid-css")) return; const st = document.createElement("style"); st.id = "raid-css";
  st.textContent = `.rd-hero{position:relative;border-radius:14px;overflow:hidden;min-height:156px;padding:10px;isolation:isolate}
.rd-hero::before{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse at 72% 28%,rgba(255,255,255,.28),transparent 58%),linear-gradient(180deg,transparent 45%,rgba(0,0,0,.5))}
.rd-floor{position:absolute;right:16px;bottom:12px;width:128px;height:24px;border-radius:50%;background:rgba(0,0,0,.38);filter:blur(3px)}
.rd-mon{position:absolute;right:20px;bottom:20px;width:116px;height:116px;display:grid;place-items:center;animation:rdFloat 3.2s ease-in-out infinite}
.rd-mon img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.45))}
.rd-mon .rd-badge{width:96px;height:96px;border-radius:50%;display:grid;place-items:center;font-size:52px;background:rgba(255,255,255,.18);border:2px solid rgba(255,255,255,.45);box-shadow:0 0 24px rgba(255,255,255,.25) inset}
.rd-plate{position:relative;max-width:60%;background:rgba(10,14,22,.74);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:7px 9px;display:grid;gap:4px;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);color:#fff}
.rd-hp{height:8px;border-radius:5px;background:rgba(255,255,255,.16);overflow:hidden}.rd-hp>i{display:block;height:100%;border-radius:5px}
.rd-cam{position:absolute;right:8px;top:8px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:rgba(10,14,22,.55);font-size:15px;cursor:pointer}
.rd-tag{position:absolute;left:10px;bottom:8px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.85)}
.rd-days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.rd-day{display:grid;justify-items:center;gap:2px;padding:5px 0 4px;border-radius:8px;background:color-mix(in srgb,var(--line) 35%,transparent);border:1px solid transparent;min-width:0}
.rd-day.now{border:1px dashed var(--gold,#E3AE4A)}.rd-bar{width:12px;height:30px;border-radius:4px;background:var(--line);display:flex;align-items:flex-end;overflow:hidden}.rd-bar>i{display:block;width:100%;border-radius:4px}
.rd-dex{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rd-tile{display:grid;justify-items:center;gap:3px;padding:8px 4px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid var(--line);text-align:center;min-width:0;color:inherit;font:inherit}
.rd-ball{display:inline-block;animation:rdShake .55s ease-in-out 3}.rd-reveal{opacity:0;animation:rdReveal .4s ease-out 1.7s forwards}
@keyframes rdFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
@keyframes rdShake{0%,100%{transform:rotate(0)}25%{transform:rotate(-20deg)}75%{transform:rotate(20deg)}}
@keyframes rdReveal{to{opacity:1}}
@media (prefers-reduced-motion:reduce){.rd-mon,.rd-ball{animation:none}.rd-reveal{animation:none;opacity:1}}`;
  document.head.appendChild(st); })();
/* Großes Raid-Bild: Arena in den Typfarben, Pokémon (eigenes Bild oder Typ-Abzeichen) schwebt, Namensschild wie im Kampf */
function raidHero(M, o = {}) {
  const img = M.secret && o.preview ? null : monImg(M.id), pct = o.hp0 ? clamp(o.hp / o.hp0, 0, 1) : 1, col = pct > 0.5 ? "#3DDC84" : pct > 0.2 ? "#F2C94C" : "#EB5757";
  const lives = o.lives != null ? "❤️".repeat(Math.max(0, o.lives)) + "🖤".repeat(RAID.lives - Math.max(0, o.lives)) : "";
  const duo = M.duo && o.hp0 ? `<div class="rd-hp"><i style="width:${Math.round(clamp((o.hp - o.hp0 / 2) / (o.hp0 / 2), 0, 1) * 100)}%;background:${col}"></i></div><div class="rd-hp"><i style="width:${Math.round(clamp(o.hp / (o.hp0 / 2), 0, 1) * 100)}%;background:${col}"></i></div>` : `<div class="rd-hp"><i style="width:${Math.round(pct * 100)}%;background:${col}"></i></div>`;
  return `<div class="rd-hero" style="background:${M.secret && o.preview ? "linear-gradient(135deg,#2B2140,#0E1220)" : monGrad(M)}">
    <div class="rd-floor"></div><div class="rd-mon" ${o.act ? `data-act="${o.act}" role="button"` : ""}>${img ? `<img src="${img}" alt="">` : `<span class="rd-badge">${M.secret && o.preview ? "❔" : PK_T[M.ty[0]][0]}</span>`}</div>
    ${M.secret && o.preview ? "" : `<label class="rd-cam" title="Bild wählen">📷<input type="file" accept="image/*" data-pkimg="${M.id}" data-ctx="card" style="display:none"></label>`}
    <div class="rd-plate"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px"><b style="font-size:16px;line-height:1.1">${M.secret && o.preview ? "???" : esc(M.n)}</b><span class="small" style="color:${PK_STAR_C[M.st]};white-space:nowrap">${raidStars(M.st)}</span></div>
      ${M.secret && o.preview ? `<span class="small" style="opacity:.8">ein geheimnisvolles Pokémon</span>` : `<div style="display:flex;flex-wrap:wrap;gap:3px">${monTypes(M)}</div>`}
      ${o.req != null ? `<div class="small" style="display:flex;justify-content:space-between"><span style="opacity:.8">Stärke</span><b class="num">${fmt1(o.req)}</b></div>${duo}<div class="small" style="display:flex;justify-content:space-between;gap:4px"><span>${lives}</span><b class="num">${M.duo && o.hp0 ? (o.hp > o.hp0 / 2 ? `Latias ${fmt(o.hp - o.hp0 / 2)} %` : `Latios ${fmt(Math.max(0, o.hp))} %`) : `${fmt(Math.max(0, o.hp))} %`}</b></div>` : ""}</div>
    ${o.tag ? `<div class="rd-tag">${o.tag}</div>` : ""}</div>`;
}
const monTypes = M => M.ty.map(t => `<span class="small" style="padding:0 7px;border-radius:9px;background:${PK_T[t][1]}33;border:1px solid ${PK_T[t][1]};white-space:nowrap">${PK_T[t][0]} ${t}</span>`).join(" ");
const monWeakTx = M => pkWeak(M.ty).map(([t, e]) => `${PK_T[t][0]} ${t}${e >= 4 ? " ×4" : ""}`).join(" · ");
/* Ø-Tageswertung der 28 Tage vor dem Raid */
function raidRef(ws) { const ds = []; for (let k = RAID.ref; k >= 1; k--) ds.push(dayAdd(ws, -k)); const ss = wdDaysS(ds); return ss.reduce((a, b) => a + b, 0) / ss.length; }
/* Duelllevel eines Raid-Tages: Tageswertung als Form, Tränke des Tages (pf = Wirkung, Lugia ½, Regis 0), Fähigkeiten, Ausrüstung, Relikte.
   potO: angenommener Trank (für „Mit Trank heute“), null = ohne Trank, undefined = was wirklich getrunken wurde */
const raidDlMem = {};
function raidDayDL(s, t, pf = 1, potO) {
  const perk = typeof boostV === "function" ? boostV("routine") / 100 : 0; let gP = 0, dT = 0, pm = null;
  if (potO !== undefined) { if (potO) { gP = potO.gap || 0; dT = potO.T || 0; pm = potO.sk ? potO : null; } }
  else { const bo = typeof tourBoosts === "function" ? tourBoosts(t, false, "raid") : { gap: perk, dT: 0 }; gP = bo.gap - perk; dT = bo.dT; pm = typeof potionSkToday === "function" ? potionSkToday(t) : null; }
  gP *= pf; dT *= pf; if (pm && pf < 1) pm = pf > 0 ? { sk: 1 + (pm.sk - 1) * pf, skMax: 1 + (pm.skMax - 1) * pf } : null;
  const KW = duelF(tourMyVec()), Tp = tourTp(KW, tourWb(clamp(s, 0, 1), perk + gP), dT);
  const k = `${ver}|${r1(Tp)}|${dayStart(t)}|${pm ? pm.sk + "/" + pm.skMax : 0}`; if (raidDlMem[k] != null) return raidDlMem[k];
  return raidDlMem[k] = duelRate(tourShift(tourMyVec(), Tp), Tp, skParams(t, false, pm), typeof gearSk === "function" ? gearSk() : null).L;
}
/* Grundstärke des ersten Raids: dein Duelllevel bei deiner Form der 28 Tage davor + 6 Punkte */
function raidStartB(ref, now = Date.now()) { return raidDayDL(clamp(ref + RAID.over, 0.5, 0.95), now, 1, null); }
const raidPot = d => { const p = ((S && S.potions) || []).find(x => x.day === d), D = p && POTIONS.find(x => x.id === p.id); return D && !D.ko ? D : null; };
/* Stand des Raids bis now: Tage werden um Mitternacht abgerechnet; „today“ zeigt, was der laufende Tag brächte */
function raidCalc(R, now = Date.now()) {
  const M = raidMon(R.id), hp0 = M.hp || 100, maxD = M.days || 7, bad = M.lifeAt || RAID.bad, pf = M.pot != null ? M.pot : 1, ds = [];
  for (let i = 0; i < maxD; i++) { const d = dayAdd(R.ws, i); if (dayAdd(d, 1) <= now) ds.push(d); }
  const ss = wdDaysS(ds); R.dl = R.dl || {};
  const dls = ss.map((s, i) => { if (R.dl[i] != null) return R.dl[i]; const v = raidDayDL(s, dayAdd(ds[i], 1) - 1, pf); R.dl[i] = r1(v); return v; });
  const bud = raidBuddyEff(R.buddy, M), base = R.B || 0;
  const reqOf = (i, prevDl) => M.mew && i >= 1 && prevDl != null ? Math.max(base, prevDl) : base + (M.up ? M.up(i) : 0);
  const step = (St, i, s, dl, prevDl) => { const req = reqOf(i, prevDl), c = { i, s, dl, req, hp: St.hp / hp0, prevS: St.prevS, prevBelow: St.prevBelow, bad };
    const dm = 100 / 7 * clamp((dl - (req - RAID.band)) / RAID.band, 0, RAID.maxDay) * (M.m ? M.m(c) : 1) * (1 + bud);
    return { req, dm, he: M.heal ? M.heal(c) : s < bad ? RAID.heal : 0, ll: s < bad ? (M.lifeN || 1) : 0, below: dl < req }; };
  const St = { hp: hp0, lives: RAID.lives, rev: false, duo: false, prevS: null, prevBelow: false }; let won = null, lost = null, fled = false; const days = [];
  for (let i = 0; i < ss.length; i++) {
    const r = step(St, i, ss[i], dls[i], i ? dls[i - 1] : null); let hp = St.hp - r.dm + r.he, ex = "";
    St.lives -= r.ll;
    if (M.duo && !St.duo && hp <= hp0 / 2 && hp > 0.0001) { St.duo = true; hp = Math.min(hp0 / 2, hp + 15); ex = "duo"; }
    if (M.revive && !St.rev && hp <= 0.0001 && i <= 3) { St.rev = true; hp = M.revive; ex = "rev"; }
    St.hp = clamp(hp, 0, hp0); days.push({ i, s: ss[i], dl: dls[i], dm: r.dm, he: r.he, ll: r.ll, req: r.req, ex, pot: raidPot(ds[i]) ? 1 : 0 });
    if (St.hp <= 0.0001) { won = i; break; }
    if (St.lives <= 0) { lost = i; break; }
    if (M.flee && r.below && St.prevBelow) { lost = i; fled = true; break; }
    St.prevBelow = r.below; St.prevS = ss[i];
  }
  if (won == null && lost == null && ss.length >= maxD) lost = maxD - 1;
  let today = null; const ti = ss.length, prevDl = ti ? dls[ti - 1] : null;
  if (won == null && lost == null && now < dayAdd(R.ws, maxD)) { const d0 = dayAdd(R.ws, ti), s = tourScore(d0, now).s, dl = raidDayDL(s, now, pf), r = step(St, ti, s, dl, prevDl);
    today = { i: ti, s, dl, dm: r.dm, he: r.he, ll: r.ll, req: r.req, pot: raidPot(d0) ? 1 : 0, flee: !!(M.flee && r.below && St.prevBelow) }; }
  const dmgAt = (dl, s) => step(St, Math.min(ti, maxD - 1), s, dl, prevDl).dm;
  return { M, hp0, hp: St.hp, lives: St.lives, won, lost, fled, days, today, maxD, pf, bud, req: today ? today.req : reqOf(Math.min(ti, maxD - 1), prevDl), dmgAt };
}
function raidTick(now = Date.now()) {
  if (!S || !S.createdAt) return; const st = raidState(), ws = weekStart(now), idx = raidIdx(ws);
  if (st.cur && !raidMon(st.cur.id)) { if (!st.cur.res) st.cur = null; else { st.hist.push(st.cur); st.cur = null; } touch(); }   // Rivalen-Raid vor 3.214
  if (st.cur && !st.cur.res) { const c = raidCalc(st.cur, now); if (c.won != null || c.lost != null) raidFinish(st.cur, c); }
  if (st.cur && st.cur.ws < ws) { st.hist.push(st.cur); st.hist = st.hist.slice(-26); st.cur = null; touch(); }
  if (!st.cur && idx != null && st.skip !== ws) { const ref = raidRef(ws), sg = raidStage(idx, ref, now);
    if (!sg.star) { st.skip = ws; touch(); return; }
    const B0 = r1(st.lvl != null ? st.lvl : raidStartB(ref, now)), M = raidPick(sg.star), dx = st.dex[M.id] = st.dex[M.id] || {};
    st.cnt = st.cnt || {}; st.cnt[M.st] = (st.cnt[M.st] || 0) + 1;
    dx.seen = (dx.seen || 0) + 1; const bud = st.buddy && st.dex[st.buddy] && st.dex[st.buddy].caught ? st.buddy : null;
    st.cur = { ws, idx, id: M.id, star: M.st, ref: Math.round(ref * 1000) / 1000, B0, B: r1(B0 + RAID.star[M.st].off), dl: {}, buddy: bud, prize: st.prize === "sk" && RAID.star[M.st].sk[1] ? "sk" : "gold", rank: sg.ri, lock: sg.lockUp ? Object.keys(RAID_LOCK_TX).filter(k => sg.lock[k]) : null }; touch(); }
}
const raidSkN = (R, lives) => RAID.star[R.star || 4].sk[lives >= RAID.lives ? 1 : 0];
const raidSkTx = n => `${n} ${n === 1 ? "Fähigkeitspunkt" : "Fähigkeitspunkte"}`;
function raidFinish(R, c) {
  const st = raidState(), M = c.M, nm = M.n, win = c.won != null, di = win ? c.won : c.lost, t = dayAdd(R.ws, di + 1) - 1000, P = RAID.star[M.st];
  R.res = { win, day: di, hp: Math.round(c.hp * 10) / 10, lives: c.lives, t, fled: c.fled };
  st.lvl = r1((R.B0 != null ? R.B0 : R.B || 0) + (win ? RAID.win : -RAID.lose));   // Grundstärke des nächsten Raids
  const e = { id: uid(), t, k: "tour", raid: true, his: true, name: "", g: 0 };
  if (win) {
    const D = Math.max(10, rewardStats().avgDay || 0);
    if (R.prize === "sk" && P.sk[1]) { const n = raidSkN(R, c.lives); R.res.sk = n; if (n) st.skp = (st.skp || 0) + n; R.res.g = 0; }
    else { e.g = goldCfg().on ? Math.round(D * (P.gold + RAID.lifeGold * c.lives)) : 0; R.res.g = e.g; }
    const balls = 1 + Math.max(0, c.lives) + Math.max(0, c.maxD - 1 - di), cp = 1 - Math.pow(1 - P.ball, balls), caught = tourHash("raidcatch", R.ws, M.id) < cp;
    Object.assign(R.res, { balls, cp: Math.round(cp * 1000) / 1000, caught });
    st.best = Math.max(st.best || 0, M.st);
    const dx = st.dex[M.id] = st.dex[M.id] || {}; dx.won = (dx.won || 0) + 1; if (caught && !dx.caught) dx.caught = t;
    e.name = `Raid: ${nm} besiegt am ${WD[di]} · ${c.lives} Leben übrig${R.res.sk ? ` · +${raidSkTx(R.res.sk)}` : ""} · ${caught ? "gefangen" : "beim Fangen entkommen"} (${balls} Pokébälle)`;
    addChest(S, P.chest, `Raid: ${nm} besiegt`);
  } else e.name = `Raid: ${nm} ${c.fled ? "ist weitergezogen" : c.lives > 0 && M.gone ? M.gone : "ist entkommen"} (noch ${fmt(c.hp)} % Lebenspunkte${c.lives <= 0 ? ", keine Leben mehr" : ""})`;
  const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk); touch();
  setTimeout(() => toast(win ? `🐉 <b>${esc(nm)} besiegt!</b>${e.g ? ` +${fmt(e.g)} Gold ·` : ""}${R.res.sk ? ` ✨ +${raidSkTx(R.res.sk)} ·` : ""} ${CHEST_TIERS[P.chest].name}<br>🔴 ${R.res.balls} Pokébälle (${Math.round(R.res.cp * 100)} %) → ${R.res.caught ? `<b>${esc(nm)} gefangen!</b>` : "entkommen – es kommt später wieder"}` : `🐉 ${esc(e.name.replace(/^Raid: /, ""))}. Der nächste Boss ist ${RAID.lose} Duelllevel schwächer.`), 1200);
}
/* 3.222 (Paul: „Wo steht, was mir der Raid bringt als Belohnung?“): Belohnung schon in der Vorschau und während des Raids */
function raidRewardHtml(M) {
  const P = RAID.star[M.st], D = Math.max(10, rewardStats().avgDay || 0), gTx = goldCfg().on ? `${fmt(Math.round(D * P.gold))}–${fmt(Math.round(D * (P.gold + RAID.lifeGold * RAID.lives)))} Gold` : "Gold";
  const sk = P.sk[1] ? ` <span class="muted">oder</span> ✨ ${P.sk[0] ? `${raidSkTx(P.sk[0])} (${P.sk[1]} ohne verlorenes Leben)` : `${raidSkTx(P.sk[1])} nur ohne verlorenes Leben`}` : "";
  return `<div class="small" style="display:grid;gap:3px;padding:8px 10px;border:1px solid var(--line);border-radius:12px"><b style="color:var(--ink)">🏆 Bei Sieg</b>
    <span>💰 ${gTx}${sk}</span><span>🎁 ${CHEST_TIERS[P.chest].name}</span>
    <span>🔴 Fangversuch: 1 Pokéball + 1 je übrigem Leben und je übrigem Tag · ${fmt(P.ball * 100)} % je Ball</span>
    <span class="muted">Gold je nach übrigen Leben (½ Ø-Tag je Leben)${sk ? "; Gold oder Punkte wählst du bis Dienstag" : ""}. Entkommt es, gibt es nichts.</span></div>`;
}
let raidAnimShown = {};   // Fang-Animation nur beim ersten Anzeigen
function raidCardHtml() {
  if (!S || !S.createdAt) return ""; let st;
  try { raidTick(); st = raidState(); } catch (e) { console.error(e); return ""; }
  const now = Date.now(), ws = weekStart(now), R = st.cur, dexL = `<button type="button" class="link small" style="text-align:left" data-act="raiddex">📕 Pokédex · ${raidCaught().length} gefangen ›</button>`;
  const stgL = `<button type="button" class="link small" style="text-align:left" data-act="raidstages">🪜 Raid-Stufen · freigeschaltet bis ${raidStars(Math.max(2, raidStage(0, raidRefNow(now), now).base))} ›</button>`;
  if (!R && raidIdx(ws) != null && st.skip === ws) return `<section class="sheetcard" style="gap:8px"><div class="eyebrow">🐉 Raid-Woche · ${fmtDate(ws)}</div><div class="small">Diese Woche zeigt sich kein Pokémon – Raids gibt es ab <b>Rang C</b>, mit Lockruf ab Rang D.</div>${stgL}${dexL}</section>`;
  if (!R) {   // Vorschau in der Woche davor – Stand jetzt, festgelegt am Montag
    const nx = dayAdd(ws, 7), i = raidIdx(nx); if (i == null) return ""; const sg = raidStage(i, raidRefNow(now), now);
    if (!sg.star) return `<section class="sheetcard" style="gap:8px"><div class="eyebrow">🐉 Raid ab Montag ${fmtDate(nx)}</div><div class="small">Noch zeigt sich kein Pokémon – Raids gibt es ab <b>Rang C</b> (du: ${RANG_TX[sg.ri][0]}), mit Lockruf ab Rang D.</div>${stgL}${dexL}</section>`;
    const M = raidPick(sg.star);
    return `<section class="sheetcard" style="gap:8px;border-color:${PK_STAR_C[M.st]}"><div class="eyebrow">🐉 Raid ab Montag ${fmtDate(nx)}</div>${raidHero(M, { preview: true, tag: "erscheint am Montag" })}
      ${sg.lockUp ? `<div class="small" style="padding:6px 9px;border-radius:10px;background:color-mix(in srgb,${PK_STAR_C[M.st]} 18%,transparent);border:1px solid ${PK_STAR_C[M.st]}">✨ <b>Lockruf:</b> ${Object.keys(RAID_LOCK_TX).filter(k => sg.lock[k]).map(k => RAID_LOCK_TX[k]).join(" und ")} – ein ${raidStars(M.st)}-Pokémon folgt dir, eine Stufe über deinem Rang.</div>` : ""}
      ${M.secret ? "" : `<div class="small"><b>${esc(M.tr)}:</b> <span class="muted">${esc(M.tx)}</span></div>`}${raidRewardHtml(M)}<div class="small muted">Eine Woche lang greifst du jeden Tag mit deinem Duelllevel an – Level, Fähigkeiten, Ausrüstung, Relikte und die Form des Tages. Stand jetzt; welches Pokémon kommt, steht am Montag fest. Dann wählst du Hauptpreis und Begleiter.</div>${stgL}${dexL}</section>`;
  }
  const c = raidCalc(R, now), M = c.M, nm = M.n, P = RAID.star[M.st], top = 100 / 7 * RAID.maxDay * 1.3;
  const cell = (w, i) => { const d = c.days[i], td = c.today && c.today.i === i ? c.today : null, x = d || td, off = i >= c.maxD;
    const h = x ? Math.round(clamp(x.dm / top, 0, 1) * 100) : 0, colr = x && x.he ? "var(--warn)" : x && x.dm >= 100 / 7 ? "var(--ok)" : "#8FB3FF";
    const tx = off ? "✖" : x ? `−${fmt(x.dm)}` : "·";
    return `<div class="rd-day${td ? " now" : ""}"><b class="small">${w}</b><span class="rd-bar"><i style="height:${h}%;background:${colr};${td ? "opacity:.5" : ""}"></i></span><span class="num" style="font-size:11px;${x && !td ? "" : "opacity:.6"}">${tx}</span>${x && x.he ? `<span class="num" style="font-size:10px;color:var(--warn)">+${fmt(x.he)}</span>` : d && d.ex === "rev" ? `<span style="font-size:10px">🔥</span>` : d && d.ex === "duo" ? `<span style="font-size:10px">✦</span>` : ""}</div>`; };
  let body = raidHero(M, { act: "raidinfo", req: c.req, hp: c.hp, hp0: c.hp0, lives: c.lives, tag: R.res ? (R.res.win ? (R.res.caught ? "besiegt · gefangen" : "besiegt") : "entkommen") : c.today ? `Tag ${c.today.i + 1} von ${c.maxD}` : "" })
    + (R.lock && R.lock.length ? `<div class="small">✨ <b>Lockruf</b> (${R.lock.map(k => RAID_LOCK_TX[k]).join(", ")}): eine Stufe über deinem Rang.</div>` : "")
    + `<div class="small"><b>${esc(M.tr)}:</b> <span class="muted">${esc(M.tx)}</span></div><div class="rd-days">${WD.map(cell).join("")}</div>`;
  if (R.res) {
    const anim = R.res.win && !raidAnimShown[R.ws]; if (R.res.win) raidAnimShown[R.ws] = 1;
    body += R.res.win ? `<div class="small">🏆 <b>Besiegt am ${WD[R.res.day]}</b>${R.res.g ? ` · +${fmt(R.res.g)} Gold` : ""}${R.res.sk ? ` · ✨ +${raidSkTx(R.res.sk)}` : ""} · ${CHEST_TIERS[P.chest].name}</div>
      <div style="display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--line);border-radius:12px"><span style="font-size:28px" class="${anim ? "rd-ball" : ""}">🔴</span><div class="small ${anim ? "rd-reveal" : ""}" style="flex:1;min-width:0">${R.res.balls} Pokébälle · Fangchance ${Math.round(R.res.cp * 100)} %<br>${R.res.caught ? `<b style="color:var(--ok)">✅ ${esc(nm)} gefangen!</b> Es wartet im Pokédex und kann dich begleiten.` : `<b>💨 ${esc(nm)} ist entkommen</b> – es taucht in einer späteren Runde wieder auf.`}</div></div>`
      : `<div class="small">💨 <b>${esc(nm)} ${R.res.fled ? "ist weitergezogen" : R.res.lives > 0 && M.gone ? M.gone : "ist entkommen"}</b> – noch ${fmt(R.res.hp)} % Lebenspunkte. Beim nächsten Raid gibt es eine neue Chance.</div>`;
  } else {
    if (c.today) body += `<div class="small">Dein Angriff heute: Duelllevel <b class="num">${fmt1(c.today.dl)}</b> (Tageswertung ${fmt(c.today.s * 100)} %${c.today.pot ? ", mit Trank" : ""}) → <b class="num">${c.today.dm > 0 ? `−${fmt(c.today.dm)} %` : "kein Schaden"}</b>${c.today.he ? ` · er heilt +${fmt(c.today.he)} %` : ""}${c.today.ll ? ` · du verlierst ${c.today.ll === 1 ? "ein Leben" : `${c.today.ll} Leben`}` : ""}, wenn der Tag so endet.${c.today.flee ? ` <b style="color:var(--warn)">⚠️ So zieht er heute Nacht weiter.</b>` : ""}</div>`;
    body += `<div class="small muted">Mit Duelllevel ${fmt1(c.req)} verliert er ein Siebtel seiner Lebenspunkte, jeder Punkt mehr ≈ +1 %. Unter ${fmt((M.lifeAt || RAID.bad) * 100)} % Tageswertung heilt er, und du verlierst ein Leben.</div>`;
    const D = Math.max(10, rewardStats().avgDay || 0), gTx = goldCfg().on ? `${fmt(Math.round(D * P.gold))}–${fmt(Math.round(D * (P.gold + RAID.lifeGold * RAID.lives)))} Gold` : "Gold", sk = R.prize === "sk";
    const skTx = P.sk[0] ? `${raidSkTx(P.sk[0])}<span class="small" style="display:block;font-weight:400">${P.sk[1]} ohne verlorenes Leben</span>` : `${raidSkTx(P.sk[1])}<span class="small" style="display:block;font-weight:400">nur ohne verlorenes Leben</span>`;
    const open = now <= raidPickEnd(R), cg = raidCaught().filter(m => m.id !== M.id), bd = R.buddy && raidMon(R.buddy), be = bd ? raidBuddyEff(R.buddy, M) : 0;
    if (!P.sk[1]) body += `<div class="small muted">Hauptpreis: <b style="color:var(--ink)">💰 ${gTx}</b> · dazu ${CHEST_TIERS[P.chest].name} – bei ★2 gibt es keine Fähigkeitspunkte</div>`;
    else if (open) body += `<div style="display:grid;gap:4px"><span class="small muted">Hauptpreis bei Sieg (wählbar bis Dienstag 23:59, die Truhe gibt es immer):</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
      <button type="button" class="btn${sk ? "" : " gold"}" data-act="raidprize" data-v="gold" style="font-size:13px;padding:8px 6px">${sk ? "" : "✓ "}💰 ${gTx}</button>
      <button type="button" class="btn${sk ? " gold" : ""}" data-act="raidprize" data-v="sk" style="font-size:13px;padding:8px 6px">${sk ? "✓ " : ""}✨ ${skTx}</button></div></div>`;
    else body += `<div class="small muted">Hauptpreis: <b style="color:var(--ink)">${sk ? `✨ ${P.sk[0] ? `${raidSkTx(P.sk[0])} (${P.sk[1]} ohne verlorenes Leben)` : `${raidSkTx(P.sk[1])}, nur ohne verlorenes Leben`}` : `💰 ${gTx}`}</b> · dazu ${CHEST_TIERS[P.chest].name}</div>`;
    const bTx = bd ? `${esc(bd.n)}${M.noBuddy ? " – wirkt bei Rayquaza nicht" : be ? ` · ${be >= 0.2 ? "doppelt " : ""}sehr effektiv: +${fmt(be * 100)} %` : " · kein Typvorteil"}` : cg.length ? "keiner" : "noch keiner – fang Pokémon, um sie mitzunehmen";
    const bRow = `<span style="display:flex;align-items:center;gap:8px">${bd ? monAvatar(bd.id, 30) : `<span style="font-size:20px">🤝</span>`}<span>Begleiter: <b style="color:var(--ink)">${bTx}</b>${open && cg.length ? " ›" : ""}</span></span>`;
    body += `<div class="small muted">🔴 Danach Fangversuch: 1 Pokéball + 1 je übrigem Leben und je übrigem Tag · ${fmt(P.ball * 100)} % je Ball</div>`;
    body += open && cg.length ? `<button type="button" class="link small" style="text-align:left" data-act="raidbuddy">${bRow}</button>` : `<div class="small muted">${bRow}</div>`;
    body += `<button type="button" class="link small" style="text-align:left" data-act="raidinfo">Was bringt heute am meisten? ›</button>`;
  }
  body += stgL + dexL;
  body += `<details class="small muted"><summary>So funktioniert's</summary>Jede 4. Woche taucht ein Pokémon auf. Welche Sterne möglich sind, hängt von deinem Rang und deinen Raid-Siegen ab (🪜 Raid-Stufen): ★2 ab Rang C, ★3 ab B, ★4 ab A, ★5 ab S – und nie mehr als eine Stufe über deinem besten besiegten Pokémon. Lockruf (starke Form, makelloser letzter Raid oder zwei Siege in Folge) holt eine Stufe über deinem Rang. Jeden Tag greifst du mit deinem Duelllevel an: Kampfwert aus Attributen und Ausrüstung, die Tageswertung als Form, dazu Fähigkeiten, Waffe, Rüstung, Relikte und der Trank des Tages. Abgerechnet wird um Mitternacht: Erreichst du seine Stärke, verliert es ein Siebtel seiner Lebenspunkte, je Duelllevel mehr oder weniger ≈ 1 % (höchstens das 1,5-Fache). ★2 ist 1½ Duelllevel schwächer als die Grundstärke, ★3 ½, ★5 1 stärker; nach einem Sieg steigt die Grundstärke um 1, nach einer Niederlage sinkt sie um 1 – wer wächst, macht mehr Schaden. Unter 40 % Tageswertung heilt es 5 %, und du verlierst eines von drei Leben. Jedes Pokémon hat eine Eigenheit. Sieg: Gold oder ab ★3 Fähigkeitspunkte (bis Dienstag gewählt) und eine Truhe (★2 selten, ★3 episch, ★4 legendär, ★5 mythisch). Danach wirfst du Pokébälle – einen plus je übrigem Leben und je übrigem Tag; gefangene Pokémon kommen in den Pokédex und können dich als Begleiter begleiten: Ist einer ihrer Typen sehr effektiv gegen den Boss, machst du jeden Tag +10 % Schaden (doppelt sehr effektiv +20 %). Bilder: 📷 im Bild oder im Pokédex – auch animierte GIFs bis 4,5 MB; sie bleiben nur auf diesem Gerät.</details>`;
  return `<section class="sheetcard" style="gap:8px;border-color:${PK_STAR_C[M.st]}"><div class="eyebrow">🐉 Raid ${raidStars(M.st)} · ${fmtDate(R.ws)} – ${fmtDate(dayAdd(R.ws, c.maxD - 1))}</div>${body}</section>`;
}
function raidHallLine() { const st = S && S.raid; if (!st) return ""; const cg = raidCaught(), old = Object.keys(st.won || {});
  if (!cg.length && !old.length) return "";
  return `<div class="small" style="margin:6px 0 0" data-act="raiddex" role="button">📕 Pokédex: <b>${cg.length}</b> gefangen${cg.length && cg.length <= 5 ? ` – ${cg.map(m => esc(m.n)).join(" · ")}` : ""} ›</div>`; }
/* Pokédex: Raster nach Sternen; unbekannte als ???, Mew erst, wenn es aufgetaucht ist. Antippen → Detailblatt mit Bild hochladen/entfernen. */
/* 3.223 (Pauls Wunsch, vorübergehend): „beim Bilder hinterlegen die Sicht sehen, wie wenn ich die Pokémon jeweils fangen könnte, um zu sehen, ob die Bilder passen“.
   UI.pkPreview (nicht gespeichert, endet beim Neuladen): Pokédex und Detailblatt zeigen alle Pokémon samt Mew als gefangen. raidMonPreview(id): eine Seite mit
   Raid-Bild im Kampf, Fang-Ergebnis, Pokédex-Kachel und Begleiter-Zeile. */
const raidDexView = () => { const dex = raidState().dex; if (!UI.pkPreview) return dex; const v = {}; for (const m of RAID_MON) v[m.id] = Object.assign({ seen: 1, caught: Date.now() }, dex[m.id] || {}, { caught: (dex[m.id] && dex[m.id].caught) || Date.now() }); return v; };
function raidMonPreview(id) {
  const M = raidMon(id); if (!M) return; const P = RAID.star[M.st], hp0 = M.hp || 100;
  openSheet(`${sheetHead("Vorschau", `${M.n} · nur zum Ansehen`)}
    <div class="eyebrow">Im Raid</div>${raidHero(M, { req: 55.5, hp: hp0 * 0.64, hp0, lives: 2, tag: "Tag 4 von 7" })}
    <div class="eyebrow" style="margin-top:6px">Vor dem Raid</div>${raidHero(M, { preview: false, tag: "erscheint am Montag" })}
    <div class="eyebrow" style="margin-top:6px">Gefangen</div>
    <div style="display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--line);border-radius:12px"><span style="font-size:28px" class="rd-ball">🔴</span><div class="small rd-reveal" style="flex:1;min-width:0">5 Pokébälle · Fangchance ${Math.round((1 - Math.pow(1 - P.ball, 5)) * 100)} %<br><b style="color:var(--ok)">✅ ${esc(M.n)} gefangen!</b> Es wartet im Pokédex und kann dich begleiten.</div></div>
    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px"><div class="rd-tile">${monAvatar(id, 58)}<b class="small">${esc(M.n)}</b><span class="small" style="color:var(--ok)">✅ gefangen</span></div><div class="rd-tile" style="opacity:.6"><span style="width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:var(--line);overflow:hidden">${monImg(id) ? `<img src="${monImg(id)}" alt="" style="width:88%;height:88%;object-fit:contain;filter:brightness(0) invert(.6) opacity(.85)">` : "?"}</span><b class="small">???</b><span class="small muted">Silhouette</span></div><div class="rd-tile">${monAvatar(id, 30)}<b class="small">Begleiter</b><span class="small muted">klein</span></div></div>
    ${monImg(id) ? "" : `<div class="small muted">Noch kein Bild – die App zeigt das Typ-Abzeichen.</div>`}
    <div class="btnrow"><label class="btn" style="flex:1;text-align:center">📷 Bild wählen<input type="file" accept="image/*" data-pkimg="${id}" data-ctx="prev" style="display:none"></label><button class="btn" data-act="raidimgs" style="flex:1">‹ Bilder</button></div>`, { kind: "raidprev", id });
}
function raidDex() {
  const dex = raidDexView(), all = RAID_MON.filter(m => !m.secret || (dex[m.id] && dex[m.id].seen)), n = RAID_MON.filter(m => !m.secret).length;
  const tile = m => { const d = dex[m.id] || {}, known = d.seen || d.caught;
    return known ? `<button type="button" class="rd-tile" data-act="raidmon" data-id="${m.id}">${monAvatar(m.id, 58)}<b class="small" style="line-height:1.15">${esc(m.n)}</b><span class="small" style="color:${d.caught ? "var(--ok)" : "var(--muted)"}">${d.caught ? "✅ gefangen" : "gesehen"}</span></button>`
      : `<div class="rd-tile" style="opacity:.6"><span style="width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:var(--line);font-size:22px;overflow:hidden">${monImg(m.id) && !m.secret ? `<img src="${monImg(m.id)}" alt="" style="width:88%;height:88%;object-fit:contain;filter:brightness(0) invert(.6) opacity(.85)">` : "?"}</span><b class="small">???</b><span class="small muted">${raidStars(m.st)}</span></div>`; };
  openSheet(`${sheetHead("Pokédex", UI.pkPreview ? "Vorschau – alle wie gefangen" : `${raidCaught().length} von ${n} gefangen`)}
    ${UI.pkPreview ? `<div class="small" style="padding:7px 10px;border-radius:10px;border:1px dashed var(--gold)">👁 <b>Bilder-Vorschau:</b> So sieht dein Pokédex aus, wenn alle gefangen sind – nur zum Ansehen, es wird nichts gespeichert. <button type="button" class="link small" data-act="pkpreview">Vorschau beenden</button></div>` : ""}
    <div class="btnrow"><button type="button" class="btn" data-act="raidstages" style="flex:1">🪜 Raid-Stufen</button><button type="button" class="btn" data-act="raidimgs" style="flex:1">🖼 Bilder hinterlegen</button></div>
    ${[2, 3, 4, 5].map(s => `<div style="display:grid;gap:6px"><b class="small" style="color:${PK_STAR_C[s]}">${raidStars(s)} ${s === 2 ? "Kampferprobte Pokémon" : s === 3 ? "Starke Pokémon und Starter" : s === 4 ? "Legendäre Vögel und Hunde, Pseudo-Legendäre" : "Legendäre"}</b><div class="rd-dex">${all.filter(m => m.st === s).map(tile).join("")}</div></div>`).join("")}
    <div class="small muted">Noch nicht begegnete Pokémon mit Bild erscheinen als Silhouette. Bilder bleiben nur auf diesem Gerät und sind nicht im Backup.</div>
    <div class="btnrow"><button class="btn" data-act="close" style="flex:1">Schließen</button></div>`, { kind: "raiddex" });
}
function raidMonSheet(id) {
  const M = raidMon(id); if (!M) return; const d = raidDexView()[id] || {};
  openSheet(`${sheetHead(M.n, `${raidStars(M.st)} · ${d.caught ? `gefangen am ${fmtDate(d.caught)}` : "gesehen"}`)}
    ${raidHero(M, { tag: d.caught ? "im Pokédex" : "noch nicht gefangen" })}
    <div class="small"><b>${esc(M.tr)}:</b> <span class="muted">${esc(M.tx)}</span></div>
    <div class="small"><b>Schwach gegen:</b> <span class="muted">${monWeakTx(M)}</span></div>
    ${d.won ? `<div class="small muted">Besiegt: ${d.won}×</div>` : ""}
    <div class="btnrow"><label class="btn" style="flex:1;text-align:center">📷 Bild wählen<input type="file" accept="image/*" data-pkimg="${id}" data-ctx="mon" style="display:none"></label>${monImg(id) ? `<button type="button" class="btn" data-act="raidimgdel" data-id="${id}">Entfernen</button>` : ""}</div>
    <div class="small muted">PNG mit transparentem Hintergrund oder ein GIF wirken am besten. Animierte GIFs bis 4,5 MB bleiben animiert.</div>
    <div class="btnrow"><button class="btn" data-act="raiddex" style="flex:1">‹ Pokédex</button><button class="btn" data-act="close" style="flex:1">Schließen</button></div>`, { kind: "raidmon", id });
}
/* Bild aus Datei: animierte GIF/WebP/APNG bis 4,5 MB unverändert, sonst Standbild bis 256 px (PNG mit Transparenz) */
function monImgData(file) {
  return new Promise(res => { const anim = /image\/(gif|webp|apng)/.test(file.type);
    if (anim && file.size <= PK_MAX) return res({ blob: file });
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { URL.revokeObjectURL(u);
      const k = Math.min(1, 256 / Math.max(im.width, im.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k));
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      c.toBlob(b => res(b ? { blob: b, still: anim } : null), /png|gif|webp/.test(file.type) ? "image/png" : "image/jpeg", 0.85); };
    im.onerror = () => { URL.revokeObjectURL(u); res(null); }; im.src = u; });
}
async function readMonImg(file, id, ctx) {
  const d = await monImgData(file); if (!d) return toast("Dieses Bildformat kann der Browser nicht lesen. Versuche PNG, JPG oder GIF.");
  const ok = await PKDB.put(id, d.blob); render(); if (ctx === "mon") raidMonSheet(id); else if (ctx === "imgs") raidImgSheet(); else if (ctx === "prev") raidMonPreview(id);
  toast(!ok ? "Bild nur bis zum Neuladen gespeichert" : d.still ? "Das GIF ist größer als 4,5 MB – als Standbild gespeichert." : "Bild gespeichert");
}
/* 3.217 (Pauls Wunsch „für die anderen Pokémon auch GIFs hochladen“): alle Pokémon in einer Liste, dazu mehrere Dateien auf einmal –
   zugeordnet über den Dateinamen: deutscher oder englischer Name oder Nummer im Pokédex (z. B. „glurak.gif“, „charizard.gif“, „006.gif“) */
const PK_NO = { glurak: [6, "charizard"], turtok: [9, "blastoise"], bisaflor: [3, "venusaur"], gengar: [94, "gengar"], garados: [130, "gyarados"], machomei: [68, "machamp"],
  relaxo: [143, "snorlax"], simsala: [65, "alakazam"], arktos: [144, "articuno"], zapdos: [145, "zapdos"], lavados: [146, "moltres"], raikou: [243, "raikou"], entei: [244, "entei"],
  suicune: [245, "suicune"], dragoran: [149, "dragonite"], despotar: [248, "tyranitar"], mewtu: [150, "mewtwo"], lugia: [249, "lugia"], hooh: [250, "hooh"], kyogre: [382, "kyogre"],
  groudon: [383, "groudon"], rayquaza: [384, "rayquaza"], regirock: [377, "regirock"], regice: [378, "regice"], registeel: [379, "registeel"], 
  deoxys: [386, "deoxys"], mew: [151, "mew"], metagross: [376, "metagross"], brutalanda: [373, "salamence"], lapras: [131, "lapras"], arkani: [59, "arcanine"],
  tornupto: [157, "typhlosion"], impergator: [160, "feraligatr"], meganie: [154, "meganium"], gewaldro: [254, "sceptile"], lohgock: [257, "blaziken"], sumpex: [260, "swampert"],
  quappo: [62, "poliwrath"], nachtara: [197, "umbreon"], psiana: [196, "espeon"], aquana: [134, "vaporeon"], blitza: [135, "jolteon"], flamara: [136, "flareon"],
  scherox: [212, "scizor"], skaraborn: [214, "heracross"], rizeros: [112, "rhydon"], tohaido: [319, "sharpedo"] };
const pkNorm = x => String(x).toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
function pkMatch(fname) {
  const b = pkNorm(fname.replace(/\.[^.]+$/, "")), num = (b.match(/^0*(\d{1,3})(?!\d)/) || [])[1]; let best = null, bl = 0;
  for (const m of RAID_MON) { const L = PK_NO[m.id] || [];
    if (num && L.filter(x => typeof x === "number").includes(+num)) return m.id;
    for (const k of [m.id, m.n, ...L.filter(x => typeof x === "string")].map(pkNorm)) if (k && b.includes(k) && k.length > bl) { best = m.id; bl = k.length; } }
  return best;
}
async function raidImgBulk(files) {
  let ok = 0; const miss = [], still = [];
  for (const f of files) { const id = pkMatch(f.name); if (!id) { miss.push(f.name); continue; } const d = await monImgData(f); if (!d) { miss.push(f.name); continue; }
    await PKDB.put(id, d.blob); ok++; if (d.still) still.push(raidMon(id).n); }
  render(); raidImgSheet();
  toast(`${ok} ${ok === 1 ? "Bild" : "Bilder"} gespeichert${still.length ? ` · als Standbild (über 4,5 MB): ${esc(still.join(", "))}` : ""}${miss.length ? `<br>Nicht zugeordnet: ${esc(miss.join(", "))} – benenne die Datei nach dem Pokémon (z. B. glurak.gif) oder lade sie einzeln hoch.` : ""}`);
}
function raidImgSheet() {
  const n = RAID_MON.filter(m => monImg(m.id)).length;
  openSheet(`${sheetHead("Bilder hinterlegen", `${n} von ${RAID_MON.length} mit Bild`)}
    <div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">Mehrere auf einmal</b><span class="small muted">Wähle mehrere Dateien – die App ordnet sie über den Dateinamen zu: deutscher oder englischer Name oder Pokédex-Nummer, z. B. <b>glurak.gif</b>, <b>charizard.gif</b> oder <b>006.gif</b>.</span>
      <label class="btn" style="text-align:center">🖼 Dateien wählen<input type="file" accept="image/*" multiple data-pkbulk="1" style="display:none"></label></div>
    <div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">👁 Vorschau (vorübergehend)</b><span class="small muted">Sieh dir an, wie deine Bilder wirken, wenn du die Pokémon gefangen hast – im Raid, im Pokédex und als Begleiter. Es wird nichts gespeichert. 👁 neben einem Pokémon zeigt alle Ansichten für dieses.</span>
      <button type="button" class="btn" data-act="pkpreview">${UI.pkPreview ? "Pokédex-Vorschau beenden" : "Pokédex wie nach dem Fangen ansehen"}</button></div>
    ${[2, 3, 4, 5].map(st => `<div style="display:grid;gap:0"><b class="small" style="color:${PK_STAR_C[st]};margin:6px 0 2px">${raidStars(st)}</b>${RAID_MON.filter(m => m.st === st).map(m => `<div style="display:flex;align-items:center;gap:10px;padding:5px 0;border-top:1px solid var(--line)">${monAvatar(m.id, 40)}<div style="flex:1;min-width:0"><b class="small">${esc(m.n)}</b>${m.secret ? ` <span class="small muted">(geheim)</span>` : ""}<div class="small muted">#${String(PK_NO[m.id][0]).padStart(3, "0")} · ${monImg(m.id) ? (monAnim(m.id) ? "animiert" : "Standbild") : "kein Bild"}</div></div>
      <button type="button" class="btn" style="width:auto;padding:7px 10px;font-size:13px" data-act="raidmonprev" data-id="${m.id}" aria-label="Vorschau">👁</button><label class="btn" style="width:auto;padding:7px 12px;font-size:13px">📷<input type="file" accept="image/*" data-pkimg="${m.id}" data-ctx="imgs" style="display:none"></label>${monImg(m.id) ? `<button type="button" class="btn" style="width:auto;padding:7px 10px;font-size:13px" data-act="raidimgdel" data-id="${m.id}" data-ctx="imgs" aria-label="Bild entfernen">✕</button>` : ""}</div>`).join("")}</div>`).join("")}
    <div class="small muted">Animierte GIFs bis 4,5 MB bleiben animiert. Bleibt ein GIF aus der Fotos-App starr, wähle es über „Dateien“. Bilder bleiben nur auf diesem Gerät und sind nicht im Backup.</div>
    <div class="btnrow"><button class="btn" data-act="raiddex" style="flex:1">‹ Pokédex</button><button class="btn" data-act="close" style="flex:1">Schließen</button></div>`, { kind: "raidimgs" });
}
/* 3.220: Raid-Stufen – was ist freigeschaltet, was fehlt noch, Lockruf */
function raidStages() {
  const now = Date.now(), st = raidState(), sg = raidStage(0, raidRefNow(now), now), dl = (() => { try { return archRef(now); } catch (e) { return null; } })(), rk = RANG_TX[sg.ri];
  const ok = b => b ? `<b style="color:var(--ok)">✓</b>` : `<span class="muted">✗</span>`, rkN = i => RANG_TX[i][0];
  const row = s => { const rankOk = sg.ri >= s, rankLock = sg.ri >= s - 1, ladOk = (st.best || 1) >= s - 1, open = ladOk && rankOk, lockOpen = ladOk && !rankOk && rankLock;
    const tx = s === 2 ? `ab ${rkN(2)} ${ok(sg.ri >= 2)}${sg.ri < 2 ? ` · mit Lockruf ab ${rkN(1)}` : ""}` : `★${s - 1} besiegt ${ok(ladOk)} · ${rkN(s)} ${ok(rankOk)}${!rankOk ? ` oder ${rkN(s - 1)} + Lockruf ${ok(rankLock && sg.lock.on)}` : ""}`;
    return `<div style="display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid var(--line)"><b style="color:${PK_STAR_C[s]};min-width:62px">${raidStars(s)}</b><div class="small" style="flex:1;min-width:0">${tx}</div><span class="small" style="white-space:nowrap;${open ? "color:var(--ok)" : lockOpen && sg.lock.on ? `color:${PK_STAR_C[s]}` : ""}">${open ? "offen" : lockOpen && sg.lock.on ? "✨ Lockruf" : "zu"}</span></div>`; };
  openSheet(`${sheetHead("Raid-Stufen", `freigeschaltet bis ${raidStars(Math.max(2, sg.base))}`)}
    <div class="sheetcard" style="gap:4px"><span class="small">Dein Rang: <b style="color:${rk[1]}">${rk[0]}</b>${dl != null ? ` · Duelllevel ${fmt1(dl)}` : ""} → bis ${sg.rankCap >= 2 ? raidStars(sg.rankCap) : "noch keine Sterne"}</span>
      <span class="small">Bestes besiegtes Pokémon: ${st.best ? `<b>${raidStars(st.best)}</b>` : "noch keins"} → bis ${raidStars(sg.ladder)}</span>
      <span class="small muted">Eine Stufe gibt es erst, wenn du ein Pokémon der Stufe darunter besiegt hast – und dein Rang sie trägt.</span></div>
    <div class="sheetcard" style="gap:0">${[2, 3, 4, 5].map(row).join("")}</div>
    <div class="sheetcard" style="gap:4px"><b class="small" style="color:var(--ink)">✨ Lockruf – eine Stufe über deinem Rang</b>
      <span class="small">Starke Form: Ø-Tageswertung der letzten 28 Tage <b class="num">${fmt(sg.ref * 100)} %</b> (ab ${fmt(RAID.lockForm * 100)} %) ${ok(sg.lock.form)}</span>
      <span class="small">Makelloser letzter Raid (kein Leben verloren) ${ok(sg.lock.clean)}</span>
      <span class="small">Zwei Raid-Siege in Folge ${ok(sg.lock.streak)}</span>
      <span class="small muted">Eine Bedingung reicht. Erlaubt die Leiter die Stufe, kommt mit Lockruf garantiert ein Pokémon dieser Stufe. ${sg.lockUp ? `<b style="color:var(--ink)">Stand jetzt aktiv: ${raidStars(sg.up)}.</b>` : sg.lock.on ? "Stand jetzt aktiv – aber erst die Stufe darunter besiegen." : ""}</span></div>
    <div class="small muted">Ohne Lockruf wechseln die Sterne von Raid zu Raid (bis zur freigeschalteten Stufe). Festgelegt wird am Montag der Raid-Woche.</div>
    <div class="btnrow"><button class="btn" data-act="raiddex" style="flex:1">📕 Pokédex</button><button class="btn" data-act="close" style="flex:1">Schließen</button></div>`, { kind: "raidstages" });
}
/* Begleiter wählen (bis Dienstag 23:59) */
function raidBuddySheet() {
  const R = raidState().cur; if (!R || R.res) return; const M = raidMon(R.id), L = raidCaught().filter(m => m.id !== M.id).map(m => [m, raidBuddyEff(m.id, M)]).sort((a, b) => b[1] - a[1]);
  openSheet(`${sheetHead("Begleiter", `gegen ${M.n}`)}
    <div class="small muted">${esc(M.n)} ist schwach gegen ${monWeakTx(M)}.${M.noBuddy ? " Rayquaza hebt den Begleiter auf." : ""}</div>
    ${L.map(([m, e]) => `<button type="button" class="sheetcard" data-act="raidbuddyset" data-id="${m.id}" style="flex-direction:row;align-items:center;gap:10px;text-align:left;${R.buddy === m.id ? "border-color:var(--gold)" : ""}">${monAvatar(m.id, 40)}<div style="flex:1;min-width:0"><b>${R.buddy === m.id ? "✓ " : ""}${esc(m.n)}</b><div style="margin:2px 0">${monTypes(m)}</div><div class="small ${e ? "" : "muted"}" style="${e ? "color:var(--ok)" : ""}">${e ? `${e >= 0.2 ? "doppelt " : ""}sehr effektiv: +${fmt(e * 100)} % Schaden jeden Tag` : "kein Typvorteil"}</div></div></button>`).join("")}
    <div class="btnrow"><button class="btn" data-act="raidbuddyset" data-id="" style="flex:1">Ohne Begleiter</button><button class="btn" data-act="close" style="flex:1">Schließen</button></div>`, { kind: "raidbuddy" });
}
/* 3.205/3.209 (Pauls Wunsch „sehen, was ich verbessern muss“): Boss antippen – dein Angriff heute, die größten Hebel (Tageswertung, Tränke), langfristig das Duelllevel */
function raidInfo() {
  const st = raidState(), R = st.cur; if (!R) return; const now = Date.now(), c = raidCalc(R, now), M = c.M, nm = M.n;
  const d0 = dayStart(now), sc = tourScoreBase(d0, now), s = tourSOf(sc), dl0 = raidDayDL(s, now, c.pf), dmg = s2 => c.dmgAt(raidDayDL(s2, now, c.pf), s2), dm0 = dmg(s);
  const parts = [["g", "Tagesziele", TOUR.w.g], ["tr", "Training (letzte 7 Tage)", TOUR.w.tr], ["ha", "Haus", TOUR.w.ha]];
  if (sc.wm === "work" || sc.wm === "opt") parts.push(["wk", "Softwareanalyse", typeof DEV !== "undefined" ? DEV.w : 0]);
  const rows = parts.map(([k, n, w]) => { const s2 = tourSOf(Object.assign({}, sc, { [k]: 1 })); return { k, n, w, v: sc[k] || 0, gain: s2 - s, dm: dmg(s2) - dm0 }; });
  const best = rows.filter(x => x.gain > 0.005).sort((a, b) => b.dm - a.dm || b.gain - a.gain);
  const trTip = (() => { const it = typeof healthItem === "function" ? healthItem("ghTraini") : null, N = S.nodes.ghTraini; if (!it || !N || sc.tr >= 0.999) return ""; const miss = 1 - trainCov(N, now).cov; return ` – noch ${Math.max(1, Math.ceil(miss * it.parts[0].dose))} harte Sätze oder ${Math.max(1, Math.ceil(miss * it.parts[1].dose))} min Zone 2`; })();
  /* Tränke: was sie heute an Duelllevel und Schaden brächten */
  let pots = ""; if (!c.pf) pots = `<span class="small muted">Tränke wirken bei ${esc(nm)} nicht.</span>`;
  else if (!raidPot(d0)) { const L = []; for (const d of POTIONS) { if (d.ko) continue; const v = raidDayDL(s, now, c.pf, d); if (v - dl0 >= 0.05) L.push(`${esc(d.name)} +${fmt1(v - dl0)} Duelllevel → +${fmt1(Math.max(0, c.dmgAt(v, s) - dm0))} %`); }
    pots = L.length ? `<span class="small">Mit Trank heute${c.pf < 1 ? " (wirkt nur halb)" : ""}: ${L.join(" · ")}</span>` : ""; }
  const leftD = c.today ? c.maxD - c.today.i : 0, needDl = leftD ? c.req - RAID.band + RAID.band * Math.max(0, c.hp) / leftD / (100 / 7) / (1 + c.bud) : 0;
  openSheet(`${sheetHead("Raid", `${esc(nm)} · ${fmtDate(R.ws)} – ${fmtDate(dayAdd(R.ws, c.maxD - 1))}`)}
    <div style="display:flex;align-items:center;gap:10px">${monAvatar(R.id, 56)}<div style="flex:1;min-width:0"><b>${esc(nm)}</b> <span class="small" style="color:${PK_STAR_C[M.st]}">${raidStars(M.st)}</span> · ${fmt(Math.max(0, c.hp))} % · ${"❤️".repeat(Math.max(0, c.lives))}<div style="margin:2px 0">${monTypes(M)}</div><div class="small muted">Stärke Duelllevel ${fmt1(c.req)} · ${esc(M.tr)}: ${esc(M.tx)}</div><div class="small muted">Schwach gegen: ${monWeakTx(M)}${c.bud ? ` · Begleiter +${fmt(c.bud * 100)} % Schaden` : ""}</div></div></div>
    <div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">Dein Angriff heute: Duelllevel ${fmt1(dl0)} → ${dm0 > 0 ? `−${fmt(dm0)} %` : "kein Schaden"}</b>
      <span class="small muted">Tageswertung bisher ${fmt(s * 100)} % als Form, dazu Fähigkeiten, Waffe, Rüstung und Relikte.</span>
      ${rows.map(x => `<span class="small" style="display:flex;justify-content:space-between;gap:8px"><span>${esc(x.n)} <span class="muted">(${fmt((x.k === "wk" ? x.w : x.w * (sc.wm === "work" && typeof DEV !== "undefined" ? 1 - DEV.w : 1)) * 100)} % der Wertung)</span></span><b class="num">${fmt(x.v * 100)} %</b></span>`).join("")}
      ${sc.b ? `<span class="small" style="display:flex;justify-content:space-between"><span>Rekorde und Bestätigungen</span><b class="num">+${fmt(sc.b * 100)} %</b></span>` : ""}</div>
    <div class="sheetcard" style="gap:6px"><b class="small" style="color:var(--ink)">Größte Hebel heute</b>
      ${best.length ? best.slice(0, 3).map(x => `<span class="small">${esc(x.n)} auf 100 %${x.k === "tr" ? trTip : ""}: Tageswertung +${fmt(x.gain * 100)} → Schaden +${fmt1(x.dm)} %</span>`).join("") : `<span class="small">Tageswertung voll – mehr geht heute nur über einen Rekord, eine Bestätigung oder einen Trank.</span>`}
      ${pots}
      ${leftD ? `<span class="small muted">Für die restlichen ${leftD} Tage (mit heute) brauchst du im Schnitt Duelllevel <b class="num" style="color:var(--ink)">${fmt1(needDl)}</b>${needDl > c.req + RAID.band * (RAID.maxDay - 1) ? " – das reicht selbst mit Höchstschaden nicht mehr" : ""} (ohne Eigenheiten gerechnet).</span>` : ""}</div>
    <div class="sheetcard small" style="gap:4px"><b style="color:var(--ink)">Langfristig</b><span class="muted">Jeder Punkt Duelllevel bringt ≈ ${fmt1(100 / 7 / RAID.band)} % Schaden am Tag. Level, Fähigkeiten, Waffe, Rüstung und Relikte heben dein Duelllevel dauerhaft – die Grundstärke steigt nach einem Sieg nur um ${RAID.win}.</span></div>
    <div class="btnrow"><button class="btn" data-act="close" style="flex:1">Schließen</button></div>`, { kind: "raid" });
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return; const a = b.dataset.act;
  if (a === "raidinfo") raidInfo();
  else if (a === "raiddex") raidDex();
  else if (a === "raidmon") raidMonSheet(b.dataset.id);
  else if (a === "raidimgdel") { const id = b.dataset.id, cx = b.dataset.ctx; PKDB.put(id, null).then(() => { render(); if (cx === "imgs") raidImgSheet(); else raidMonSheet(id); toast("Bild entfernt"); }); }
  else if (a === "raidimgs") raidImgSheet();
  else if (a === "raidstages") raidStages();
  else if (a === "raidmonprev") raidMonPreview(b.dataset.id);
  else if (a === "pkpreview") { UI.pkPreview = !UI.pkPreview; if (UI.pkPreview) raidDex(); else raidImgSheet(); }
  else if (a === "raidbuddy") raidBuddySheet();
  else if (a === "raidbuddyset") { const st = raidState(), R = st.cur; if (!R || R.res || Date.now() > raidPickEnd(R)) return; const id = b.dataset.id || null;
    R.buddy = id; st.buddy = id; touch(); saveState(); closeSheet(); render(); toast(id ? `🤝 ${raidMon(id).n} begleitet dich` : "Ohne Begleiter"); }
  else if (a === "raidprize") { const st = raidState(), R = st.cur; if (!R || R.res || Date.now() > raidPickEnd(R)) return;
    const v = b.dataset.v === "sk" ? "sk" : "gold"; if ((R.prize || "gold") === v) return; R.prize = v; st.prize = v; touch(); saveState(); render(); toast(v === "sk" ? "✨ Hauptpreis: Fähigkeitspunkte" : "💰 Hauptpreis: Gold"); }
});
document.addEventListener("change", ev => { const ds = ev.target.dataset || {}; if (ds.pkbulk && ev.target.files.length) return raidImgBulk([...ev.target.files]);
  if (ds.pkimg && ev.target.files[0]) readMonImg(ev.target.files[0], ds.pkimg, ds.ctx); });

/* 3.221: Kurzübersicht für Erledigen (Tab „Arena“) – führt den Tick aus */
function raidTeaser(now = Date.now()) {
  if (!S || !S.createdAt) return null; raidTick(now); const st = raidState(), R = st.cur, ws = weekStart(now);
  if (R) { const M = raidMon(R.id); if (!M) return null;
    if (R.res) return now - R.res.t < 3 * DAY || R.ws === ws ? { tx: `${M.n} ${R.res.win ? (R.res.caught ? "besiegt und gefangen" : "besiegt") : "entkommen"}` } : null;
    const c = raidCalc(R, now), t = c.today;
    return { tx: `${M.n} ${raidStars(M.st)} · noch ${fmt(Math.max(0, c.hp))} %${t ? ` · heute ${t.dm > 0 ? `−${fmt(t.dm)} %` : "kein Schaden"}${t.ll ? " · Leben in Gefahr" : ""}` : ""}`, todo: !!(t && t.ll) }; }
  const nx = dayAdd(ws, 7), i = raidIdx(nx); if (i == null) return null; const sg = raidStage(i, raidRefNow(now), now); if (!sg.star) return null;
  const M = raidPick(sg.star); return { tx: `ab Montag: ${M.secret ? "ein geheimnisvolles Pokémon" : M.n} ${raidStars(M.st)}${sg.lockUp ? " · ✨ Lockruf" : ""}` };
}
