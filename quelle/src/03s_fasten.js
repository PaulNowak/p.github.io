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
   sicher, weniger Bauchfett, bessere Herz-Kreislauf-Marker. Längeres Fasten (> 72 h) nur mit ärztlicher Begleitung. */
const FAST = { max: 5, gap: 36, minH: 16, dayH: 16, curve: [[16, 0.3], [24, 0.6], [36, 1]], weekCap: 1.5, extra: 0.5, long: 72, rx: /^(wasser ?)?fasten\b/i };
const FAST_NEUTRAL = ["ghEiweis", "ghBallas", "ghObstGe", "ghVitami"];
const fastTid = () => { if (!S) return null; if (S.tasks.tghFasten) return "tghFasten"; const t = Object.values(S.tasks).find(x => FAST.rx.test(x.name || "")); return t ? t.id : null; };
const fastCredit = h => h < FAST.minH - 1e-9 ? 0 : h >= 36 ? 1 : curveAt(FAST.curve, h);
const fastRun = () => S && S.fast && S.fast.start ? S.fast.start : null;
let fastCache = { k: "" };
/* Abgeschlossene Fasten (sortiert nach Ende) mit Wert c; close = zu dicht am letzten gezählten */
function fastList() {
  const tid = fastTid(), key = `${ver}|${tid}`;
  if (fastCache.k === key && fastCache.S === S) return fastCache.v;
  const list = [];
  if (tid) for (const mk in LOGS) for (const e of LOGS[mk]) if (e.k === "task" && e.task === tid && +e.a > 0) list.push({ id: e.id, e: e.t, s: e.t - e.a * 3600e3, h: +e.a });
  list.sort((a, b) => a.e - b.e);
  let last = null;
  for (const f of list) { f.c = fastCredit(f.h); f.close = f.c > 0 && last != null && f.s - last < FAST.gap * 3600e3 - 60000; if (f.close) f.c = 0; if (f.c > 0) last = f.e; }
  fastCache = { k: key, S, v: list };
  return list;
}
const fastLastCounted = (before = Infinity) => { let r = null; for (const f of fastList()) if (f.c > 0 && f.e <= before) r = f; return r; };
/* Wochenwert k Wochen zurück (0 = laufende Woche) */
function fastWeek(k, now = Date.now()) {
  const ws = weekAdd(weekStart(now), -k), we = weekAdd(ws, 1);
  const cs = fastList().filter(f => f.e >= ws && f.e < we && f.e <= now && f.c > 0).map(f => f.c).sort((a, b) => b - a);
  if (!cs.length) return 0;
  return Math.min(FAST.weekCap, cs[0] + FAST.extra * cs.slice(1).reduce((a, b) => a + b, 0));
}
const fastVal = (now = Date.now()) => Math.min(1, (fastWeek(1, now) + fastWeek(2, now) + fastWeek(3, now) + Math.max(fastWeek(0, now), fastWeek(4, now))) / 4);
const fastBonus = (now = Date.now()) => Math.round(FAST.max * fastVal(now) * 100) / 100;
/* Stunden eines Kalendertags, die gefastet wurden */
function fastDayCover(d0, now = Date.now()) {
  const a = d0, b = d0 + DAY; let c = 0;
  for (const f of fastList()) if (f.e > a && f.s < b && f.s <= now) c += Math.min(b, f.e, now) - Math.max(a, f.s);
  const r = fastRun();
  if (r && r < b && r <= now) { if (dayStart(now) === d0 && r <= d0 + 8 * 3600e3) return 24; c += Math.max(0, Math.min(b, now) - Math.max(a, r)); }
  return c / 3600e3;
}
const isFastDay = (d0, now = Date.now()) => fastDayCover(d0, now) >= FAST.dayH - 1e-9;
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
    const h = (now - r) / 3600e3, c = fastCredit(h), close = last && r - last.e < FAST.gap * 3600e3 - 60000;
    const sub = `seit ${fastWhen(r)} Uhr · 36 h erreicht ${fastWhen(r + 36 * 3600e3)} Uhr<br>${close ? "zählt nicht: weniger als 36 h Essen seit dem letzten Fasten" : h < FAST.minH ? `zählt ab 16 h (${fastWhen(r + FAST.minH * 3600e3)} Uhr)` : `jetzt beenden = ${fmt(c * 100)} % einer Fastenwoche`}${h > FAST.long ? "<br>Über 72 h nur mit ärztlicher Begleitung." : ""}`;
    return goalRow(`Wasserfasten läuft · <span class="num">${fastFmtH(h)}</span>`, sub, Math.min(1, h / 36), btn("faststop", "Beenden") + more);
  }
  const nx = last ? last.e + FAST.gap * 3600e3 : null;
  const sub = `Bonus jetzt <b class="num">+${fmt1(fb)}</b> Gesundheit (bis +5) · optimal 1× pro Woche 36 h<br>${last ? `zuletzt ${fastFmtH(last.h)} bis ${fastWhen(last.e)} Uhr` : "noch nie gefastet"}${nx && nx > now ? ` · nächstes zählt bei Start ab ${fastWhen(nx)} Uhr` : ""} · freiwillig, kein Abzug`;
  return goalRow("Wasserfasten", sub, fastVal(now), btn("faststart", "Starten") + more);
}
/* Blatt: Startzeit wählen, Fasten nachtragen oder beenden */
const dtLocal = t => { const d = new Date(t), p = x => String(x).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const dtParse = v => { const t = v ? new Date(v).getTime() : NaN; return isFinite(t) ? t : null; };
function openFastSheet() {
  const r = fastRun(), now = Date.now();
  const s0 = r || (new Date(now).getHours() >= 12 ? now : dayStart(now) - 4 * 3600e3);   // ohne laufendes Fasten: jetzt bzw. gestern 20 Uhr
  openSheet(`${sheetHead("Wasserfasten", r ? "läuft – beenden oder Zeiten ändern" : "starten oder nachtragen")}
    <form data-form="fast" style="display:grid;gap:14px">
      <div class="field"><label for="fa-start">Beginn (letzte Mahlzeit)</label><input class="input num" type="datetime-local" id="fa-start" value="${dtLocal(s0)}" step="300"></div>
      <div class="field"><label for="fa-end">Ende (erste Mahlzeit)${r ? "" : " – leer lassen, wenn es noch läuft"}</label><input class="input num" type="datetime-local" id="fa-end" value="${r ? dtLocal(now) : ""}" step="300"></div>
      <div id="fa-prev" class="preview"></div>
      <button class="btn primary" type="submit">${r ? "Beenden und eintragen" : "Übernehmen"}</button>
      ${r ? `<button class="btn" type="button" data-act="fastsetstart">Nur Beginn ändern</button><button class="btn danger" type="button" data-act="fastcancel">Fasten abbrechen (nichts eintragen)</button>` : ""}
      <div class="small muted">Nur Wasser, gern mit etwas Salz oder Elektrolyten. Nicht bei Untergewicht, Diabetes-Medikamenten, Essstörung in der Vorgeschichte oder akuter Krankheit – im Zweifel ärztlich abklären. Über 72 h nur mit ärztlicher Begleitung. An Esstagen weiter genug Eiweiß.</div>
    </form>`, { kind: "fast" });
  updateFastPreview();
}
function updateFastPreview() {
  const el = $("#fa-prev"); if (!el) return;
  const s = dtParse($("#fa-start")?.value), e = dtParse($("#fa-end")?.value), now = Date.now();
  if (s == null) { el.innerHTML = `<div class="muted">Bitte einen Beginn wählen.</div>`; return; }
  if (s > now + 60000 || (e != null && e > now + 60000)) { el.innerHTML = `<div class="muted">Dieser Zeitpunkt liegt in der Zukunft.</div>`; return; }
  if (e != null && e <= s) { el.innerHTML = `<div class="muted">Das Ende liegt vor dem Beginn.</div>`; return; }
  const h = ((e ?? now) - s) / 3600e3, last = fastLastCounted(s), close = last && s - last.e < FAST.gap * 3600e3 - 60000, c = close ? 0 : fastCredit(h);
  el.innerHTML = `<div><span>${e == null ? "läuft seit" : "Dauer"}</span><b class="num">${fastFmtH(h)}</b></div><div class="muted"><span>${close ? `zählt nicht: letztes Fasten endete ${fastWhen(last.e)} Uhr (weniger als 36 h Essen dazwischen)` : h < FAST.minH ? "unter 16 h zählt noch nicht" : `${fmt(c * 100)} % einer Fastenwoche${h > 36 ? " (mehr als 36 h zählt nicht extra)" : ""}`}</span></div>${h > FAST.long ? `<div class="muted">Über 72 h nur mit ärztlicher Begleitung.</div>` : ""}`;
}
function logFast(s, e) {
  const tid = fastTid(); if (!tid) return null;
  const h = Math.round((e - s) / 3600e3 * 4) / 4;
  if (h < 1) { toast("Weniger als 1 Stunde – nichts eingetragen."); return null; }
  /* XP erst rechnen, solange das laufende Fasten noch gilt: Die Fastentage ruhen vorher wie nachher, die XP kommen nur aus dem Bonus. */
  const res = logTask(tid, h, e);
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
  if (e == null) { S.fast = Object.assign(S.fast || {}, { start: s }); touch(); saveState(); closeSheet(); render(); toast(`Fasten läuft seit ${fastWhen(s)} Uhr`); return; }
  closeSheet(); afterLog(logFast(s, e));
}
function fastAction(act, b) {
  const now = Date.now();
  if (act === "faststart") { S.fast = Object.assign(S.fast || {}, { start: now }); touch(); saveState(); render(); toast("Wasserfasten gestartet · 36 h erreicht " + fastWhen(now + 36 * 3600e3) + " Uhr"); return true; }
  if (act === "faststop") { const r = fastRun(); if (!r) return true; if ((now - r) / 3600e3 < FAST.minH && !armed(b, "Unter 16 h – trotzdem beenden?")) return true; afterLog(logFast(r, now)); return true; }
  if (act === "fastsheet") { openFastSheet(); return true; }
  if (act === "fastsetstart") { const s = dtParse($("#fa-start")?.value); if (s == null || s > now + 60000) { toast("Bitte den Beginn prüfen."); return true; } S.fast = Object.assign(S.fast || {}, { start: s }); touch(); saveState(); closeSheet(); render(); toast(`Beginn: ${fastWhen(s)} Uhr`); return true; }
  if (act === "fastcancel") { if (!armed(b, "Wirklich abbrechen?")) return true; if (S.fast) delete S.fast.start; touch(); saveState(); closeSheet(); render(); toast("Fasten abgebrochen, nichts eingetragen"); return true; }
  return false;
}
document.addEventListener("input", ev => { if (ev.target && (ev.target.id === "fa-start" || ev.target.id === "fa-end")) updateFastPreview(); });
document.addEventListener("change", ev => { if (ev.target && (ev.target.id === "fa-start" || ev.target.id === "fa-end")) updateFastPreview(); });
/* Abzeichen */
const fastCount = (min = 0) => fastList().filter(f => f.c > 0 && f.h >= min - 1e-9).length;
BADGES.push(
  { id: "fast1", icon: "◌", name: "Klarer Körper", desc: "Einmal 36 Stunden Wasserfasten", tier: 1, val: () => fastCount(36), goal: 1 },
  { id: "fast10", icon: "◌", name: "Fastenrhythmus", desc: "10 gezählte Fasten (ab 16 Stunden)", tier: 2, val: () => fastCount(), goal: 10 },
  { id: "fast36x25", icon: "◌", name: "Asket", desc: "25-mal 36 Stunden gefastet", tier: 3, val: () => fastCount(36), goal: 25 });
