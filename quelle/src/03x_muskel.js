/* ========== Muskelaufbau-Score (3.171, Pauls Wunsch: „alle wichtigen Eingaben messen, auswerten und ausgeben, wie gut ich für den Muskelaufbau aktuell aufgestellt bin“) ==========
   Reine Auswertung: ändert keine Level, keine XP und kein Gold. Alles kommt aus dem Verlauf, darum rückwirkend berechenbar (Kurve).
   Score = Trainingsreiz × (40 % + 60 % × Grundlagen). Malnehmen statt Addieren, weil ohne Reiz auch perfektes Essen nichts aufbaut.
   Trainingsreiz: harte Sätze je Muskel und Woche, Schnitt 14 Tage. Hauptübung 1, mitbeteiligt ½ (Pelland 2024/2026: diese Zählweise sagt den Zuwachs am besten vorher).
     Mehr Sätze bringen mehr, aber mit abnehmendem Zuwachs; kleinste wirksame Menge ≈ 4 pro Woche. Kurve = Mitte zwischen der Studienkurve (Wurzel) und
     Pauls Festlegung vom 02.12.2026 (9 Sätze ≈ 90–95 % des praktischen Optimums). Höchstens 11 Sätze je Muskel und Tag zählen (Remmert 2025).
   Grundlagen: Eiweiß 35 (Kurve aus 3.132) · Energie über den Gewichtstrend 25 · Schlafdauer 25 (Kurve aus 1.37) · Alkohol 8 · Creatin 7.
     Fehlt eine Eingabe, zählt sie nicht mit (Gewichte neu verteilt) und steht als „fehlt“ da. Fastentage zählen hier als Tage mit dem Eiweiß, das es wirklich gab –
     anders als in Ernährung, wo sie ruhen: Dem Muskel fehlt der Baustoff trotzdem.
   Energie: Defizit bremst (Murphy & Koehler 2022: ≈ 500 kcal/Tag Defizit = im Schnitt kein Zuwachs, ≈ −0,5 % Gewicht pro Woche); Halten reicht für Aufbau,
     mehr als ≈ 0,5 % pro Woche bringt vor allem Fett (Helms 2023). Ab 20 % Körperfett (40+ Jahre 23, 60+ 25) reicht Halten für volle Punkte.
   Schlaf: eine Nacht ohne Schlaf −18 % Muskelaufbau-Rate (Lamon 2021). Alkohol: ≈ 12 Gläser nach dem Training −24 bis −37 % (Parr 2014), wenig Alkohol ist nicht belegt schädlich.
   Creatin mit Krafttraining +1,1 kg fettfreie Masse (Delpino 2022, ein Teil davon Wasser). Zone 2 zählt nicht mit: stört den Aufbau nicht (Schumann 2022).
   Die Gewichte und die 40 % sind eine Einschätzung, keine Studie. */
const MB = { days: 14, wDays: 28, wSpan: 14, wMin: 4, cap: 11, base: 0.4, crea: 0.85, alcOk: 3,
  sets: [[0, 0], [2, 30], [4, 52], [6, 68], [9, 84], [12, 93], [16, 100]],
  kg: [[-1, 0], [-0.5, 30], [-0.25, 60], [0, 85], [0.1, 100], [0.5, 100], [1, 85], [1.5, 70]],
  kgFat: [[-1, 10], [-0.5, 45], [-0.25, 75], [0, 100], [0.25, 100], [0.5, 85], [1, 60]],
  alc: [[0, 100], [3, 95], [7, 80], [14, 50], [21, 25], [30, 0]],
  w: { prot: 35, kg: 25, sleep: 25, alc: 8, crea: 7 } };
/* Muskel, Icon, Name, Anteil (grob nach Muskelmasse), Gruppe der Hauptübung.
   3.181 (Pauls Frage: „Zählen Kniebeugen da nur zu Oberschenkel vorn?“): Gesäß und Beinrückseite getrennt, vorher zusammen 22 mit ½ je Kniebeugen-Satz.
   Kniebeugen lassen das Gesäß etwa so wachsen wie Hip Thrusts (Plotkin 2023), die Beinrückseite praktisch nicht (Kubo 2019: < 1 % in 10 Wochen). */
const MB_REG = [["quad", "🦵", "Oberschenkel vorn", 22, "beine"], ["glut", "🍑", "Gesäß", 11, "beine"], ["hams", "🏋️", "Beinrückseite", 11, "heben"], ["rueck", "🧗", "Rücken", 22, "ziehen"], ["brust", "🤜", "Brust & vordere Schulter", 18, "druecken"], ["arme", "💪", "Arme", 10, "iso"], ["seitl", "🪽", "Seitliche Schulter", 6, "seit"]];
/* Wirkung eines Satzes je Gruppe. 💪 und 🪽 stehen im Satzwert der App schon mit ×0,5, darum hier doppelt; ein Armsatz trifft Bizeps ODER Trizeps, also ½ je Muskel */
const MB_MAP = { beine: { quad: 1, glut: 1 }, heben: { glut: 1, hams: 1, quad: 0.5, rueck: 0.5 }, ziehen: { rueck: 1, arme: 0.25 }, druecken: { brust: 1, seitl: 0.5, arme: 0.25 }, tragen: { rueck: 0.5, glut: 0.25, hams: 0.25 }, iso: { arme: 1 }, seit: { seitl: 2 } };
const MB_NONE = 0.25;   // Satz ohne Muskelgruppe: gleichmäßig auf alle
let mbMem = { v: -1 };
function mbCache(k, f) { if (mbMem.v !== ver || mbMem.S !== S) mbMem = { v: ver, S, m: {} }; return k in mbMem.m ? mbMem.m[k] : mbMem.m[k] = f(); }
const mbList = () => mbCache("list", () => keepGroupList());
const mbFirst = () => mbCache("first", () => Math.min(firstEntry(healthSrc()), ...mbList().map(x => x[0]).concat(Infinity)));
/* Zeitraum: 14 Tage inkl. des Tages von „now“, bei jüngerem Verlauf ab dem ersten Eintrag, mindestens 7 */
function mbSpan(now) { const f = mbFirst(), t0 = dayStart(now), N = f === Infinity ? MB.days : clamp(Math.round((t0 - dayStart(f)) / DAY) + 1, 7, MB.days); return { N, from: dayAdd(t0, 1 - N), t0, live: t0 === dayStart(Date.now()) }; }

/* ---------- Trainingsreiz ---------- */
function mbSets(now) {
  const { N, from } = mbSpan(now), day = {}, reg = {}, last = {}; let total = 0, none = 0;
  for (const [r] of MB_REG) reg[r] = 0;
  for (const [t, v, g] of mbList()) {
    if (t > now) continue; const m = g ? MB_MAP[g] : null, d = dayStart(t);
    if (m) for (const [r] of MB_REG) if (m[r] >= 1 && !(last[r] > t)) last[r] = t;   // zuletzt voll trainiert
    if (t < from) continue;
    total += v; if (!m) none += v;
    for (const [r] of MB_REG) { const w = m ? m[r] || 0 : MB_NONE; if (w) day[r + d] = [r, (day[r + d] ? day[r + d][1] : 0) + v * w]; }
  }
  for (const k in day) reg[day[k][0]] += Math.min(MB.cap, day[k][1]) / (N / 7);
  return { reg, last, total: total / (N / 7), none: none / (N / 7) };
}
/* Volumenbedarf (3.172, Paul: „Ich brauche wenig Volumen“): gering = 6 Sätze zählen wie sonst 9, dieselbe Regel wie im Trainingsreiz ab 1.17.1 (×⅔).
   Nicht jeder profitiert von mehr Sätzen (Hammarström 2020: 13 von 34 Untrainierten klar beim Muskelwachstum). Wirkt nur im Score, nicht auf Level, XP oder Kraft-Verfall */
const mbVol = () => S.settings.mbLow ? 1.5 : 1, mbP = x => plin(x * mbVol(), MB.sets);
/* Punkte 0–100 aus Sätzen je Muskel und Woche; add = {Gruppe, Sätze} für „was wäre mit … mehr“ */
function mbStim(reg, add) {
  let s = 0, w = 0; for (const [r, , , mw] of MB_REG) { let x = reg[r]; if (add) x += add.n * (add.g === "iso" || add.g === "seit" ? 0.5 : 1) * (MB_MAP[add.g][r] || 0); s += mw * mbP(x); w += mw; }
  return s / w;
}

/* ---------- Grundlagen ---------- */
/* Schnitt je Tag mit Eintrag. Heute zählt erst, wenn der Wert über dem Schnitt liegt (wie bei der Schlafdauer seit 1.97). fast: Fastentage ohne Eintrag zählen als 0 */
function mbAvg(id, now, fast) {
  const n = S.nodes[id], it = healthItem(id); if (!n || !it) return null;
  const { N, from, t0, live } = mbSpan(now), m = {}; let s = 0, c = 0, seen = 0, fd = 0, tod = !live;
  for (const tid of n.src || []) { const x = taskDays(tid, from, now); for (const d in x) m[d] = (m[d] || 0) + sleepFix(it, S.tasks[tid], x[d]); }
  for (let d = from; d < (live ? t0 : t0 + 1); d = dayAdd(d, 1)) { const isF = fast && isFastDay(d, now); if (m[d] > 0) { s += m[d]; c++; seen++; } else if (isF) c++; if (isF) fd++; }
  if (live && m[t0] > 0 && (!c || m[t0] > s / c)) { s += m[t0]; c++; seen++; tod = true; }
  return { v: c ? s / c : null, seen, of: tod ? N : N - 1, fd, vs: seen ? s / seen : null };
}
function mbCrea(now) {
  const ids = Object.values(S.tasks).filter(t => /[ck]reatin/i.test(t.name || "")); if (!ids.length) return null;
  const { from, t0, live } = mbSpan(now), since = Math.min(...ids.map(t => t.since ? dayStart(t.since) : 0)), got = {};
  for (const t of ids) { const x = taskDays(t.id, from, now); for (const d in x) if (x[d] > 0) got[d] = 1; }
  let c = 0, k = 0; for (let d = Math.max(from, since); d <= t0; d = dayAdd(d, 1)) { if (!got[d] && ((live && d === t0) || isFastDay(d, now))) continue; c++; if (got[d]) k++; }
  return c ? { k, c, p: k / c } : null;
}
/* Gewichtstrend: Ausgleichsgerade über Tagesmittel der letzten 28 Tage, in % des Gewichts pro Woche. Erst ab 4 Tagen mit Eintrag über 14 Tage, sonst ist es Rauschen */
function mbWeight(now) {
  const l = markEntries().filter(e => e.m === "weight" && e.t <= now), by = {};
  for (const e of l) if (e.t > now - MB.wDays * DAY) { const d = dayStart(e.t); (by[d] = by[d] || []).push(+e.v[0]); }
  const p = Object.keys(by).map(d => [+d / DAY, by[d].reduce((a, b) => a + b, 0) / by[d].length]).sort((a, b) => a[0] - b[0]);
  const span = p.length ? Math.round(p[p.length - 1][0] - p[0][0]) : 0, out = { n: p.length, span, last: l[0] || null, first: p.length ? p[0][0] * DAY : null, pct: null, pre: null };
  const kf = markEntries().find(e => e.m === "kfa" && e.t <= now && e.t > now - 120 * DAY); out.fat = !!(kf && kf.v[0] >= 20 + kfaShift());
  if (p.length < 3 || span < 5) return out;
  const mx = p.reduce((a, q) => a + q[0], 0) / p.length, my = p.reduce((a, q) => a + q[1], 0) / p.length;
  const b = p.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0) / p.reduce((a, q) => a + (q[0] - mx) ** 2, 0);
  const f = { kgw: b * 7, pct: b * 7 / my * 100, avg: my };
  if (p.length < MB.wMin || span < MB.wSpan - 1) { out.pre = f; return out; }   // noch zu kurz: nur anzeigen (3.173)
  return Object.assign(out, f);
}
/* Körpergewicht für das Eiweiß-Ziel: Schnitt der letzten 14 Tage, auf ganze kg gerundet, damit das Ziel nicht täglich springt */
function setBodyW(w) { if (!(w >= 30 && w <= 250)) return; S.settings.weight = w; const n = S.nodes.ghEiweis, it = healthItem("ghEiweis"); if (n && it) { n.goal = it.goal; n.ref = it.ref; } }
function weightSync() { const l = markEntries().filter(e => e.m === "weight" && e.t > Date.now() - 14 * DAY); if (!l.length) return false; setBodyW(Math.round(l.reduce((a, e) => a + +e.v[0], 0) / l.length)); return true; }

/* ---------- Gesamt ---------- */
function mbCalc(now) {
  const tr = mbSets(now), pr = mbAvg("ghEiweis", now, true), sl = mbAvg("ghSchDau", now), cr = mbCrea(now), kg = mbWeight(now), J = S.nodes.ghClean1, sp = mbSpan(now);
  const alc = J && junkPart(J, 2).length ? todaySumUntil(junkPart(J, 2), sp.from, now) / (sp.N / 7) : null, ok = x => x && x.seen >= 3 && x.v != null;
  const pts = { prot: ok(pr) ? protPts(pr.v / bodyW()) : null, kg: kg.pct == null ? null : plin(kg.pct, kg.fat ? MB.kgFat : MB.kg), sleep: ok(sl) ? healthForm(healthItem("ghSchDau"), sl.v) : null,
    alc: alc == null || mbFirst() === Infinity ? null : plin(alc, MB.alc), crea: cr ? 100 * Math.min(1, cr.p / MB.crea) : null };
  const T = mbStim(tr.reg), G = mbBase(pts);
  return { T, G, score: mbMix(T, G), pts, tr, pr, sl, cr, kg, alc, sp };
}
const mbBase = p => { let s = 0, w = 0; for (const k in MB.w) if (p[k] != null) { s += MB.w[k] * p[k]; w += MB.w[k]; } return w ? s / w : 50; };   // gar nichts bekannt: Mitte
const mbMix = (T, G) => T * (MB.base + (1 - MB.base) * G / 100);
const mbNow = () => mbCache("now" + dayStart(Date.now()), () => mbCalc(Date.now()));
const mbHas = M => !!(M.tr.total > 0 || (M.pr && M.pr.seen) || (M.sl && M.sl.seen) || M.kg.n);
const MB_LV = [[85, "Optimal aufgestellt", "Alle großen Muskeln bekommen genug Sätze, Essen und Schlaf passen."], [70, "Sehr gut aufgestellt", "Fast alles passt, einzelne Muskeln oder eine Grundlage haben noch Luft."], [55, "Gut aufgestellt", "Die meisten Muskeln bauen auf."], [40, "Solide, mit Lücken", "Einige Muskeln bauen auf, andere halten eher."], [25, "Reicht eher zum Halten", "Zu wenig Sätze für die meisten Muskeln."], [0, "Kaum Aufbau zu erwarten", "Kaum Training in den letzten 14 Tagen."]];
const mbLv = s => MB_LV.findIndex(l => Math.round(s) >= l[0]), mbWord = s => MB_LV[mbLv(s)][1];   // gerundet wie angezeigt
/* Hebel: jeder Schritt einzeln durchgerechnet, sortiert nach Gewinn. Höchstens zwei aus dem Training, damit die Liste nicht nur aus Sätzen besteht */
function mbLevers(M) {
  const tr = [], ba = [], up = p => mbMix(M.T, mbBase(Object.assign({}, M.pts, p))) - M.score;
  for (const g of new Set(MB_REG.map(x => x[4]))) tr.push({ d: mbMix(mbStim(M.tr.reg, { g, n: 3 }), M.G) - M.score, t: `${setGroup(g)[1]} 3 Sätze mehr pro Woche: ${setGroup(g)[2]}`, s: setGroup(g)[3].replace(/ · zählt.*/, "") });
  const goal = Math.round(PROT.opt * bodyW());
  if (M.pts.prot != null && M.pts.prot < 97) ba.push({ d: up({ prot: 100 }), t: `🥩 Eiweiß auf ${fmt(goal)} g am Tag`, s: `bisher Ø ${fmt(M.pr.v)} g, es fehlen ${fmt(goal - M.pr.v)} g` });
  if (M.pts.sleep != null && M.sl.v < 8.5) { const h = Math.min(9, M.sl.v + 1); ba.push({ d: up({ sleep: healthForm(healthItem("ghSchDau"), h) }), t: `😴 1 Stunde mehr Schlaf`, s: `von Ø ${fmt1(M.sl.v)} auf ${fmt1(h)} h` }); }
  if (M.pts.kg != null && M.pts.kg < 97 && M.kg.pct < 0.1) { const tgt = M.kg.fat ? 0 : 0.2, kc = Math.min(600, Math.max(50, Math.round((tgt - M.kg.pct) / 100 * M.kg.avg * 7700 / 7 / 50) * 50)); ba.push({ d: up({ kg: 100 }), t: `🍚 Etwas mehr essen`, s: `grob ${kc} kcal am Tag mehr, bis dein Gewicht ${M.kg.fat ? "stabil bleibt" : "leicht steigt"}` }); }
  if (M.pts.crea != null && M.pts.crea < 97) ba.push({ d: up({ crea: 100 }), t: `⚪ Creatin täglich`, s: `bisher an ${M.cr.k} von ${M.cr.c} Tagen` });
  if (M.alc != null && M.alc > MB.alcOk) ba.push({ d: up({ alc: plin(MB.alcOk, MB.alc) }), t: `🍺 Höchstens ${MB.alcOk} Gläser Alkohol pro Woche`, s: `bisher Ø ${fmt1(M.alc)}` });
  tr.sort((a, b) => b.d - a.d);
  return tr.slice(0, 2).concat(ba).filter(x => x.d >= 0.5).sort((a, b) => b.d - a.d).slice(0, 4);
}
const mbLever = () => mbCache("lev" + dayStart(Date.now()), () => mbLevers(mbNow()));
/* Verlauf: heute und je 7 Tage zurück, höchstens 12 Punkte, ab einer Woche nach dem ersten Eintrag */
function mbHist() {
  return mbCache("hist" + dayStart(Date.now()), () => { const f = mbFirst(), t0 = dayStart(Date.now()), out = [];
    if (f !== Infinity) for (let k = 11; k >= 1; k--) { const d = dayAdd(t0, -7 * k); if (d >= dayAdd(dayStart(f), 6)) out.push({ t: d, v: mbCalc(dayAdd(d, 1) - 1).score }); }
    out.push({ t: Date.now(), v: mbNow().score }); return out; });
}

/* ---------- Anzeige ---------- */
function mbTileTxt() { try { const M = mbNow(); return mbHas(M) ? `Score ${fmt(M.score)}` : "Score"; } catch (e) { console.error(e); return "Score"; } }
/* Zeile in Erledigen → Training */
function mbRowHtml() {
  try { const M = mbNow(); if (!mbHas(M)) return ""; const L = mbLever()[0];
    return goalRow("Muskelaufbau-Score", `<b>${fmt(M.score)}</b> von 100 · ${mbWord(M.score)}${L ? `<br>Größter Hebel: ${esc(L.t)} (+${fmt(L.d)})` : ""}`, M.score / 100, `<button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="tab" data-tab="muskel">Ansehen</button>`);
  } catch (e) { console.error(e); return ""; }
}
const mbRound = x => fmt1(Math.round(x * 2) / 2);
function mbState(n) { const x = n * mbVol(); return x < 2 ? ["zu wenig", "var(--warn)"] : x < 4 ? ["hält eher", "var(--muted)"] : x < 9 ? ["baut auf", "var(--ok)"] : ["starker Reiz", "var(--ok)"]; }
function mbAgo(t) { if (!t) return "noch nie mit dieser Gruppe eingetragen"; const d = Math.round((dayStart(Date.now()) - dayStart(t)) / DAY); return `zuletzt ${d === 0 ? "heute" : d === 1 ? "gestern" : `vor ${d} Tagen`}`; }
/* Gewichtstrend nachvollziehbar (3.173, Paul: „Der Anteil des Gewichtstrends ist aktuell noch nicht nachvollziehbar“): was noch fehlt, ab wann er zählt, welcher Trend wie viele Punkte gibt */
const mbSg = (x, f) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${f(Math.abs(x))}`;
const mbTrendTxt = (kgw, pct) => PREVIEW ? `${mbSg(pct, fmt2)} % pro Woche` : `${mbSg(kgw, fmt2)} kg pro Woche (${mbSg(pct, fmt2)} %)`;
function mbKgMiss(K) {
  if (!K.n) return `Zeigt, ob du genug isst. Er zählt, sobald du an ${MB.wMin} Tagen über mindestens 2 Wochen gewogen hast.`;
  const okN = K.n >= MB.wMin, okS = K.span >= MB.wSpan - 1, at = dayAdd(K.first, MB.wSpan - 1), need = Math.max(1, MB.wMin - K.n);
  const when = at > dayStart(Date.now()) ? (need > 1 ? `Zählt frühestens ab ${fmtShort(at)}, bis dahin noch ${need} Messungen.` : `Zählt mit deiner ersten Messung ab ${fmtShort(at)}`) : `Zählt nach ${need} weiteren ${need === 1 ? "Messung" : "Messungen"}.`;
  return `Messungen: <b>${K.n}</b>${okN ? " ✓" : ` von ${MB.wMin}`} · Zeitraum: <b>${K.span + 1}</b>${okS ? " Tage ✓" : ` von ${MB.wSpan} Tagen`}<br><b>${when.replace(/\.$/, "")}.</b> Ältere Messungen kannst du mit Datum nachtragen.${K.pre ? `<br>Bisher ${mbTrendTxt(K.pre.kgw, K.pre.pct)}, aber noch zu unsicher: Allein Wasser macht 1–2 kg Unterschied.` : ""}`;
}
function mbKgSay(K) {
  return K.pct < -0.35 ? "Du nimmst ab, das bremst den Aufbau deutlich." : K.pct < -0.08 ? "Leichtes Minus, bremst etwas." : K.fat ? (K.pct <= 0.35 ? "Passt: Gewicht halten reicht bei deinem Körperfett." : "Mehr als nötig, vor allem Fett.") : K.pct < 0.08 ? "Du hältst dein Gewicht, Aufbau ist möglich." : K.pct <= 0.6 ? "Ideal für den Aufbau." : "Schneller als nötig, der Rest ist vor allem Fett.";
}
function mbKgScale(K) {
  const w = K.avg || bodyW(), C = K.fat ? MB.kgFat : MB.kg, L = K.fat ? [[-0.5], [-0.25], [0, 0.25], [0.5], [1]] : [[-0.5], [-0.25], [0], [0.1, 0.5], [1]];
  const one = p => PREVIEW ? `${mbSg(p, fmt2)} %` : p ? `${mbSg(p / 100 * w, fmt1)} kg` : "0 kg";
  return `<details${UI.mbKg ? " open" : ""} data-ui="mbKg"><summary class="small muted" style="cursor:pointer">So zählt der Gewichtstrend</summary><div class="small muted" style="display:grid;gap:6px;margin-top:8px"><div>Er ersetzt das Kalorienzählen: Dein Gewicht zeigt, ob du mehr isst, als du verbrauchst.</div>
    ${L.map(r => `<div style="display:flex;justify-content:space-between;gap:10px"><span>${r.map(one).join(" bis ")} pro Woche</span><b class="num" style="flex:none">${fmt(plin(r[0], C))} Punkte</b></div>`).join("")}
    <div>Dazwischen wird fließend gerechnet.${K.fat ? " Bei deinem Körperfett gibt schon Gewicht halten volle Punkte." : ""} Gemessen wird die Richtung über 28 Tage, nicht der einzelne Wert.</div></div></details>`;
}
function mbKgRow(M, share) {
  const K = M.kg, on = M.pts.kg != null, last = K.last ? `zuletzt ${PREVIEW ? "•••" : markFmt(K.last)} (${fmtShort(K.last.t)})` : "noch keine Messung";
  return `<div style="display:grid;gap:6px">${goalRow(`Gewichtstrend <span class="small muted" style="font-weight:400">${on ? `${fmt(share)} %` : "zählt noch nicht"}</span>`, on ? `${mbTrendTxt(K.kgw, K.pct)} · <b>${fmt(M.pts.kg)} Punkte</b>` : last, null, markBtn("weight"))}
    <div class="small muted num">${on ? `${mbKgSay(K)} ${last[0].toUpperCase() + last.slice(1)}.` : mbKgMiss(K)}</div>${on ? bar(M.pts.kg / 100, "thin") : ""}${mbKgScale(K)}</div>`;
}
/* Stufen direkt unter dem Score erklärt (3.172). Aufgebaut wird je Muskel, nicht ab einem Gesamtscore */
function mbScaleHtml(M) {
  const i = mbLv(M.score), up = MB_LV[i - 1], n = MB_REG.filter(([r]) => M.tr.reg[r] * mbVol() >= 4).length;
  return `<div class="small muted">Gerade ${n === 1 ? "baut" : "bauen"} <b>${n} von ${MB_REG.length} Muskeln</b> auf.${up ? ` Nächste Stufe ab ${up[0]}: ${up[1]}.` : ""}</div>
    <details${UI.mbScale ? " open" : ""} data-ui="mbScale"><summary class="small" style="cursor:pointer;font-weight:700">Was bedeutet die Zahl?</summary><div class="small muted" style="display:grid;gap:10px;margin-top:10px">
    <div>Der Score zeigt, wie gut deine Bedingungen für Muskelaufbau sind. Er ist kein Prozentwert für den Zuwachs. Ob du aufbaust, entscheidet sich je Muskel: im Schnitt messbar ab etwa 4 harten Sätzen pro Woche${S.settings.mbLow ? ", bei deinem geringen Bedarf ab etwa 3" : ""}. Darunter geht es langsamer oder du hältst.</div>
    ${MB_LV.map((l, k) => `<div style="display:grid;grid-template-columns:52px minmax(0,1fr);gap:8px;padding:6px 8px;border-radius:10px${k === i ? ";background:color-mix(in srgb,var(--p4) 18%,transparent);color:var(--ink)" : ""}"${k === i ? ' aria-current="true"' : ""}><b class="num">${k === 0 ? "ab 85" : `${l[0]}–${MB_LV[k - 1][0] - 1}`}</b><span><b>${l[1]}</b>${k === i ? " · du" : ""}<br>${l[2]}</span></div>`).join("")}</div></details>`;
}
/* Umschalter in der Karte Trainingsreiz */
const mbVolHtml = () => { const low = !!S.settings.mbLow;
  return `<div style="display:grid;gap:8px"><b>Volumenbedarf</b><div class="seg" role="group" aria-label="Volumenbedarf">${[["norm", "Normal"], ["low", "Gering"]].map(([k, l]) => `<button type="button" data-act="mbvol" data-k="${k}" aria-pressed="${(k === "low") === low}">${l}</button>`).join("")}</div>
    <div class="small muted">${low ? "Gering: 6 Sätze zählen so viel wie sonst 9. Passt, solange Gewicht oder Wiederholungen steigen. Stagnierst du 6–8 Wochen, stell zurück auf Normal." : "„Gering“ passt, wenn du mit 4–6 Sätzen pro Muskel und Woche über 6–8 Wochen stärker wirst. Dann zählen 6 Sätze so viel wie sonst 9."}</div></div>`; };
function viewMuskel() {
  const M = mbNow();
  if (!mbHas(M)) return `<div class="empty">Noch keine Daten. Trage unter „Erledigen“ harte Sätze, Eiweiß und Schlaf ein, dann erscheint hier dein Score.<br><br><button class="btn primary" data-act="tab" data-tab="tasks">Zu Erledigen</button></div>`;
  const miss = [["prot", "Eiweiß"], ["sleep", "Schlaf"], ["kg", "Gewichtstrend"]].filter(([k]) => M.pts[k] == null).map(x => x[1]), eng = M.T < M.G - 8 ? "Dein Engpass ist gerade das Training." : M.G < M.T - 8 ? "Dein Engpass sind gerade die Grundlagen." : "Training und Grundlagen sind etwa gleich weit.";
  const stat = (v, l) => `<div class="stat"><b class="num"${lvStyle(v)}>${fmt(v)}</b><span>${l}</span></div>`;
  let h = `<div class="sheetcard" style="gap:12px"><div><div class="eyebrow">Muskelaufbau · letzte ${M.sp.N} Tage</div><div style="display:flex;align-items:flex-end;gap:12px;margin-top:8px"><div class="bignum num" style="font-size:64px"><span${lvStyle(M.score)}>${fmt(M.score)}</span></div><div style="min-width:0;padding-bottom:2px"><b style="font-size:18px">${mbWord(M.score)}</b><div class="small muted">von 100 · ${eng}</div></div></div></div>
    ${bar(M.score / 100)}
    <div class="kv" style="grid-template-columns:repeat(2,minmax(0,1fr))">${stat(M.T, "Trainingsreiz")}${stat(M.G, "Grundlagen")}</div>
    ${miss.length ? `<div class="small muted">Vorläufig: ${esc(miss.join(", "))} ${miss.length === 1 ? "zählt" : "zählen"} noch nicht mit. Die übrigen Grundlagen zählen so lange mehr.</div>` : ""}
    ${mbScaleHtml(M)}</div>`;
  const lv = mbLever();
  h += `<section><div class="sechead"><h3>Größte Hebel</h3><span class="small muted">Punkte im Score</span></div><div class="sheetcard" style="gap:12px">${lv.length ? lv.map(x => `<div style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b style="overflow-wrap:anywhere">${esc(x.t)}</b><div class="small muted">${esc(x.s)}</div></div><b class="num" style="color:var(--ok);font-size:18px;flex:none">+${fmt1(x.d)}</b></div>`).join("") : `<div class="small muted">Alles ausgereizt. Jetzt zählt, dass du dranbleibst und Gewichte oder Wiederholungen steigerst.</div>`}</div></section>`;
  h += `<section><div class="sechead"><h3>Trainingsreiz</h3><span class="small muted">Sätze pro Woche je Muskel</span></div><div class="sheetcard" style="gap:14px">`;
  for (const [r, ic, nm] of MB_REG) { const x = M.tr.reg[r], st = mbState(x);
    h += goalRow(`${ic} ${esc(nm)}`, `<b>${mbRound(x)}</b> Sätze · <span style="color:${st[1]}">${st[0]}</span> · ${mbAgo(M.tr.last[r])}`, mbP(x) / 100, ""); }
  h += `<div class="small muted">${S.settings.mbLow ? "Ab etwa 3 Sätzen pro Woche baut ein Muskel auf, mit 6–8 bist du nah am Optimum" : "Ab etwa 4 Sätzen pro Woche baut ein Muskel auf, mit 9–12 bist du nah am Optimum"}. Mitbeteiligte Muskeln zählen halb, z. B. Arme beim Rudern.</div><div class="small muted">Kniebeugen zählen voll für Oberschenkel vorn und Gesäß, für die Beinrückseite nicht. Dafür brauchst du Kreuzheben, am besten rumänisch, oder Beinbeuger (unter ${setGroup("heben")[1]} eintragen).${M.tr.none >= 0.5 ? ` ${mbRound(M.tr.none)} Sätze pro Woche hatten keine Muskelgruppe und sind gleichmäßig verteilt.` : ""}</div>${mbVolHtml()}</div></section>`;
  h += `<section><div class="sechead"><h3>Grundlagen</h3><span class="small muted">Anteil</span></div><div class="sheetcard" style="gap:14px">`;
  const sw = Object.keys(MB.w).reduce((a, k) => a + (M.pts[k] == null ? 0 : MB.w[k]), 0), share = k => M.pts[k] == null ? 0 : 100 * MB.w[k] / sw;   // wirklicher Anteil: fehlt etwas, zählen die anderen mehr (3.173)
  const row = (k, nm, sub) => goalRow(`${nm} <span class="small muted" style="font-weight:400">${M.pts[k] == null ? "zählt nicht mit" : `${fmt(share(k))} %`}</span>`, sub, M.pts[k] == null ? null : M.pts[k] / 100, M.pts[k] == null ? "" : `<b class="num" style="flex:none">${fmt(M.pts[k])}</b>`);
  const P = M.pr, goal = Math.round(PROT.opt * bodyW());
  h += row("prot", "Eiweiß", M.pts.prot == null ? `<b>fehlt noch</b> · mindestens 3 Tage eintragen` : `Ø ${fmt(P.v)} g · ${fmt1(P.v / bodyW())} g/kg · Ziel ${fmt(goal)} g<br>${P.seen} von ${P.of} Tagen eingetragen${P.fd ? ` · mit ${P.fd} ${P.fd === 1 ? "Fastentag" : "Fastentagen"}, ohne Fasten Ø ${fmt(P.vs)} g` : ""}`);
  h += mbKgRow(M, share("kg"));
  h += row("sleep", "Schlaf", M.pts.sleep == null ? `<b>fehlt noch</b> · mindestens 3 Nächte eintragen` : `Ø ${fmt1(M.sl.v)} h · ideal 9 h<br>${M.sl.seen} von ${M.sl.of} Nächten eingetragen`);
  h += row("alc", "Alkohol", M.pts.alc == null ? "nicht erfasst" : `Ø ${fmt1(M.alc)} ${Math.abs(M.alc - 1) < 0.05 ? "Glas" : "Gläser"} pro Woche · bis ${MB.alcOk} kaum ein Unterschied`);
  h += row("crea", "Creatin", M.pts.crea == null ? "nicht erfasst" : `an ${M.cr.k} von ${M.cr.c} Tagen · voll ab etwa 6 Tagen pro Woche`);
  if (sw) h += `<div class="small muted num" style="border-top:1px solid var(--line);padding-top:12px"><b>Punkte × Anteil:</b> ${[["prot", "Eiweiß"], ["kg", "Gewichtstrend"], ["sleep", "Schlaf"], ["alc", "Alkohol"], ["crea", "Creatin"]].filter(([k]) => M.pts[k] != null).map(([k, n]) => `${n} ${fmt1(M.pts[k] * share(k) / 100)}`).join(" + ")} = <b>${fmt(M.G)}</b>${M.pts.kg == null ? `<br>Sobald der Gewichtstrend zählt, bekommt er ${MB.w.kg} % und die anderen geben entsprechend ab.` : ""}</div>`;
  h += `</div></section>`;
  const H = mbHist();
  if (H.length > 1) h += `<section><div class="sechead"><h3>Verlauf</h3><span class="small muted">je 14 Tage, wöchentlich</span></div><div class="sheetcard" style="gap:8px"><div class="htip small muted num" aria-live="polite">Antippen zeigt den Stand einer Woche.</div>${lineChart(H, { label: `Muskelaufbau-Score von ${fmt(H[0].v)} auf ${fmt(M.score)}`, unit: "Score", area: true, minSpan: 20, guides: [{ v: 70, label: "sehr gut" }] })}</div></section>`;
  h += `<details${UI.mbInfo ? " open" : ""} data-ui="mbInfo" style="margin-top:14px"><summary class="small muted" style="cursor:pointer">So wird gerechnet</summary><div class="small muted" style="display:grid;gap:8px;margin-top:8px">
    <div><b>Score = Trainingsreiz × (40 % + 60 % × Grundlagen).</b> Ohne Reiz baut auch perfektes Essen keinen Muskel auf, darum wird malgenommen. Der Score ändert keine Level, keine XP und kein Gold.</div>
    <div><b>Training:</b> Jeder Muskel hat eine Kurve mit abnehmendem Zuwachs: ${(S.settings.mbLow ? [3, 4, 6, 8, 11] : [4, 6, 9, 12, 16]).map((n, i) => `${n}${i ? "" : " Sätze pro Woche"} = ${fmt(mbP(n))}`).join(", ")} Punkte (angelehnt an Pelland, 67 Studien)${S.settings.mbLow ? ", umgerechnet auf geringen Volumenbedarf" : ""}. Nicht jeder profitiert von mehr Sätzen: In einer Studie mit 34 Untrainierten war der Vorteil beim Muskelwachstum nur bei 13 klar (Hammarström 2020). Große Muskeln wiegen mehr. Tiefe Kniebeugen lassen das Gesäß etwa so wachsen wie Hip Thrusts (Plotkin 2023), die Beinrückseite kaum (Kubo 2019). Überkopfdrücken zählt unter „Brust & vordere Schulter“, Waden werden nicht getrennt erfasst.</div>
    <div><b>Anteile der Grundlagen,</b> wenn alles erfasst ist: Eiweiß ${MB.w.prot} %, Gewichtstrend ${MB.w.kg} %, Schlaf ${MB.w.sleep} %, Alkohol ${MB.w.alc} %, Creatin ${MB.w.crea} %. Fehlt etwas, verteilt sich sein Anteil auf die anderen.</div>
    <div><b>Eiweiß:</b> voll ab 1,6 g/kg (Morton 2018). Fastentage zählen mit, denn dem Muskel fehlt an diesem Tag der Baustoff. In „Ernährung“ ruhen sie weiterhin.</div>
    <div><b>Energie:</b> Bei etwa 500 kcal Defizit am Tag bleibt der Zuwachs im Schnitt aus (Murphy & Koehler 2022). Mehr als etwa 0,5 % Zunahme pro Woche bringt vor allem Fett (Helms 2023). In den ersten Wochen mit Creatin kommen oft 1–2 kg Wasser dazu, dann sieht der Trend besser aus, als er ist.</div>
    <div><b>Schlaf:</b> Eine Nacht ohne Schlaf senkte die Muskelaufbau-Rate um 18 % (Lamon 2021). <b>Alkohol:</b> Etwa 12 Gläser nach dem Training senkten sie um 24–37 % (Parr 2014). <b>Creatin:</b> mit Krafttraining im Schnitt +1,1 kg fettfreie Masse, ein Teil davon Wasser (Delpino 2022).</div>
    <div><b>Zone 2</b> zählt nicht mit, sie stört den Aufbau laut Schumann 2022 nicht. Die Anteile und die 40 % sind eine Einschätzung, die Studien geben dafür keine festen Zahlen her.</div></div></details>`;
  return h;
}
