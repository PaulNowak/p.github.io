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
   - Pokémon sind geschützte Figuren: Die App zeigt Namen und Typ-Abzeichen; eigene Bilder bleiben auf dem Gerät (KEY_RIVALS, Schlüssel „pk:<id>“). */
const RAID = { every: 4, lives: 3, bad: 0.4, heal: 5, band: 15, maxDay: 1.5, lifeGold: 0.5, ref: 28, over: 0.06, win: 1, lose: 1, pattern: [3, 4, 3, 5], mewAt: 15,
  star: { 3: { off: -0.5, chest: 3, gold: 2, sk: [0, 1], ball: 0.4 }, 4: { off: 0, chest: 4, gold: 3, sk: [1, 2], ball: 0.25 }, 5: { off: 1, chest: 5, gold: 4, sk: [2, 3], ball: 0.15 } } };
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
  { id: "latias", n: "Latias & Latios", ty: ["Drache", "Psycho"], st: 5, tr: "Seelentau", tx: "Zwei Lebensbalken nacheinander, je 60 %. Fällt Latias, heilt Latios einmal 15 %.", hp: 120, duo: true },
  { id: "deoxys", n: "Deoxys", ty: ["Psycho"], st: 5, tr: "Formwandel", tx: "Montag und Donnerstag Verteidigungsform (×0,6 Schaden), Dienstag und Freitag Angriffsform (×1,4, aber schwache Tage heilen ihn doppelt).", m: c => [0.6, 1.4, 1, 0.6, 1.4, 1, 1][c.i], heal: c => c.s < c.bad ? (c.i === 1 || c.i === 4 ? 10 : 5) : 0 },
  { id: "mew", n: "Mew", ty: ["Psycho"], st: 5, secret: true, tr: "Verwandlung", tx: "Mew verwandelt sich in dich: Ab Dienstag ist seine Stärke dein Duelllevel vom Vortag, mindestens die ★5-Stärke.", mew: true }
];
const raidMon = id => RAID_MON.find(m => m.id === id) || null;
const raidStars = n => "★".repeat(n);
const PK_STAR_C = { 3: "#A98BFF", 4: "#F2A93B", 5: "#FF4F7B" };
const raidIdx = ws => { const f = RAID_FIRST(), k = Math.round((ws - f) / (7 * DAY)); return k >= 0 && k % RAID.every === 0 ? k / RAID.every : null; };
function raidState() { if (!S.raid) S.raid = { cur: null, hist: [], won: {} }; if (!S.raid.dex) S.raid.dex = {}; return S.raid; }
const raidCaught = () => RAID_MON.filter(m => ((S && S.raid && S.raid.dex) || {})[m.id]?.caught);
/* Welches Pokémon kommt im Raid Nr. k? Sterne nach RAID.pattern; innerhalb der Sterne der Reihe nach, noch nicht gefangene zuerst – wer entkommt, kommt später wieder */
function raidPick(k) {
  const dex = raidState().dex, star = RAID.pattern[k % RAID.pattern.length];
  if (star === 5 && raidCaught().length >= RAID.mewAt && !(dex.mew && dex.mew.seen)) return raidMon("mew");
  const L = RAID_MON.filter(m => m.st === star && !m.secret); let n = 0; for (let j = 0; j < k; j++) if (RAID.pattern[j % RAID.pattern.length] === star) n++;
  for (let a = 0; a < L.length; a++) { const m = L[(n + a) % L.length]; if (!(dex[m.id] && dex[m.id].caught)) return m; }
  return L[n % L.length];
}
/* Begleiter: +10 % Schaden, wenn einer seiner Typen sehr effektiv ist, +20 % bei doppelter Schwäche */
function raidBuddyEff(bid, M) { const b = raidMon(bid); if (!b || !M || M.noBuddy) return 0; const e = Math.max(...b.ty.map(t => pkEff(t, M.ty))); return e >= 4 ? 0.2 : e >= 2 ? 0.1 : 0; }
function monAvatar(id, size = 44) {
  const M = raidMon(id); if (!M) return ""; const E = (typeof rivalEditLoad === "function" ? rivalEditLoad()["pk:" + id] : null) || {}, c = PK_STAR_C[M.st], t1 = PK_T[M.ty[0]], t2 = PK_T[M.ty[1] || M.ty[0]];
  return E.img ? `<img src="${E.img}" alt="" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;border:2px solid ${c};flex:none">`
    : `<span aria-hidden="true" style="width:${size}px;height:${size}px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:${Math.round(size * 0.44)}px;background:linear-gradient(135deg,${t1[1]},${t2[1]});border:2px solid ${c}">${t1[0]}</span>`;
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
  const step = (St, i, s, dl, prevDl) => { const req = reqOf(i, prevDl), c = { i, s, dl, req, hp: St.hp / hp0, prevS: St.prevS, bad };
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
  if (!st.cur && idx != null) { const ref = raidRef(ws), B0 = r1(st.lvl != null ? st.lvl : raidStartB(ref, now)), M = raidPick(idx), dx = st.dex[M.id] = st.dex[M.id] || {};
    dx.seen = (dx.seen || 0) + 1; const bud = st.buddy && st.dex[st.buddy] && st.dex[st.buddy].caught ? st.buddy : null;
    st.cur = { ws, idx, id: M.id, star: M.st, ref: Math.round(ref * 1000) / 1000, B0, B: r1(B0 + RAID.star[M.st].off), dl: {}, buddy: bud, prize: st.prize === "sk" ? "sk" : "gold" }; touch(); }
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
    if (R.prize === "sk") { const n = raidSkN(R, c.lives); R.res.sk = n; if (n) st.skp = (st.skp || 0) + n; R.res.g = 0; }
    else { e.g = goldCfg().on ? Math.round(D * (P.gold + RAID.lifeGold * c.lives)) : 0; R.res.g = e.g; }
    const balls = 1 + Math.max(0, c.lives) + Math.max(0, c.maxD - 1 - di), cp = 1 - Math.pow(1 - P.ball, balls), caught = tourHash("raidcatch", R.ws, M.id) < cp;
    Object.assign(R.res, { balls, cp: Math.round(cp * 1000) / 1000, caught });
    const dx = st.dex[M.id] = st.dex[M.id] || {}; dx.won = (dx.won || 0) + 1; if (caught && !dx.caught) dx.caught = t;
    e.name = `Raid: ${nm} besiegt am ${WD[di]} · ${c.lives} Leben übrig${R.res.sk ? ` · +${raidSkTx(R.res.sk)}` : ""} · ${caught ? "gefangen" : "beim Fangen entkommen"} (${balls} Pokébälle)`;
    addChest(S, P.chest, `Raid: ${nm} besiegt`);
  } else e.name = `Raid: ${nm} ${c.fled ? "ist weitergezogen" : c.lives > 0 && M.gone ? M.gone : "ist entkommen"} (noch ${fmt(c.hp)} % Lebenspunkte${c.lives <= 0 ? ", keine Leben mehr" : ""})`;
  const mk = monthKey(e.t); (LOGS[mk] = LOGS[mk] || []).push(e); saveLog(mk); touch();
  setTimeout(() => toast(win ? `🐉 <b>${esc(nm)} besiegt!</b>${e.g ? ` +${fmt(e.g)} Gold ·` : ""}${R.res.sk ? ` ✨ +${raidSkTx(R.res.sk)} ·` : ""} ${CHEST_TIERS[P.chest].name}<br>🔴 ${R.res.balls} Pokébälle (${Math.round(R.res.cp * 100)} %) → ${R.res.caught ? `<b>${esc(nm)} gefangen!</b>` : "entkommen – es kommt später wieder"}` : `🐉 ${esc(e.name.replace(/^Raid: /, ""))}. Der nächste Boss ist ${RAID.lose} Duelllevel schwächer.`), 1200);
}
function raidCardHtml() {
  if (!S || !S.createdAt) return ""; let st;
  try { raidTick(); st = raidState(); } catch (e) { console.error(e); return ""; }
  const now = Date.now(), ws = weekStart(now), R = st.cur, dexL = `<button type="button" class="link small" style="text-align:left" data-act="raiddex">📕 Pokédex · ${raidCaught().length} gefangen ›</button>`;
  if (!R) {   // Vorschau in der Woche davor
    const nx = dayAdd(ws, 7), i = raidIdx(nx); if (i == null) return ""; const M = raidPick(i);
    return `<section class="sheetcard" style="gap:6px"><div class="eyebrow">🐉 Raid ab Montag ${fmtDate(nx)}</div><div style="display:flex;align-items:center;gap:10px">${monAvatar(M.id, 48)}<div style="flex:1;min-width:0"><b>${M.secret ? "Ein geheimnisvolles Pokémon" : esc(M.n)}</b> <span class="small" style="color:${PK_STAR_C[M.st]}">${raidStars(M.st)}</span>${M.secret ? "" : `<div style="margin:2px 0">${monTypes(M)}</div><div class="small muted">${esc(M.tr)}: ${esc(M.tx)}</div>`}</div></div><div class="small muted">Eine Woche lang greifst du jeden Tag mit deinem Duelllevel an – Level, Fähigkeiten, Ausrüstung, Relikte und die Form des Tages. Ab Montag wählst du Hauptpreis und Begleiter.</div>${dexL}</section>`;
  }
  const c = raidCalc(R, now), M = c.M, nm = M.n, pct = Math.max(0, c.hp) / c.hp0, P = RAID.star[M.st];
  const hearts = "❤️".repeat(Math.max(0, c.lives)) + "🖤".repeat(RAID.lives - Math.max(0, c.lives));
  const chips = WD.map((w, i) => { const d = c.days[i]; const tx = d ? `−${fmt(d.dm)}${d.he ? ` +${fmt(d.he)}` : ""}${d.ex === "rev" ? " 🔥" : d.ex === "duo" ? " ✦" : ""}` : c.today && c.today.i === i ? "heute" : i >= c.maxD ? "✖" : "";
    return `<span class="small" style="display:grid;justify-items:center;gap:1px;min-width:0"><b>${w}</b><span class="num ${d ? "" : "muted"}" style="font-size:11px;color:${d ? (d.he ? "var(--bad)" : d.dm >= 100 / 7 ? "var(--ok)" : "var(--ink)") : ""}">${tx || "·"}</span></span>`; }).join("");
  const hpLbl = M.duo ? `${c.hp > c.hp0 / 2 ? `Latias ${fmt(c.hp - c.hp0 / 2)} % · Latios 60 %` : `Latias besiegt · Latios ${fmt(Math.max(0, c.hp))} %`}` : `${fmt(Math.max(0, c.hp))} %`;
  let body = `<div style="display:flex;align-items:center;gap:10px" data-act="raidinfo" role="button">${monAvatar(R.id, 56)}<div style="flex:1;min-width:0"><b style="font-size:17px">${esc(nm)} ›</b> <span class="small" style="color:${PK_STAR_C[M.st]}">${raidStars(M.st)}</span> <span class="small">${hearts}</span>
    <div style="margin:2px 0">${monTypes(M)}</div><div class="small muted">Stärke Duelllevel <b class="num" style="color:var(--ink)">${fmt1(c.req)}</b> · ${esc(M.tr)}: ${esc(M.tx)}</div></div></div>
    <div><div style="display:flex;justify-content:space-between" class="small"><span>Lebenspunkte</span><b class="num">${hpLbl}</b></div><div style="height:10px;border-radius:6px;background:var(--line);overflow:hidden"><div style="height:100%;width:${Math.round(pct * 100)}%;background:linear-gradient(90deg,#B3261E,#FF5A4E)"></div></div></div>
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">${chips}</div>`;
  if (R.res) body += R.res.win ? `<div class="small">🏆 <b>Besiegt am ${WD[R.res.day]}</b>${R.res.g ? ` · +${fmt(R.res.g)} Gold` : ""}${R.res.sk ? ` · ✨ +${raidSkTx(R.res.sk)}` : ""} · ${CHEST_TIERS[P.chest].name}</div><div class="small">🔴 ${R.res.balls} Pokébälle · Fangchance ${Math.round(R.res.cp * 100)} % → ${R.res.caught ? `<b>✅ ${esc(nm)} gefangen!</b>` : `💨 entkommen – ${esc(nm)} taucht in einer späteren Runde wieder auf.`}</div>`
    : `<div class="small">💨 <b>${esc(nm)} ${R.res.fled ? "ist weitergezogen" : R.res.lives > 0 && M.gone ? M.gone : "ist entkommen"}</b> – noch ${fmt(R.res.hp)} % Lebenspunkte. Beim nächsten Raid gibt es eine neue Chance.</div>`;
  else {
    if (c.today) body += `<div class="small">Dein Angriff heute: Duelllevel <b class="num">${fmt1(c.today.dl)}</b> (Tageswertung ${fmt(c.today.s * 100)} %${c.today.pot ? ", mit Trank" : ""}) → <b class="num">${c.today.dm > 0 ? `−${fmt(c.today.dm)} %` : "kein Schaden"}</b>${c.today.he ? ` · er heilt +${fmt(c.today.he)} %` : ""}${c.today.ll ? ` · du verlierst ${c.today.ll === 1 ? "ein Leben" : `${c.today.ll} Leben`}` : ""}, wenn der Tag so endet.${c.today.flee ? ` <b style="color:var(--bad)">⚠️ So zieht er heute Nacht weiter.</b>` : ""}</div>`;
    body += `<div class="small muted">Mit Duelllevel ${fmt1(c.req)} verliert er ein Siebtel seiner Lebenspunkte, jeder Punkt mehr ≈ +1 %. Unter ${fmt((M.lifeAt || RAID.bad) * 100)} % Tageswertung heilt er, und du verlierst ein Leben.</div>`;
    const D = Math.max(10, rewardStats().avgDay || 0), gTx = goldCfg().on ? `${fmt(Math.round(D * P.gold))}–${fmt(Math.round(D * (P.gold + RAID.lifeGold * RAID.lives)))} Gold` : "Gold", sk = R.prize === "sk";
    const skTx = P.sk[0] ? `${raidSkTx(P.sk[0])}<span class="small" style="display:block;font-weight:400">${P.sk[1]} ohne verlorenes Leben</span>` : `${raidSkTx(P.sk[1])}<span class="small" style="display:block;font-weight:400">nur ohne verlorenes Leben</span>`;
    const open = now <= raidPickEnd(R), cg = raidCaught().filter(m => m.id !== M.id), bd = R.buddy && raidMon(R.buddy), be = bd ? raidBuddyEff(R.buddy, M) : 0;
    if (open) body += `<div style="display:grid;gap:4px"><span class="small muted">Hauptpreis bei Sieg (wählbar bis Dienstag 23:59, die Truhe gibt es immer):</span><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
      <button type="button" class="btn${sk ? "" : " gold"}" data-act="raidprize" data-v="gold" style="font-size:13px;padding:8px 6px">${sk ? "" : "✓ "}💰 ${gTx}</button>
      <button type="button" class="btn${sk ? " gold" : ""}" data-act="raidprize" data-v="sk" style="font-size:13px;padding:8px 6px">${sk ? "✓ " : ""}✨ ${skTx}</button></div></div>`;
    else body += `<div class="small muted">Hauptpreis: <b style="color:var(--ink)">${sk ? `✨ ${P.sk[0] ? `${raidSkTx(P.sk[0])} (${P.sk[1]} ohne verlorenes Leben)` : `${raidSkTx(P.sk[1])}, nur ohne verlorenes Leben`}` : `💰 ${gTx}`}</b> · dazu ${CHEST_TIERS[P.chest].name}</div>`;
    const bTx = bd ? `${esc(bd.n)}${M.noBuddy ? " – wirkt bei Rayquaza nicht" : be ? ` · ${be >= 0.2 ? "doppelt " : ""}sehr effektiv: +${fmt(be * 100)} % Schaden` : " · kein Typvorteil"}` : cg.length ? "keiner" : "noch keiner – fang Pokémon, um sie mitzunehmen";
    body += open && cg.length ? `<button type="button" class="link small" style="text-align:left" data-act="raidbuddy">🤝 Begleiter: <b style="color:var(--ink)">${bTx}</b> ›</button>` : `<div class="small muted">🤝 Begleiter: ${bTx}</div>`;
    body += `<button type="button" class="link small" style="text-align:left" data-act="raidinfo">Was bringt heute am meisten? ›</button>`;
  }
  body += dexL;
  body += `<details class="small muted"><summary>So funktioniert's</summary>Jede 4. Woche taucht ein Pokémon auf, im Wechsel ★3, ★4, ★3, ★5. Jeden Tag greifst du mit deinem Duelllevel an: Kampfwert aus Attributen und Ausrüstung, die Tageswertung als Form, dazu Fähigkeiten, Waffe, Rüstung, Relikte und der Trank des Tages. Abgerechnet wird um Mitternacht: Erreichst du seine Stärke, verliert es ein Siebtel seiner Lebenspunkte, je Duelllevel mehr oder weniger ≈ 1 % (höchstens das 1,5-Fache). ★3 ist ½ Duelllevel schwächer als die Grundstärke, ★5 1 stärker; nach einem Sieg steigt die Grundstärke um 1, nach einer Niederlage sinkt sie um 1 – wer wächst, macht mehr Schaden. Unter 40 % Tageswertung heilt es 5 %, und du verlierst eines von drei Leben. Jedes Pokémon hat eine Eigenheit. Sieg: Gold oder Fähigkeitspunkte (bis Dienstag gewählt) und eine Truhe (★3 episch, ★4 legendär, ★5 mythisch). Danach wirfst du Pokébälle – einen plus je übrigem Leben und je übrigem Tag; gefangene Pokémon kommen in den Pokédex und können dich als Begleiter begleiten: Ist einer ihrer Typen sehr effektiv gegen den Boss, machst du jeden Tag +10 % Schaden (doppelt sehr effektiv +20 %).</details>`;
  return `<section class="sheetcard" style="gap:8px;border-color:${PK_STAR_C[M.st]}"><div class="eyebrow">🐉 Raid ${raidStars(M.st)} · ${fmtDate(R.ws)} – ${fmtDate(dayAdd(R.ws, c.maxD - 1))}</div>${body}</section>`;
}
function raidHallLine() { const st = S && S.raid; if (!st) return ""; const cg = raidCaught(), old = Object.keys(st.won || {});
  if (!cg.length && !old.length) return "";
  return `<div class="small" style="margin:6px 0 0" data-act="raiddex" role="button">📕 Pokédex: <b>${cg.length}</b> gefangen${cg.length && cg.length <= 5 ? ` – ${cg.map(m => esc(m.n)).join(" · ")}` : ""} ›</div>`; }
/* Pokédex: alle Raid-Pokémon nach Sternen; unbekannte als ???, Mew erst, wenn es aufgetaucht ist. Eigene Bilder je Pokémon (nur auf dem Gerät). */
function raidDex() {
  const dex = raidState().dex, all = RAID_MON.filter(m => !m.secret || (dex[m.id] && dex[m.id].seen)), n = RAID_MON.filter(m => !m.secret).length;
  const row = m => { const d = dex[m.id] || {}, known = d.seen || d.caught;
    return `<div style="display:flex;align-items:center;gap:10px;padding:6px 0;border-top:1px solid var(--line)">${known ? monAvatar(m.id, 40) : `<span style="width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--line);flex:none">?</span>`}
      <div style="flex:1;min-width:0"><b>${known ? esc(m.n) : "???"}</b> ${d.caught ? `<span class="small" style="color:var(--ok)">✅ gefangen ${fmtDate(d.caught)}</span>` : known ? `<span class="small muted">gesehen</span>` : ""}
      ${known ? `<div style="margin:2px 0">${monTypes(m)}</div><div class="small muted">${esc(m.tr)}: ${esc(m.tx)}</div><div class="small muted">Schwach gegen: ${monWeakTx(m)}</div>` : `<div class="small muted">noch nicht begegnet</div>`}</div>
      ${known ? `<label class="link small" style="flex:none">Bild<input type="file" accept="image/*" data-pkimg="${m.id}" style="display:none"></label>` : ""}</div>`; };
  openSheet(`${sheetHead("Pokédex", `${raidCaught().length} von ${n} gefangen`)}
    ${[3, 4, 5].map(s => `<div class="sheetcard" style="gap:0"><b class="small" style="color:${PK_STAR_C[s]}">${raidStars(s)} ${s === 3 ? "Starke Pokémon" : s === 4 ? "Legendäre Vögel und Hunde, Pseudo-Legendäre" : "Legendäre"}</b>${all.filter(m => m.st === s).map(row).join("")}</div>`).join("")}
    <div class="small muted">Bilder wählst du selbst; sie bleiben nur auf diesem Gerät. Ohne Bild zeigt die App das Typ-Abzeichen.</div>
    <div class="btnrow"><button class="btn" data-act="close" style="flex:1">Schließen</button></div>`, { kind: "raiddex" });
}
function readMonImg(file, id) {
  const fr = new FileReader();
  fr.onload = () => { const im = new Image(); im.onload = () => {
    const s = Math.min(im.width, im.height), c = document.createElement("canvas"); c.width = c.height = 128;
    c.getContext("2d").drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 128, 128);
    const E = rivalEditLoad(); E["pk:" + id] = { img: c.toDataURL("image/jpeg", 0.8) };
    if (rivalEditSave()) { render(); raidDex(); toast("Bild gespeichert"); } };
    im.onerror = () => toast("Dieses Bildformat kann der Browser nicht lesen. Versuche JPG oder PNG.");
    im.src = fr.result; };
  fr.readAsDataURL(file);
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
  else if (a === "raidbuddy") raidBuddySheet();
  else if (a === "raidbuddyset") { const st = raidState(), R = st.cur; if (!R || R.res || Date.now() > raidPickEnd(R)) return; const id = b.dataset.id || null;
    R.buddy = id; st.buddy = id; touch(); saveState(); closeSheet(); render(); toast(id ? `🤝 ${raidMon(id).n} begleitet dich` : "Ohne Begleiter"); }
  else if (a === "raidprize") { const st = raidState(), R = st.cur; if (!R || R.res || Date.now() > raidPickEnd(R)) return;
    const v = b.dataset.v === "sk" ? "sk" : "gold"; if ((R.prize || "gold") === v) return; R.prize = v; st.prize = v; touch(); saveState(); render(); toast(v === "sk" ? "✨ Hauptpreis: Fähigkeitspunkte" : "💰 Hauptpreis: Gold"); }
});
document.addEventListener("change", ev => { const id = ev.target.dataset && ev.target.dataset.pkimg; if (id && ev.target.files[0]) readMonImg(ev.target.files[0], id); });
