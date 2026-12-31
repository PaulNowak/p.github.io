/* ========== Muster (3.228, Pauls Wunsch, 30.12.2026) ==========
   „Muster in deinen Daten“: Was haben gute Tage, guter Schlaf und konzentrierte Arbeitstage gemeinsam? Alles aus dem eigenen Verlauf, nur auf dem Gerät.
   Regeln, damit nichts behauptet wird, was die Daten nicht hergeben:
   - Kein Zirkelschluss: „Guter Tag“ = Ø der Tagesziele OHNE die Ziele, in denen der geprüfte Punkt selbst steckt (ex), also z. B. Schlaf gegen den Rest des Tages.
   - Zeitlich davor: Verglichen wird, was vorher war (letzte Nacht, gestern, Vormittag), oder etwas anderes am selben Tag.
   - Wochenende und langsamer Trend sind herausgerechnet (lineare Regression), sonst sähe jede allgemeine Besserung wie ein Zusammenhang aus.
   - Prüfgröße: Rang-Korrelation der bereinigten Werte. Ähneln sich aufeinanderfolgende Tage, zählen sie als weniger Tage (mzNeff).
   - Viele Fragen gleichzeitig: Korrektur nach Benjamini-Hochberg über alle Paare. „Deutlich“ q ≤ 5 %, „Hinweis“ q ≤ 20 % (etwa einer von fünf ist Zufall).
   - Mindestens MZ.minN Tage und MZ.minG Tage je Gruppe, sonst „noch zu wenig Tage“. Ohne Ergebnis sagt die App das auch so. */
const MZ = { days: 180, minE: 5, minN: 21, minG: 6, q1: 0.05, q2: 0.2 };

/* ---------- Statistik ---------- */
function mzRank(a) { const ix = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), r = new Array(a.length); for (let i = 0; i < ix.length;) { let j = i; while (j + 1 < ix.length && ix[j + 1][0] === ix[i][0]) j++; for (let k = i; k <= j; k++) r[ix[k][1]] = (i + j) / 2 + 1; i = j + 1; } return r; }
/* Reste einer Regression von y auf die Spalten X (mit Achsenabschnitt); Spalten ohne Streuung fallen weg */
function mzResid(y, X) {
  const n = y.length, mean = a => a.reduce((s, v) => s + v, 0) / n, B = []; let r = y.map(v => v - mean(y));
  for (const x of X) { let c = x.map(v => v - mean(x)); for (const b of B) { const d = c.reduce((s, v, i) => s + v * b[i], 0); c = c.map((v, i) => v - d * b[i]); } const L = Math.sqrt(c.reduce((s, v) => s + v * v, 0)); if (L > 1e-9 * Math.sqrt(n)) B.push(c.map(v => v / L)); }
  for (const b of B) { const d = r.reduce((s, v, i) => s + v * b[i], 0); r = r.map((v, i) => v - d * b[i]); }
  return { r, k: B.length };
}
const mzCorr = (a, b) => { const s = (p, q) => p.reduce((t, v, i) => t + v * q[i], 0), d = Math.sqrt(s(a, a) * s(b, b)); return d > 1e-12 ? s(a, b) / d : 0; };   // a, b haben Mittelwert 0
/* Ähnlichkeit benachbarter Tage (nur echte Nachbarn) → wirksame Zahl unabhängiger Tage */
function mzNeff(rx, ry, days) {
  const ac = r => { let s = 0, m = 0; const v = r.reduce((t, x) => t + x * x, 0) / r.length; for (let i = 1; i < r.length; i++) if (Math.round((days[i] - days[i - 1]) / DAY) === 1) { s += r[i] * r[i - 1]; m++; } return m > 5 && v > 0 ? clamp(s / m / v, -0.95, 0.95) : 0; };
  const a = Math.max(0, ac(rx) * ac(ry)); return rx.length * (1 - a) / (1 + a);
}
/* zweiseitiger p-Wert der t-Verteilung über die unvollständige Betafunktion (Kettenbruch) */
function mzP(t, df) {
  if (!(df > 0)) return 1; const x = df / (df + t * t), a = df / 2, b = 0.5; if (x >= 1) return 1; if (x <= 0) return 0;
  const lg = z => { const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953]; let y = z, q = z + 5.5; q -= (z + 0.5) * Math.log(q); let s = 1.000000000190015; for (const c of g) s += c / ++y; return -q + Math.log(2.5066282746310005 * s / z); };
  const cf = (a, b, x) => { let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < 1e-30 ? 1e-30 : d); let h = d; for (let m = 1; m < 200; m++) { for (const e of [m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)), -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1))]) { d = 1 + e * d; if (Math.abs(d) < 1e-30) d = 1e-30; c = 1 + e / c; if (Math.abs(c) < 1e-30) c = 1e-30; d = 1 / d; h *= d * c; } if (Math.abs(d * c - 1) < 1e-10) break; } return h; };
  const bt = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x));
  return clamp(x < (a + 1) / (a + b + 2) ? bt * cf(a, b, x) / a : 1 - bt * cf(b, a, 1 - x) / b, 0, 1);
}
/* Ein Paar prüfen: x = Punkt, y = Ergebnis, days = Tage (sortiert), noWe: Wochenende nicht herausrechnen (der Punkt ist selbst das Wochenende) */
function mzTest(x, y, days, noWe) {
  const n = x.length, X = (noWe ? [] : [days.map(d => wdOf(d) >= 5 ? 1 : 0)]).concat([days]);
  const a = mzResid(mzRank(x), X), b = mzResid(mzRank(y), X), r = clamp(mzCorr(a.r, b.r), -0.9999, 0.9999), df = mzNeff(a.r, b.r, days) - 2 - a.k, m = y.reduce((s, v) => s + v, 0) / n;
  return { r, p: mzP(r * Math.sqrt(Math.max(0, df) / (1 - r * r)), df), adj: mzResid(y, X).r.map(v => v + m) };
}
/* Grenze zwischen „viel“ und „wenig“: runder Wert nahe der Mitte, beide Gruppen groß genug */
function mzSplit(x, F) {
  if (F.yes) { const k = x.filter(v => v > 0).length; return Math.min(k, x.length - k) >= MZ.minG ? 0.5 : null; }
  const s = x.slice().sort((a, b) => a - b), n = s.length; let best = null;
  for (const q of [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7]) { const c = Math.ceil(s[Math.floor(q * n)] / F.st - 1e-9) * F.st, k = x.filter(v => v >= c).length, m = Math.min(k, n - k); if (m >= MZ.minG && (best == null || m > best[1] + 2)) best = [c, m]; }
  return best && best[0];
}

/* ---------- Daten je Tag ---------- */
let mzMem = { key: "" };
/* Ein Durchlauf über den Verlauf: Mengen je Aufgabe und Tag, Uhrzeiten von Schlaf, „Ins Bett“ und letzter Mahlzeit */
function mzIndex(now) {
  const src = id => new Set((S.nodes[id] && S.nodes[id].src) || []), today = dayStart(now), from = dayAdd(today, -MZ.days), D = {}, at = d => D[d] || (D[d] = { n: 0, a: {}, bed: null, caf: 0, light: 0, house: 0 });
  const bedS = src("ghBettZt"), cafS = src("ghKoffe1"), lt = lightMainTid();
  for (const mk in LOGS) for (const e of LOGS[mk]) { if (e.k !== "task" || e.t < from - DAY || !S.tasks[e.task]) continue; const d = dayStart(e.t), x = at(d), t = S.tasks[e.task], a = (+e.a || 0) * unitScale(t);
    if (t.ord) { if (!e.by) { x.house++; x.n++; } continue; }
    x.n++; x.a[e.task] = (x.a[e.task] || 0) + a;
    if (bedS.has(e.task)) { const y = at(nightKey(e.t)), h = bedHours(e.t); if (y.bed == null || h > y.bed) y.bed = h; }
    if (cafS.has(e.task)) x.caf += (+e.a > 0 ? +e.a : 1) * Math.pow(2, (e.t - d) / 3600e3 / CAF_HL);
    if (e.task === lt && e.t < d + DAY / 2) x.light += a; }
  const sum = (d, ids) => (D[d] ? ids.reduce((s, id) => s + (D[d].a[id] || 0), 0) : 0), ids = id => (S.nodes[id] && S.nodes[id].src) || [], J = k => junkPart(S.nodes.ghClean1, k), has = L => L.some(id => S.tasks[id]);
  const ok = d => d >= from && d < today && !!D[d] && D[d].n >= MZ.minE, days = Object.keys(D).map(Number).filter(ok).sort((a, b) => a - b), Y = d => dayAdd(d, -1), slMin = /^min/i.test(S.tasks[ids("ghSchDau")[0]]?.unit || "") ? 60 : 1;
  return { D, days, ok, Y, sum, ids, J, has, sleep: d => { const h = sum(d, ids("ghSchDau")) / slMin; return h > 0 ? h : null; } };
}
/* Punkte und Ergebnisse. v(d, I) → Zahl oder null; st = Rundung der Grenze; yes = ja/nein; ex = Tagesziele, in denen der Punkt selbst steckt; w = Text der Gruppen */
const mzH = v => `${fmtAmt(Math.round(v * 10) / 10)}\u00a0h`, mzH1 = v => `${v.toFixed(1).replace(".", ",")}\u00a0h`, mzClk = v => `${fmtClock(v)}\u00a0Uhr`;
function mzDefs() {
  const sport = (d, I) => (I.sum(d, [setMainTid()].filter(Boolean)) >= 3 || I.sum(d, [zoneMainTid()].filter(Boolean)) >= 15 ? 1 : 0), dv = typeof devTid === "function" ? devTid() : null, wk = d => dv && !devOff(d) && wdOf(d) < 5 && d >= devStart(), heat = typeof heatTid === "function" ? heatTid() : null, prev = f => (d, I) => (I.ok(I.Y(d)) ? f(I.Y(d), I) : null);
  const F = {
    sleep: { n: "Schlaf letzte Nacht", ex: ["ghSchDau"], st: 0.5, f: mzH, v: (d, I) => I.sleep(d) },
    bedY: { n: "Einschlafzeit am Abend davor", st: 0.25, f: mzClk, lo: "früher als", hi: "ab", v: (d, I) => { const x = I.D[I.Y(d)]; return x && x.bed; } },
    light: { n: "Tageslicht am Vormittag", ex: ["ghLicht1"], st: 5, f: v => `${fmt(v)}\u00a0min`, on: I => !!lightMainTid(), v: (d, I) => I.D[d].light },
    sport: { n: "Training am selben Tag", ex: ["ghLymph1"], yes: ["mit Training", "ohne"], v: sport },
    sportY: { n: "Training am Vortag", yes: ["Training gestern", "kein Training"], v: prev(sport) },
    cafY: { n: "Koffein am Vortag", st: 1, f: mzClk, lo: "wirkt bis vor", hi: "wirkt wie Kaffee ab", v: prev((d, I) => (I.D[d].caf > 0 ? Math.max(6, CAF_HL * Math.log2(I.D[d].caf)) : 6)) },
    alkY: { n: "Alkohol am Vortag", yes: ["mit Alkohol", "ohne"], on: I => I.has(I.J(2)), v: prev((d, I) => (I.sum(d, I.J(2)) > 0 ? 1 : 0)) },
    sweetY: { n: "Süßes am Vortag", st: 5, f: v => `${fmt(v)}\u00a0g`, on: I => I.has(I.J(0)), v: prev((d, I) => I.sum(d, I.J(0))) },
    house: { n: "Haus-Aufgaben am selben Tag", st: 1, f: v => fmt(v), v: (d, I) => I.D[d].house },
    work: { n: `${DEV.name} am selben Tag`, st: 0.5, f: mzH, on: () => !!dv, v: (d, I) => (wk(d) ? I.sum(d, [dv]) : null) },
    we: { n: "Wochenende", yes: ["Sa und So", "Mo bis Fr"], we: 1, v: d => (wdOf(d) >= 5 ? 1 : 0) },
    bed: { n: "Einschlafzeit", st: 0.25, f: mzClk, lo: "früher als", hi: "ab", v: (d, I) => I.D[d].bed },
    caf: { n: "Koffein", st: 1, f: mzClk, lo: "wirkt bis vor", hi: "wirkt wie Kaffee ab", v: (d, I) => (I.D[d].caf > 0 ? Math.max(6, CAF_HL * Math.log2(I.D[d].caf)) : 6) },
    alk: { n: "Alkohol", yes: ["mit Alkohol", "ohne"], on: I => I.has(I.J(2)), v: (d, I) => (I.sum(d, I.J(2)) > 0 ? 1 : 0) },
    sweet: { n: "Süßes", st: 5, f: v => `${fmt(v)}\u00a0g`, on: I => I.has(I.J(0)), v: (d, I) => I.sum(d, I.J(0)) },
    meal: { n: "Letzte Mahlzeit vor dem Schlaf", st: 0.5, f: mzH, v: d => { const m = mealLast(d); if (m == null) return null; return Math.max(0, mealBed(d).h - m); } },
    heat: { n: "Sauna oder heißes Bad", yes: ["mit Wärme", "ohne"], on: () => !!heat, v: (d, I) => (I.sum(d, [heat]) > 0 ? 1 : 0) }
  };
  return [
    { id: "tag", n: "Guter Tag", sub: "Ø der übrigen Tagesziele", f: v => `${fmt(v)}\u00a0%`, min: 2, F: [F.sleep, F.bedY, F.light, F.sport, F.sportY, F.cafY, F.alkY, F.sweetY, F.house, F.work, F.we],
      y: (d, I, ex) => { if (typeof isFastDay === "function" && isFastDay(d)) return null; const g = dayGoalInfo(d).g.filter(x => !ex.includes(x[0]) && x[0] !== "fast"); return g.length >= 4 ? 100 * g.reduce((s, x) => s + x[1], 0) / g.length : null; } },
    { id: "schlaf", n: "Langer Schlaf", sub: "Schlafdauer in der Nacht danach", f: mzH1, min: 0.15, F: [F.bed, F.caf, F.meal, F.alk, F.sweet, F.sport, F.light, F.work, F.heat, Object.assign({}, F.we, { yes: ["Nacht nach Sa, So", "Nacht nach Mo bis Fr"] })],
      y: (d, I) => (I.D[dayAdd(d, 1)] ? I.sleep(dayAdd(d, 1)) : null) },
    dv && { id: "arbeit", n: DEV.name, sub: "Stunden am Arbeitstag", f: mzH1, min: 0.25, F: [F.sleep, F.bedY, F.light, F.sportY, F.alkY, F.sweetY, F.house], y: (d, I) => (wk(d) ? I.sum(d, [dv]) : null) }
  ].filter(Boolean);
}
/* Alle Paare rechnen. Stufe lv: 2 deutlich, 1 Hinweis, 0 nichts Klares, −1 zu wenig Tage */
function mzCalc(now = Date.now()) {
  const I = mzIndex(now), out = [], all = [];
  for (const O of mzDefs()) for (const F of O.F) {
    if (F.on && !F.on(I)) continue; const x = [], y = [], ds = [];
    for (const d of I.days) { const a = F.v(d, I); if (a == null || !isFinite(a)) continue; const b = O.y(d, I, F.ex || []); if (b == null || !isFinite(b)) continue; x.push(a); y.push(b); ds.push(d); }
    const R = { o: O.id, O, F, n: x.length, lv: -1 }; out.push(R);
    if (x.length < MZ.minN) { R.miss = MZ.minN - x.length; continue; }
    const c = mzSplit(x, F); if (c == null) { R.few = 1; continue; }
    const T = mzTest(x, y, ds, F.we), hi = [], lo = []; x.forEach((v, i) => (v >= c ? hi : lo).push(T.adj[i])); const m = a => a.reduce((s, v) => s + v, 0) / a.length;
    Object.assign(R, { lv: 0, r: T.r, p: T.p, c, hi: m(hi), lo: m(lo), nh: hi.length, nl: lo.length }); all.push(R);
  }
  all.sort((a, b) => a.p - b.p); let q = 1; for (let i = all.length - 1; i >= 0; i--) { q = Math.min(q, all[i].p * all.length / (i + 1)); all[i].q = q; }
  for (const R of all) R.lv = Math.sign(R.hi - R.lo) !== Math.sign(R.r) || Math.abs(R.hi - R.lo) < R.O.min ? 0 : R.q <= MZ.q1 ? 2 : R.q <= MZ.q2 ? 1 : 0;   // Gruppen und Rang-Korrelation müssen dasselbe sagen, und der Unterschied muss spürbar sein (min)
  const wd = [...Array(7)].map(() => []); for (const d of I.days) wd[wdOf(d)].push(100 * dayGoalInfo(d).avg);
  return { R: out, n: I.days.length, tests: all.length, wd: wd.map(a => ({ n: a.length, v: a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0 })), first: I.days[0] };
}
function mzGet() { const b = dayBuckets(), now = Date.now(), key = [dayStart(now), Object.keys(b).length, Object.entries(b).reduce((s, [d, x]) => (+d < dayStart(now) ? (s * 31 + x[0] * 7 + x[1] + Math.round(x[2] * 100)) % 1e12 : s), 7)].join("|"); if (mzMem.key !== key || mzMem.S !== S) mzMem = { key, S, v: mzCalc(now) }; return mzMem.v; }   // heutige Einträge ändern nichts, darum nur volle Tage im Schlüssel

/* ---------- Anzeige ---------- */
const mzGrp = (F, c, hi) => F.yes ? F.yes[hi ? 0 : 1] : hi ? `${F.hi || "ab"} ${F.f(c)}` : `${F.lo || "unter"} ${F.f(c)}`;
function mzRow(R) {
  const { O, F } = R, up = R.hi > R.lo, mx = Math.max(R.hi, R.lo, 1e-9), bar = (hi) => { const v = hi ? R.hi : R.lo, best = hi === up; return `<div class="mzb"><span class="small">${esc(mzGrp(F, R.c, hi))}</span><span class="mzt"><i style="width:${clamp(100 * v / mx, 2, 100).toFixed(1)}%;${best ? "" : "opacity:.42"}"></i></span><b class="num small" style="text-align:right">${O.f(v)}</b><span class="muted num mzn">${hi ? R.nh : R.nl} T</span></div>`; };
  return `<div class="mzr"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="min-width:0;overflow-wrap:anywhere">${esc(F.n)}</b><span class="mzl${R.lv === 2 ? " on" : ""}">${R.lv === 2 ? "deutlich" : "Hinweis"}</span></div>${up ? bar(true) + bar(false) : bar(false) + bar(true)}</div>`;
}
/* Ein Satz zum Fund, z. B. „Schlaf letzte Nacht, ab 7 h: 67 % statt 60 % der übrigen Tagesziele“ */
function mzLead(R) { const a = Math.max(R.hi, R.lo), b = Math.min(R.hi, R.lo); return `<b>${esc(R.F.n)}, ${esc(mzGrp(R.F, R.c, R.hi > R.lo))}:</b> ${R.o === "tag" ? `${fmt(a)}\u00a0% statt ${fmt(b)}\u00a0% der übrigen Tagesziele` : `${fmt((a - b) * 60)} Minuten mehr ${R.o === "schlaf" ? "Schlaf" : esc(R.O.n)}`}`; }
function viewMuster() {
  let M; try { M = mzGet(); } catch (e) { console.error(e); return `<div class="empty">Die Auswertung ist gerade nicht möglich.</div>`; }
  const hit = M.R.filter(r => r.lv > 0).sort((a, b) => b.lv - a.lv || (b.o === "tag") - (a.o === "tag") || a.q - b.q), top = hit.filter(r => r.lv === 2), need = MZ.minN - M.n;
  let h = `<div class="sheetcard" style="gap:8px"><div class="eyebrow">Was gute Tage gemeinsam haben</div>${M.n < MZ.minN ? `<div><b>Noch zu wenig Tage.</b> Ab ${MZ.minN} Tagen mit Einträgen geht es los, es ${need === 1 ? "fehlt noch 1 Tag" : `fehlen noch ${need} Tage`}.</div>`
    : hit.length ? `<div style="display:grid;gap:6px">${(top.length ? top : hit).slice(0, 3).map(r => `<div>${mzLead(r)}</div>`).join("")}</div>${top.length ? "" : `<div class="small muted">Bisher nur Hinweise. Mit mehr Tagen zeigt sich, was davon bleibt.</div>`}`
      : `<div><b>Noch kein belastbares Muster.</b> Kein Punkt hebt sich klar vom Zufall ab.</div>`}
    <div class="small muted num">${M.n} Tage ausgewertet${M.first ? ` seit ${fmtShort(M.first)}` : ""}${M.tests ? ` · ${M.tests} Zusammenhänge geprüft` : ""}</div></div>`;
  for (const O of mzDefs()) { const L = hit.filter(r => r.o === O.id); if (!L.length) continue;
    h += `<section><div class="sechead"><h3>${esc(O.n)}</h3><span class="small muted">${esc(O.sub)}</span></div><div class="sheetcard" style="gap:16px">${L.map(mzRow).join("")}</div></section>`; }
  if (M.n >= 14) { const mx = Math.max(...M.wd.map(x => x.v), 1);
    h += `<section><div class="sechead"><h3>Wochentage</h3><span class="small muted">Ø Tagesziele</span></div><div class="sheetcard"><div class="mzw" role="img" aria-label="${M.wd.map((x, i) => `${WD[i]} ${x.n ? fmt(x.v) + " Prozent" : "keine Daten"}`).join(", ")}">${M.wd.map((x, i) => `<div><b class="num small">${x.n ? fmt(x.v) : "–"}</b><span class="mzc"><i style="height:${x.n ? clamp(100 * x.v / mx, 3, 100).toFixed(1) : 0}%"></i></span><span class="small muted">${WD[i]}</span></div>`).join("")}</div></div></section>`; }
  const none = M.R.filter(r => r.lv === 0), few = M.R.filter(r => r.lv < 0), li = (L, f) => mzDefs().map(O => { const K = L.filter(r => r.o === O.id); return K.length ? `<div><b>${esc(O.n)}:</b> ${K.map(f).join(" · ")}</div>` : ""; }).join("");
  if (none.length) h += `<details class="sheetcard mzd" style="margin-top:14px"><summary><b>Ohne klaren Zusammenhang</b> <span class="muted num">(${none.length})</span></summary><div class="small muted" style="display:grid;gap:8px;margin-top:10px">${li(none, r => esc(r.F.n))}</div></details>`;
  if (few.length && M.n >= MZ.minN) h += `<details class="sheetcard mzd" style="margin-top:10px"><summary><b>Noch zu wenig Tage</b> <span class="muted num">(${few.length})</span></summary><div class="small muted" style="display:grid;gap:8px;margin-top:10px">${li(few, r => `${esc(r.F.n)} (${r.miss ? `noch ${r.miss}` : "zu selten oder fast immer"})`)}</div></details>`;
  h += `<details class="sheetcard mzd erk" style="margin-top:10px"><summary><b>So liest du das</b></summary><div class="small muted" style="display:grid;gap:8px;margin-top:10px">
    <div><b>Zusammenhang ist keine Ursache.</b> Willst du es wissen, ändere zwei Wochen lang nur diese eine Sache.</div>
    <div><b>Deutlich</b> heißt: höchstens etwa jeder zwanzigste solche Fund ist Zufall. Bei einem <b>Hinweis</b> ist es bis zu jeder fünfte.</div>
    <div><b>Guter Tag</b> zählt nur die übrigen Tagesziele. Bei „Schlaf letzte Nacht“ ist das Schlafziel selbst also nicht dabei.</div>
    <div>Wochenende und langsame Trends sind herausgerechnet. Gezählt werden volle Tage mit mindestens ${MZ.minE} Einträgen der letzten ${MZ.days} Tage. „T“ steht für Tage.</div></div></details>`;
  return h;
}
