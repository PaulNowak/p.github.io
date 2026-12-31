/* ========== Wasserfasten (2.45, Pauls Wunsch „im Optimalfall einmal die Woche 36 h, alle 3 Tage sinnvoll möglich,
   immer Bonus und keine Pflicht“) ==========
   - Bonus obendrauf: Gesundheit bekommt bis zu +5 Level (FAST.max), nie einen Abzug. Wer nicht fastet, steht wie vorher.
   - Wert eines Fastens nach Dauer: unter 16 h 0 (normales Intervallfasten) · 16 h 0,3 · 24 h 0,6 · 36 h 1. Länger zählt nicht mehr.
   - Woche (Mo–So, nach dem Ende des Fastens): bestes Fasten voll, jedes weitere halb, höchstens 1,5 – eine verpasste Woche lässt sich nachholen.
   - Ein Fasten zählt nur nach mindestens 36 h Essen seit dem letzten gezählten (36 h fasten + 36 h essen = alle 3 Tage). Öfter bringt nichts.
   - Bonus = 5 × Schnitt der letzten 4 Wochen (laufende Woche zählt, sobald sie besser ist als die 5. zurück), höchstens 100 %.
     Eine Woche mit 36 h ≈ +1,25 Level Gesundheit ≈ +0,4 Charakter-Level, das gibt beim Beenden die XP.
   - Fastentage (≥ 16 h eines Kalendertags gefastet; ein laufendes Fasten ab spätestens 8 Uhr zählt für heute):
     Eiweiß, Ballaststoffe, Obst & Gemüse und nicht genommene Nahrungsergänzung ruhen. Sie zählen weder in den Tageszielen
     noch im 28-Tage-Schnitt. Wasser zählt weiter.
   - Erfassung: „Starten“ merkt die Startzeit (S.fast.start), „Beenden“ trägt die Dauer in Stunden ein (Eintrag zur Endzeit).
   Evidenz: Stekovic et al., Cell Metab 2019 – 36 h fasten / 12 h essen über 4 Wochen bei gesunden Normalgewichtigen:
   sicher, weniger Bauchfett, bessere Herz-Kreislauf-Marker. Längeres Fasten (> 72 h) nur mit ärztlicher Begleitung.
   2.74 (Pauls Wunsch): Bonus bis +10 statt +5. Saftfasten 🥕 (frische Gemüse- und Obstsäfte, Gemüsebrühe; Menge frei, Pauls Wahl)
   zählt ×0,5 der gleichen Dauer (2.77, Paul; 2.74: ×0,75; ab 2.78 linear, siehe unten) – die Belege für 36 h stammen vom reinen Wasserfasten, Saft liefert Zucker und bremst
   den Wechsel in die Ketose, und Saftfasten ist flexibler (lässt sich länger am Stück machen).
   Grenze: nur Saft höchstens +5; jedes Wasserfasten im Zeitraum (laufende + 4 Wochen) hebt sie anteilig nach Anzahl bis +10.
   2.78 (Paul: „Saftfasten linear vom Bonus zählen, bis der maximale Bonus erreicht ist“): Saft zählt je Stunde gleich (ab 2.79 erst ab 24 h am Stück, Paul),
   ohne Grenze bei 36 h: Wert = 0,5 × h ÷ 36, in der Woche voll addiert (nicht „weitere halb“, keine Wochengrenze). 36 h = 0,5 Wochenwert = +1,25,
   144 h (6 Tage) in 4 Wochen = +5 (Grenze nur Saft). Damit zählt die Fastenzeit, nicht ihre Verteilung: 1× pro Woche 36 h und 1× pro Monat 6 Tage
   sind beide ≈ 21 % der Zeit und bringen beide +5. Abstand 36 h bleibt. Ärztliche Begleitung bei Saft ab 10 Tagen (ÄGHE: 7–10 Tage für Gesunde).
   Der Schalter 🥕 bleibt eingestellt (S.fast.juice) und gilt für das laufende bzw. nächste Fasten; Einträge tragen e.juice. */
const FAST = { max: 10, juice: 0.5, gap: 36, minH: 16, dayH: 16, partH: 8, curve: [[16, 0.3], [24, 0.6], [36, 1]], weekCap: 1.5, extra: 0.5, long: 72, longJ: 240, minJ: 24, rx: /^(wasser ?)?fasten\b/i };
const FAST_NEUTRAL = ["ghEiweis", "ghBallas", "ghObstGe", "ghVitami"];
const fastTid = () => { if (!S) return null; if (S.tasks.tghFasten) return "tghFasten"; const t = Object.values(S.tasks).find(x => FAST.rx.test(x.name || "")); return t ? t.id : null; };
const fastCredit = h => h < FAST.minH - 1e-9 ? 0 : h >= 36 ? 1 : curveAt(FAST.curve, h);
const fastCreditOf = (h, j) => j ? (h < FAST.minJ - 1e-9 ? 0 : FAST.juice * h / 36) : fastCredit(h);   // Saft linear (2.78), ab 24 h (2.79)
const fastMin = j => j ? FAST.minJ : FAST.minH;
const FAST_JFULL = 4 * 36;   // Stunden Saft in 4 Wochen für den vollen Saft-Bonus (0,5 × 144 ÷ 36 = 2 = 4 Wochen × 0,5)
const fastRun = () => S && S.fast && S.fast.start ? S.fast.start : null;
let fastCache = { k: "" };
/* Abgeschlossene Fasten (sortiert nach Ende) mit Wert c; close = zu dicht am letzten gezählten */
function fastBuild(extra) {
  const tid = fastTid(), list = [];
  if (tid) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && +e.a > 0) list.push({ id: e.id, e: e.t, s: e.t - e.a * 3600e3, h: +e.a, j: !!e.juice });
  if (extra) list.push(extra);
  list.sort((a, b) => a.e - b.e);
  let last = null;
  for (const f of list) { f.c = fastCreditOf(f.h, f.j); f.close = f.c > 0 && last != null && f.s - last < FAST.gap * 3600e3 - 60000; if (f.close) f.c = 0; if (f.c > 0) last = f.e; }
  return list;
}
function fastList() {
  const tid = fastTid(), key = `${ver}|${tid}`;
  if (fastCache.k === key && fastCache.S === S) return fastCache.v;
  const list = fastBuild();
  fastCache = { k: key, S, v: list };
  return list;
}
const fastLastCounted = (before = Infinity) => { let r = null; for (const f of fastList()) if (f.c > 0 && f.e <= before) r = f; return r; };
/* Wochenwert k Wochen zurück (0 = laufende Woche) */
function fastWeek(k, now = Date.now(), L = fastList()) {
  const ws = weekAdd(weekStart(now), -k), we = weekAdd(ws, 1), fs = L.filter(f => f.e >= ws && f.e < we && f.e <= now && f.c > 0);
  const cs = fs.filter(f => !f.j).map(f => f.c).sort((a, b) => b - a), jv = fs.filter(f => f.j).reduce((a, f) => a + f.c, 0);   // Saft voll addiert (2.78)
  return (cs.length ? Math.min(FAST.weekCap, cs[0] + FAST.extra * cs.slice(1).reduce((a, b) => a + b, 0)) : 0) + jv;
}
/* Grenze des Schnitts: FAST.juice (0,5) bei reinem Saftfasten, 1 bei reinem Wasserfasten, dazwischen nach Anzahl der gezählten Fasten */
function fastCap(now = Date.now(), L = fastList()) {
  const from = weekAdd(weekStart(now), -4); let w = 0, j = 0;
  for (const f of L) if (f.c > 0 && f.e >= from && f.e <= now) { if (f.j) j++; else w++; }
  return w + j ? FAST.juice + (1 - FAST.juice) * w / (w + j) : 1;
}
const fastJuice = () => !!(S && S.fast && S.fast.juice);
const fastFac = j => j ? FAST.juice : 1;
let fastJuiceNext = false;   // logFast → logTask: Eintrag als Saftfasten markieren, bevor die XP gerechnet werden
function fastTag(e) { if (fastJuiceNext && e.task === fastTid()) e.juice = 1; }
const fastChip = () => `<button type="button" class="lchip" data-act="fastjuice" aria-pressed="${fastJuice()}" aria-label="Saftfasten: frische Gemüse- und Obstsäfte, zählt ab 24 h je Stunde" title="Saftfasten">🥕</button>`;
const fastVal = (now = Date.now(), L = fastList()) => Math.min(fastCap(now, L), (fastWeek(1, now, L) + fastWeek(2, now, L) + fastWeek(3, now, L) + Math.max(fastWeek(0, now, L), fastWeek(4, now, L))) / 4);
const fastBonus = (now = Date.now(), L) => Math.round(FAST.max * fastVal(now, L || fastList()) * 100) / 100;
/* Bonus jetzt, wenn dieses Fasten (Beginn s, Ende e) eingetragen wäre – für die Vorschau (2.78) */
const fastBonusIf = (s, e, j) => fastBonus(Date.now(), fastBuild({ id: "prev", e, s, h: (e - s) / 3600e3, j: !!j }));
const fastLongTxt = j => j ? "Über 10 Tage nur mit ärztlicher Begleitung." : "Über 72 h nur mit ärztlicher Begleitung.";
/* Stunden eines Kalendertags, die gefastet wurden */
function fastDayCover(d0, now = Date.now()) {
  const a = d0, b = d0 + DAY; let c = 0;
  for (const f of fastList()) if (f.e > a && f.s < b && f.s <= now) c += Math.min(b, f.e, now) - Math.max(a, f.s);
  const r = fastRun();
  if (r && r < b && r <= now) { if (dayStart(now) === d0 && r <= d0 + 8 * 3600e3) return 24; c += Math.max(0, Math.min(b, now) - Math.max(a, r)); }
  return c / 3600e3;
}
const isFastDay = (d0, now = Date.now()) => fastDayCover(d0, now) >= FAST.dayH - 1e-9;
/* 2.76 (Pauls Wunsch „leichter positiver Effekt auf die Tagesziele“): Fasten ist ein zusätzliches, erfülltes Tagesziel
   am Fastentag (≥ 16 h des Tages) und am Tag, an dem ein gezähltes Fasten endet (Wasser und Saft gleich). Nie ein offenes Ziel an anderen Tagen.
   Wirkung bei 1× 36 h pro Woche (So 20 – Di 8 Uhr): Mo und Di je ein erfülltes Ziel mehr ≈ +1,4 Prozentpunkte Tagesziele im Wochenschnitt. */
/* 2.79: nur gezählte Fasten (c > 0) oder ein laufendes, das nicht zu dicht ist – ein 20-h-Saftfasten ohne Wert gibt kein Tagesziel */
function fastGoalDay(d0, now = Date.now()) {
  const a = d0, b = d0 + DAY; let c = 0;
  for (const f of fastList()) if (f.c > 0 && f.e <= now) { if (dayStart(f.e) === d0) return true; if (f.e > a && f.s < b) c += Math.min(b, f.e) - Math.max(a, f.s); }
  const r = fastRun();
  if (r && r < b && r <= now) { const l = fastLastCounted(now); if (!(l && r - l.e < FAST.gap * 3600e3 - 60000)) { if (dayStart(now) === d0 && r <= d0 + 8 * 3600e3) return true; c += Math.max(0, Math.min(b, now) - Math.max(a, r)); } }
  return c / 3600e3 >= FAST.dayH - 1e-9 || fastPartCover(d0, now) >= FAST.partH - 1e-9;   // 3.05: auch Teil-Fastentag (≥ 8 h)
}
/* 3.05 (Pauls Wunsch): Teil-Fastentag. Bisher half ein Fasten dem Starttag nicht, wenn es erst tagsüber begann (z. B. ab 10 Uhr = 14 h des Tages,
   unter 16 h) – Essensziele blieben offen und das Fasten-Tagesziel fehlte. Jetzt: Deckt ein gezähltes Fasten (Wert > 0) oder ein laufendes, das
   nicht zu dicht ist, mindestens 8 h des Tages (ein laufendes bis Mitternacht gerechnet, also Start bis 16 Uhr), dann
   - ist das Fasten-Tagesziel erfüllt und
   - ruhen offene Essensziele (Eiweiß, Ballaststoffe, Obst & Gemüse, Nahrungsergänzung); was schon erfüllt ist, zählt weiter („das Beste aus beiden“).
   Bricht man ein laufendes Fasten vor 16 h (Saft 24 h) ab, fällt das wieder weg. Volle Fastentage (≥ 16 h) wie bisher. */
function fastPartCover(d0, now = Date.now()) {
  const a = d0, b = d0 + DAY; let c = 0;
  for (const f of fastList()) if (f.c > 0 && f.e > a && f.s < b && f.s <= now) c += Math.min(b, f.e) - Math.max(a, f.s);
  const r = fastRun();
  if (r && r < b && r <= now) { const l = fastLastCounted(now); if (!(l && r - l.e < FAST.gap * 3600e3 - 60000)) c += b - Math.max(a, r); }
  return c / 3600e3;
}
const isFastPart = (d0, now = Date.now()) => !isFastDay(d0, now) && fastPartCover(d0, now) >= FAST.partH - 1e-9;
function fastPartSet(from, to) {
  const out = new Set(); if (!fastList().length && !fastRun()) return out;
  for (let d = dayStart(from); d <= to; d = dayAdd(d, 1)) if (isFastPart(d, to)) out.add(d);
  return out;
}
/* Fastentage im Zeitraum [from, to] als Menge von Tagesanfängen (Zahlen) */
function fastDaySet(from, to) {
  const out = new Set(); if (!fastList().length && !fastRun()) return out;
  for (let d = dayStart(from); d <= to; d = dayAdd(d, 1)) if (isFastDay(d, to)) out.add(d);
  return out;
}
const fastFmtH = h => fmtAmt(Math.round(h * 4) / 4) + " h";
const fastWhen = t => `${WD[wdOf(t)]} ${fmtClock(hourOf(t))}`;
/* Zeile in der Ernährungs-Karte (Erledigen) */
function fastRowHtml() {
  const tid = fastTid(); if (!tid) return "";
  const r = fastRun(), now = Date.now(), fb = fastBonus(now), last = fastLastCounted(now);
  const btn = (act, label) => `<button class="btn" style="width:auto;padding:8px 12px;font-size:14px;flex:none" data-act="${act}">${label}</button>`;
  const more = `<button class="iconbtn" style="flex:none" data-act="fastsheet" aria-label="Fasten: Zeiten wählen oder nachtragen">…</button>`;
  if (r) {
    const jz = fastJuice(), h = (now - r) / 3600e3, c = fastCredit(h), close = last && r - last.e < FAST.gap * 3600e3 - 60000;
    const sub = `seit ${fastWhen(r)} Uhr · ${jz ? "zählt ab 24 h je Stunde, 6 Tage = voller Saft-Bonus" : `36 h erreicht ${fastWhen(r + 36 * 3600e3)} Uhr`}<br>${close ? "zählt nicht: weniger als 36 h Essen seit dem letzten Fasten" : h < fastMin(jz) ? `zählt ab ${fastMin(jz)} h (${fastWhen(r + fastMin(jz) * 3600e3)} Uhr)` : jz ? `jetzt beenden: Bonus <b class="num">+${fmt1(fastBonusIf(r, now, true))}</b> (jetzt +${fmt1(fb)})` : `jetzt beenden = ${fmt(c * 100)} % einer Fastenwoche`}${fastGoalDay(dayStart(now), now) ? " · heute Tagesziel ✓" : ""}${h > (jz ? FAST.longJ : FAST.long) ? "<br>" + fastLongTxt(jz) : ""}<span class="lchips">${fastChip()}<span>${jz ? "mit Saft · zählt ab 24 h je Stunde" : "nur Wasser · 🥕 für Saftfasten"}</span></span>`;
    return goalRow(`${jz ? "Saftfasten" : "Wasserfasten"} läuft · <span class="num">${fastFmtH(h)}</span>`, sub, Math.min(1, h / (jz ? FAST_JFULL : 36)), btn("faststop", "Beenden") + more);
  }
  const nx = last ? last.e + FAST.gap * 3600e3 : null;
  const sub = `Bonus jetzt <b class="num">+${fmt1(fb)}</b> Gesundheit<span class="erk"> (bis +${fmt(FAST.max)}, nur Saft bis +${fmt1(FAST.max * FAST.juice)}) · optimal 1× pro Woche 36 h</span><br>${last ? `zuletzt ${fastFmtH(last.h)}${last.j ? " 🥕" : ""} bis ${fastWhen(last.e)} Uhr` : "noch nie gefastet"}${nx && nx > now ? ` · nächstes zählt bei Start ab ${fastWhen(nx)} Uhr` : ""}${fastGoalDay(dayStart(now), now) ? " · heute Tagesziel ✓" : ""}<span class="erk"> · Fastentag, Endtag und ein Starttag bis 16 Uhr zählen als Tagesziel · freiwillig, kein Abzug</span><span class="lchips">${fastChip()}<span class="erk">${fastJuice() ? "nächstes Fasten mit Saft · ab 24 h je Stunde, 6 Tage = +5" : "🥕 = Saftfasten, ab 24 h je Stunde bis +5"}</span></span>`;
  return goalRow("Fasten", sub, fastVal(now), btn("faststart", "Starten") + more);
}
/* Blatt: Startzeit wählen, Fasten nachtragen oder beenden */
const dtLocal = t => { const d = new Date(t), p = x => String(x).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const dtParse = v => { const t = v ? new Date(v).getTime() : NaN; return isFinite(t) ? t : null; };
function openFastSheet() {
  const r = fastRun(), now = Date.now();
  const s0 = r || (new Date(now).getHours() >= 12 ? now : dayStart(now) - 4 * 3600e3);   // ohne laufendes Fasten: jetzt bzw. gestern 20 Uhr
  openSheet(`${sheetHead("Fasten", r ? "läuft – beenden oder Zeiten ändern" : "starten oder nachtragen")}
    <form data-form="fast" novalidate style="display:grid;gap:14px">
      <div class="field"><label for="fa-start">Beginn (letzte Mahlzeit)</label><input class="input num" type="datetime-local" id="fa-start" value="${dtLocal(s0)}" step="60"></div>
      <div class="field"><label for="fa-end">Ende (erste Mahlzeit)${r ? "" : " – leer lassen, wenn es noch läuft"}</label><input class="input num" type="datetime-local" id="fa-end" value="${r ? dtLocal(now) : ""}" step="60"></div>
      <label class="switch"><span><b>🥕 Saftfasten</b><br><span class="erk small muted">frische Gemüse- und Obstsäfte, Gemüsebrühe · zählt ab 24 h je Stunde: 24 h = +0,83, 36 h = +1,25, 6 Tage in 4 Wochen = +5</span></span><input type="checkbox" id="fa-juice" ${fastJuice() ? "checked" : ""}></label>
      <div id="fa-prev" class="preview"></div>
      <button class="btn primary" type="submit">${r ? "Beenden und eintragen" : "Übernehmen"}</button>
      ${r ? `<button class="btn" type="button" data-act="fastsetstart">Nur Beginn ändern</button><button class="btn danger" type="button" data-act="fastcancel">Fasten abbrechen (nichts eintragen)</button>` : ""}
      <div class="small muted">Wasser, gern mit etwas Salz oder Elektrolyten; beim Saftfasten dazu frische Gemüse- und Obstsäfte und Gemüsebrühe. Nicht bei Untergewicht, Diabetes-Medikamenten, Essstörung in der Vorgeschichte oder akuter Krankheit – im Zweifel ärztlich abklären. Wasser über 72 h, Saft über 10 Tage nur mit ärztlicher Begleitung; nach mehreren Tagen langsam wieder aufbauen. An Esstagen weiter genug Eiweiß.</div>
    </form>`, { kind: "fast" });
  updateFastPreview();
}
function updateFastPreview() {
  const el = $("#fa-prev"); if (!el) return;
  const s = dtParse($("#fa-start")?.value), e = dtParse($("#fa-end")?.value), now = Date.now();
  if (s == null) { el.innerHTML = `<div class="muted">Bitte einen Beginn wählen.</div>`; return; }
  if (s > now + 60000 || (e != null && e > now + 60000)) { el.innerHTML = `<div class="muted">Dieser Zeitpunkt liegt in der Zukunft.</div>`; return; }
  if (e != null && e <= s) { el.innerHTML = `<div class="muted">Das Ende liegt vor dem Beginn.</div>`; return; }
  const h = ((e ?? now) - s) / 3600e3, last = fastLastCounted(s), close = last && s - last.e < FAST.gap * 3600e3 - 60000, jz = !!$("#fa-juice")?.checked, c = close ? 0 : fastCredit(h);
  el.innerHTML = `<div><span>${e == null ? "läuft seit" : "Dauer"}</span><b class="num">${fastFmtH(h)}</b></div><div class="muted"><span>${close ? `zählt nicht: letztes Fasten endete ${fastWhen(last.e)} Uhr (weniger als 36 h Essen dazwischen)` : h < fastMin(jz) ? `unter ${fastMin(jz)} h zählt ${jz ? "Saftfasten" : "es"} noch nicht` : jz ? `Bonus danach +${fmt1(fastBonusIf(s, e ?? now, true))} (jetzt +${fmt1(fastBonus())}) · Saft zählt ab 24 h je Stunde` : `${fmt(c * 100)} % einer Fastenwoche${h > 36 ? " (mehr als 36 h zählt nicht extra)" : ""}`}</span></div>${h > (jz ? FAST.longJ : FAST.long) ? `<div class="muted">${fastLongTxt(jz)}</div>` : ""}`;
}
function logFast(s, e, juice = fastJuice()) {
  const tid = fastTid(); if (!tid) return null;
  const h = Math.round((e - s) / 3600e3 * 4) / 4;
  if (h < 1) { toast("Weniger als 1 Stunde – nichts eingetragen."); return null; }
  /* XP erst rechnen, solange das laufende Fasten noch gilt: Die Fastentage ruhen vorher wie nachher, die XP kommen nur aus dem Bonus. */
  fastJuiceNext = !!juice; let res;
  try { res = logTask(tid, h, e); } finally { fastJuiceNext = false; }
  if (res && S.fast) { delete S.fast.start; touch(); }
  /* Asket (2.53): Gold je Fasten ab 24 h, wenn es für die Gesundheit zählt */
  const en = res && res.entry, ak = perkV("asket");
  if (en && ak && h >= 24 && goldCfg().on) { const f = fastList().find(x => x.id === en.id); if (f && f.c > 0) { en.g = (en.g || 0) + Math.round(dayGold() * ak); en.asket = true; touch(); saveLog(monthKey(en.t)); } }
  saveState();
  return res;
}
function saveFastForm() {
  const s = dtParse($("#fa-start")?.value), e = dtParse($("#fa-end")?.value), now = Date.now();
  if (s == null || s > now + 60000 || (e != null && (e > now + 60000 || e <= s))) { toast("Bitte die Zeiten prüfen."); return; }
  const jz = !!$("#fa-juice")?.checked;
  if (e == null) { S.fast = Object.assign(S.fast || {}, { start: s, juice: jz }); touch(); saveState(); closeSheet(); render(); toast(`Fasten läuft seit ${fastWhen(s)} Uhr`); return; }
  if (fastRun()) S.fast.juice = jz;   // Schalter des laufenden Fastens folgt dem Blatt
  closeSheet(); afterLog(logFast(s, e, jz));
}
function fastAction(act, b) {
  const now = Date.now();
  if (act === "faststart") { S.fast = Object.assign(S.fast || {}, { start: now }); touch(); saveState(); render(); toast(`${fastJuice() ? "🥕 Saftfasten" : "Wasserfasten"} gestartet · 36 h erreicht ${fastWhen(now + 36 * 3600e3)} Uhr`); return true; }
  if (act === "fastjuice") { S.fast = Object.assign(S.fast || {}, { juice: !fastJuice() }); touch(); saveState(); render(); toast(fastJuice() ? `🥕 Saftfasten${fastRun() ? " für dieses Fasten" : " für das nächste Fasten"} · zählt ab 24 h je Stunde` : `Wasserfasten${fastRun() ? " für dieses Fasten" : ""} · zählt voll`); return true; }
  if (act === "faststop") { const r = fastRun(); if (!r) return true; if ((now - r) / 3600e3 < fastMin(fastJuice()) && !armed(b, `Unter ${fastMin(fastJuice())} h – zählt nicht. Trotzdem beenden?`)) return true; afterLog(logFast(r, now)); return true; }
  if (act === "fastsheet") { openFastSheet(); return true; }
  if (act === "fastsetstart") { const s = dtParse($("#fa-start")?.value); if (s == null || s > now + 60000) { toast("Bitte den Beginn prüfen."); return true; } S.fast = Object.assign(S.fast || {}, { start: s, juice: !!$("#fa-juice")?.checked }); touch(); saveState(); closeSheet(); render(); toast(`Beginn: ${fastWhen(s)} Uhr`); return true; }
  if (act === "fastcancel") { if (!armed(b, "Wirklich abbrechen?")) return true; if (S.fast) delete S.fast.start; touch(); saveState(); closeSheet(); render(); toast("Fasten abgebrochen, nichts eingetragen"); return true; }
  return false;
}
document.addEventListener("input", ev => { if (ev.target && (ev.target.id === "fa-start" || ev.target.id === "fa-end")) updateFastPreview(); });
document.addEventListener("change", ev => { if (ev.target && (ev.target.id === "fa-start" || ev.target.id === "fa-end" || ev.target.id === "fa-juice")) updateFastPreview(); });
/* Abzeichen */
const fastCount = (min = 0) => fastList().filter(f => f.c > 0 && f.h >= min - 1e-9).length;
BADGES.push(
  { id: "fast1", icon: "◌", name: "Klarer Körper", desc: "Einmal 36 Stunden gefastet (Wasser oder Saft)", tier: 1, val: () => fastCount(36), goal: 1 },
  { id: "fast10", icon: "◌", name: "Fastenrhythmus", desc: "10 gezählte Fasten (Wasser ab 16, Saft ab 24 Stunden)", tier: 2, val: () => fastCount(), goal: 10 },
  { id: "fast36x25", icon: "◌", name: "Asket", desc: "25-mal 36 Stunden gefastet", tier: 3, val: () => fastCount(36), goal: 25 });

/* ========== Wärme: Sauna und heißes Bad (2.57, Pauls Wunsch „für die Gesundheit und entsprechend der Studien auch als Cardio-Ersatz“) ==========
   Evidenz (Stand 12/2026):
   - Laukkanen et al., JAMA Intern Med 2015 (2.315 Männer, 20,7 Jahre, Beobachtung): 4–7 Saunagänge pro Woche gegenüber 1 →
     plötzlicher Herztod HR 0,37, tödliche KHK 0,52, tödliche Herz-Kreislauf-Erkrankung 0,50, Gesamtsterblichkeit 0,60; 2–3× etwa ein Viertel weniger.
     Sitzungen über 19 min besser als unter 11 min. Kunutsor et al. 2018: Wirkung zusätzlich zur Fitness, beides zusammen am besten.
   - Ukai et al., Heart 2020 (30.076 Japaner, 20 Jahre, Beobachtung): fast tägliches heißes Wannenbad gegenüber 0–2× pro Woche →
     Herz-Kreislauf HR 0,72, Schlaganfall 0,74; weniger Bluthochdruck.
   - Brunt et al., J Physiol 2016 (kontrolliert): 8 Wochen heißes Bad 40,5 °C, 4–5× pro Woche → Gefäßfunktion (FMD 5,6 → 10,9 %),
     weniger Gefäßsteifigkeit, niedrigerer Blutdruck – ähnlich wie bei Ausdauertraining Untrainierter.
   - Ketelhut & Ketelhut 2019: 25 min Sauna heben Puls und Blutdruck so wie ≈ 100 W auf dem Rad (moderate Belastung).
   - Lee et al., Am J Physiol 2022 (RCT): Training + 15 min Sauna 3× pro Woche verbessert Fitness, systolischen Blutdruck und Cholesterin
     mehr als Training allein.
   - Grenze: Wärme allein steigert die Ausdauerleistung (VO₂max) kaum (Meta-Analyse heißes Bad, Physiol Rep 2026: Daten dünn, uneinheitlich).
   - Schlaf: Bad oder Dusche mit 40–42,5 °C 1–2 h vor dem Schlafen, ab 10 min → schneller eingeschlafen (Haghayegh et al., Sleep Med Rev 2019).
   Umsetzung, immer Bonus und keine Pflicht:
   - Aufgabe „Sauna / heißes Bad“ in Minuten in der Wärme (Sauna ≈ 80–90 °C oder Bad ≈ 40 °C bis zur Brust).
   - Cardio-Ersatz: Wärme-Minuten zählen 1 : 1 als Zone 2, höchstens 100 min pro Woche (ein Drittel der 300 min) – Puls und Blutdruck wie
     moderates Training, aber ohne Fitnessgewinn, darum gedeckelt. Wer die Trainingsdosis schon voll hat, bekommt hier nichts dazu.
   - Gesundheit: eigener Bonus bis +2 Level (HEAT.max), weil die Wirkung in den Studien zusätzlich zur Fitness auftritt.
     Tag zählt ab 10 min Wärme, voll ab 20 min (mehrere Gänge am Tag zählen zusammen); Woche = Summe der Tage ÷ 4, höchstens 1
     (Finnland: 4–7× am besten, 2–3× etwa halb so viel); Bonus = 2 × Schnitt der letzten 4 Wochen (wie beim Fasten). */
/* 3.101 (Pauls Wunsch nach Studienvergleich): Bonus bis +4 statt +2 – Kohortenstudien mit Sterblichkeit (Laukkanen 2015, 2018) sind stärker als die Evidenz fürs Fasten (bis +10). Zone-2-Grenze bleibt 100 min, weil Wärme die Fitness kaum hebt. */
const HEAT = { max: 4, minMin: 10, fullMin: 20, perWeek: 4, zoneCap: 100, rx: /sauna|hei(ß|ss)es ?bad|warmbad|hot ?tub|whirlpool/i };
const heatTid = () => { if (!S) return null; if (S.tasks.tghWaerme) return "tghWaerme"; const t = Object.values(S.tasks).find(x => HEAT.rx.test(x.name || "")); return t ? t.id : null; };
let heatCache = { k: "" };
/* Minuten je Kalendertag (Tagesanfang → Minuten) */
function heatDays() {
  const tid = heatTid(), key = `${ver}|${tid}`;
  if (heatCache.k === key && heatCache.S === S) return heatCache.v;
  const m = new Map();
  if (tid) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && +e.a > 0) { const d = dayStart(e.t); m.set(d, (m.get(d) || 0) + +e.a); }
  heatCache = { k: key, S, v: m };
  return m;
}
const heatDayCredit = min => min < HEAT.minMin - 1e-9 ? 0 : Math.min(1, min / HEAT.fullMin);
/* Wochenwert k Wochen zurück (0 = laufende Woche, bis now) */
function heatWeek(k, now = Date.now()) {
  const ws = weekAdd(weekStart(now), -k), we = weekAdd(ws, 1); let c = 0;
  for (const [d, min] of heatDays()) if (d >= ws && d < we && d <= now) c += heatDayCredit(min);
  return Math.min(1, c / HEAT.perWeek);
}
const heatVal = (now = Date.now()) => Math.min(1, (heatWeek(1, now) + heatWeek(2, now) + heatWeek(3, now) + Math.max(heatWeek(0, now), heatWeek(4, now))) / 4);
const heatBonus = (now = Date.now()) => Math.round(HEAT.max * heatVal(now) * 100) / 100;
/* Wärme-Minuten der Woche von t bis t (für die Zone-2-Anrechnung in trainCov) */
function heatWeekMin(t = Date.now()) {   // aus dem Tages-Zwischenspeicher: schnell genug für die vielen Wochen-/Tagesrechnungen (Turnierform)
  const w0 = weekStart(t); let m = 0;
  for (const [d, min] of heatDays()) if (d >= w0 && d <= t) m += min;
  return m;
}
/* 3.202: als Zone 2 zählen die Wärme-Minuten der letzten 7 Tage (wie das Training) */
const heatZone = (t = Date.now(), w0 = dayStart(t) - 6 * DAY) => { let m = 0; for (const [d, min] of heatDays()) if (d >= w0 && d <= t) m += min; return Math.min(HEAT.zoneCap, m); };
/* Aufgabe anlegen, falls es noch keine gibt (Migration rulesV 48 und neue Charaktere) */
function ensureHeatTask() {
  if (!S || !S.tasks || heatTid()) return;
  S.tasks.tghWaerme = { id: "tghWaerme", name: "Sauna / heißes Bad", unit: "min", step: 15, tag: "ohne", links: [], count: 0, desc: "Minuten in der Wärme: Sauna (≈ 80–90 °C) oder heißes Bad (≈ 40 °C, Wasser bis zur Brust). Mehrere Gänge am Tag einzeln oder zusammen eintragen." };
}
/* Zeile in der Training-Karte (Erledigen) */
function heatRowHtml() {
  const tid = heatTid(); if (!tid) return "";
  const now = Date.now(), wm = heatWeekMin(now), hb = heatBonus(now), d0 = dayStart(now);
  let days = 0; for (const [d, min] of heatDays()) if (d >= weekStart(now) && d <= now && min >= HEAT.minMin) days++;
  const today = heatDays().get(d0) || 0;
  const sub = `diese Woche ${fmtAmt(wm)} min · ${days} von 4 Tagen mit ≥ 10 min · Bonus jetzt <b class="num">+${fmt1(hb)}</b> Gesundheit<span class="erk"> (bis +${HEAT.max})<br>zählt als Zone 2 (höchstens ${HEAT.zoneCap} min pro Woche)</span>${today ? ` · heute ${fmtAmt(today)} min` : ""}<span class="erk"> · freiwillig, kein Abzug</span>`;
  return goalRow(esc(S.tasks[tid].name), sub, heatVal(now), qBtn(tid, stepOf(tid), `+${fmtAmt(stepOf(tid))}`) + moreBtn(tid));
}

/* ========== Level-Boni im Überblick (2.58, Pauls Wunsch „die Boni allgemein und aktuell durch Sauna und Fasten in der Gesamtübersicht erkennbar machen“) ==========
   Boni kommen zusätzlich zur Form obendrauf, nie als Abzug. Bisher nur auf Gesundheit: Fasten (bis +10 ab 2.74, nur Saft bis +5 ab 2.77) und Sauna/heißes Bad (bis +4 ab 3.101).
   Neue Boni hier eintragen, dann erscheinen sie überall: Held-Karte (bonusLineHtml, ab 2.75 nur die Summe), Gesundheitsseite (bonusBoxHtml), Charakter oben (charBonusLineHtml). */
function levelBoni(id) {
  if (id !== HEALTH_ATTR || !S) return [];
  const now = Date.now(), out = [];
  if (fastTid()) out.push({ k: "fast", name: "Fasten", short: "Fasten", v: fastBonus(now), max: FAST.max, f: fastVal(now), at: fastBonus, how: `optimal 1× pro Woche 36 h Wasser, nach mindestens 36 h Essen; 🥕 Saftfasten zählt ab 24 h je Stunde (36 h = +1,25), 6 Tage in 4 Wochen = +${fmt1(FAST.max * FAST.juice)}`, tab: "Erledigen → Ernährung" });
  if (heatTid()) out.push({ k: "heat", name: "Sauna / heißes Bad", short: "Sauna/Bad", v: heatBonus(now), max: HEAT.max, f: heatVal(now), at: heatBonus, how: "4 Tage pro Woche mit mindestens 20 min (ab 10 min anteilig)", tab: "Erledigen → Training" });
  return out;
}
const boniSum = B => B.reduce((a, b) => a + b.v, 0);
/* Wie lange hält der Bonus ohne neue Einheit? (Pauls Frage: „Eine Woche fände ich wenig.“) Jede Einheit zählt 4–5 Wochen im Schnitt mit:
   in ihrer Woche, den drei folgenden und als „5. Woche zurück“, solange die laufende Woche schwächer ist. Gerechnet an den kommenden Montagen. */
function bonusHold(b, now = Date.now()) {
  if (!(b.v >= 0.05)) return "";
  const ws = weekStart(now); let drop = null, gone = null;
  for (let k = 1; k <= 6; k++) { const t = weekAdd(ws, k) + 60000, v = b.at(t); if (drop == null && v < b.v - 0.01) drop = [t, v]; if (v < 0.05) { gone = t; break; } }
  const dd = t => `${WD[wdOf(t)]} ${new Date(t).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}`;
  if (!drop) return "hält ohne Neues mindestens 6 Wochen";
  const until = t => `${WD[wdOf(t - DAY)]} ${new Date(t - DAY).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })}`;   // letzter Tag davor (Sonntag)
  if (drop[1] < 0.05) return `hält ohne Neues bis ${until(drop[0])}`;
  return `ohne Neues ab ${dd(drop[0])} noch +${fmt1(drop[1])}${gone ? `, hält bis ${until(gone)}` : ""}`;
}
/* Zeile auf der Attribut-Karte (Held): ab 2.75 nur der aktuelle Bonus (Pauls Wunsch), die Einzelheiten stehen im Kasten auf der Attributseite.
   Ohne wirkenden Bonus keine Zeile. */
function bonusLineHtml(id) {
  const B = levelBoni(id); if (!B.length) return "";
  const sum = boniSum(B);
  return sum >= 0.05 ? `<div class="small muted bonusline">✚ Bonus <b class="num" style="color:var(--gold)">+${fmt1(sum)}</b> Level</div>` : "";
}
/* Kasten auf der Attributseite: jeder Bonus mit Stand, Balken und wie man ihn bekommt */
function bonusBoxHtml(id) {
  const B = levelBoni(id); if (!B.length) return "";
  const L = model().info[id].level, sum = boniSum(B);
  return `<section><div class="sechead"><h3>Boni</h3><span class="erk small muted">zusätzlich zur Form · nie Abzug</span></div><div class="sheetcard" style="gap:12px">
    ${B.map(b => `<div style="display:grid;gap:6px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b>${esc(b.name)}</b><span class="num"><b${b.v >= 0.05 ? ` style="color:var(--gold)"` : ""}>+${fmt1(b.v)}</b> <span class="small muted">von +${fmt(b.max)}</span></span></div>
      ${bar(b.f, "thin")}<span class="erk small muted">${esc(b.how)} · jede Einheit zählt 4–5 Wochen mit${b.v >= 0.05 ? ` · ${esc(bonusHold(b))}` : ""} · eintragen unter ${esc(b.tab)}</span></div>`).join("")}
    <div class="small num">Zusammen <b>+${fmt1(sum)}</b> Level ${sum >= 0.05 ? `· ohne Boni wäre ${esc(S.nodes[id].name)} bei <b>${fmt1(Math.max(0, L - sum))}</b> (jetzt ${fmt1(L)})` : "· gerade wirkt kein Bonus"}</div></div></section>`;
}
/* Kurze Zeile oben am Charakter, nur wenn ein Bonus wirkt */
function charBonusLineHtml() {
  const m = model(); let c = 0; const names = [];
  for (const r of m.roots) { const B = levelBoni(r.id), s = boniSum(B); if (s >= 0.05) { c += s * (m.info[r.id].share || 0); B.filter(b => b.v >= 0.05).forEach(b => names.push(b.short)); } }
  return c >= 0.05 ? `<div class="small muted bonusline">✚ Boni <b class="num" style="color:var(--gold)">+${fmt1(c)}</b> Level (${esc(names.join(", "))})</div>` : "";
}
