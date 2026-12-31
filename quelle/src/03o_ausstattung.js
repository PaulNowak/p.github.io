/* ========== Ausstattung als Checkliste (2.27, Pauls Wunsch) ==========
   Statt eines Gesamtbetrags: Gegenstände mit Kaufpreis und kurzer Beschreibung, was sie zur Lebensqualität beitragen.
   Abgehakt = vorhanden und zählt im Lebensstandard (Status). Ideen stehen unabgehakt darunter; wer sie anschafft, hakt sie ab.
   Preise der vorhandenen Dinge sind Schätzungen (Marktpreise Dez. 2026) und im Gerät änderbar; Thermomix + Heißluftfritteuse
   behalten Pauls bisherige 1.650 €. Jede Änderung ist ein Eintrag mit XP aus dem Level-Einfluss (auch negativ beim Abwählen).
   S.fin.equip = [{ id, cat, name, v: €, on, note }], S.fin.ausstattung = Summe der abgehakten. */
const EQ_CATS = [["kueche", "Küche"], ["wohnen", "Wohnen & Kino"], ["fit", "Fitnessraum"], ["schlaf", "Schlaf & Erholung"], ["haus", "Haus & Garten"], ["mobil", "Unterwegs"], ["eigen", "Eigene"]];
const EQ_DEFAULTS = [
  // vorhanden (Paul, 08.12.2026)
  ["eqThermo", "kueche", "Thermomix", 1400, 1, "Kocht nebenbei frisch – mehr Zeit und bessere Ernährung statt Fertigessen."],
  ["eqAirfry", "kueche", "Heißluftfritteuse", 250, 1, "Knusprig mit wenig Fett und schnell fertig."],
  ["eqKamin", "wohnen", "E-Kamin", 500, 1, "Gemütliche Abende mit Flammen und Wärme, ohne Holz und Asche."],
  ["eqTv75", "wohnen", "75-Zoll-Fernseher", 1000, 1, "Kinogefühl zu Hause, Filmabende mit der Familie."],
  ["eqKino", "wohnen", "Kinosofa mit Sitzen", 2000, 1, "Bequem zurücklehnen – macht das Wohnzimmer zum Kinoraum."],
  ["eqRack", "fit", "Power Rack", 500, 1, "Sicher schwer trainieren: Kniebeugen, Bankdrücken, Klimmzüge."],
  ["eqKabel", "fit", "Kabelzugstation mit mehreren Zügen", 1500, 1, "Viele Übungen an einem Gerät, gelenkschonend, kein Weg ins Studio."],
  ["eqHantel", "fit", "Kurz- und Langhanteln mit Gewichten", 600, 1, "Freie Gewichte für alle Grundübungen – Kraft wächst zu Hause."],
  // Ideen
  ["eqBank", "fit", "Verstellbare Hantelbank", 300, 0, "Bankdrücken, Schrägbank und Rudern im Rack."],
  ["eqBoden", "fit", "Gummiboden im Fitnessraum", 250, 0, "Leiser, schont Boden und Gewichte, sicherer Stand."],
  ["eqRuder", "fit", "Rudergerät oder Ergometer", 1000, 0, "Zone 2 zu Hause bei jedem Wetter – zählt aufs Training."],
  ["eqPad", "fit", "Walking Pad", 500, 0, "Schritte nebenbei, beim Telefonieren oder Fernsehen."],
  ["eqTramp", "fit", "Mini-Trampolin", 150, 0, "Zehn Minuten Lymph-Training am Tag."],
  ["eqMassage", "fit", "Massagepistole", 150, 0, "Schnellere Erholung nach dem Training."],
  ["eqMatratze", "schlaf", "Gute Matratze oder Boxspringbett", 1500, 0, "Tieferer Schlaf jede Nacht – Schlaf ist die Basis von allem."],
  ["eqRollo", "schlaf", "Verdunkelung im Schlafzimmer", 300, 0, "Im Dunkeln schläft es sich tiefer, auch im Sommer."],
  ["eqWecker", "schlaf", "Lichtwecker", 120, 0, "Sanft aufwachen mit Licht statt Klingeln."],
  ["eqSauna", "schlaf", "Sauna oder Infrarotkabine", 3500, 0, "Wärme und Erholung nach dem Training, besonders im Winter."],
  ["eqSound", "wohnen", "Soundbar oder Surround-Anlage", 800, 0, "Kinoklang für den Fernsehraum."],
  ["eqSmart", "wohnen", "Smart Home (Licht, Heizung)", 600, 0, "Lichtstimmungen und warme Räume per Knopfdruck."],
  ["eqLuft", "wohnen", "Luftreiniger", 300, 0, "Saubere Luft trotz Hund, weniger Staub."],
  ["eqKaffee", "kueche", "Kaffeevollautomat", 800, 0, "Café-Kaffee zu Hause (am besten vor 13:30 Uhr)."],
  ["eqRobo", "haus", "Saug- und Wischroboter", 800, 0, "Böden bleiben sauber, ohne dass ihr saugt."],
  ["eqMaeh", "haus", "Mähroboter", 1200, 0, "Der Rasen mäht sich selbst – spart etwa 40 Minuten alle 10 Tage."],
  ["eqTrockner", "haus", "Wäschetrockner mit Wärmepumpe", 800, 0, "Wäsche schneller fertig, kein Wäscheständer im Weg."],
  ["eqGrill", "haus", "Gasgrill", 700, 0, "Sommerabende im Garten mit Familie und Freunden."],
  ["eqLounge", "haus", "Gartenlounge", 1200, 0, "Draußen sitzen und abschalten."],
  ["eqWhirl", "haus", "Whirlpool", 5000, 0, "Urlaubsgefühl zu Hause."],
  ["eqEbike", "mobil", "E-Bike", 3000, 0, "Wege an der frischen Luft, Bewegung nebenbei."]
];
const EQ_NODE = "stLebSum";
const equipOn = () => !!(S && S.fin && Array.isArray(S.fin.equip));
const equipSum = () => (S.fin.equip || []).reduce((s, x) => s + (x.on ? +x.v || 0 : 0), 0);
/* Einführung als Eintrag mit XP: die bisherigen 1.650 € werden zur Liste mit allem, was Paul genannt hat */
function equipTick() {
  if (!S || !S.fin || equipOn() || !S.nodes[EQ_NODE]) return null;
  touch(); const pre = { before: levelsSnapshot(), tb: targetLevels() }, old = S.nodes[EQ_NODE].cur, a0 = +finCfg().ausstattung || 0;
  S.fin.equip = EQ_DEFAULTS.map(([id, cat, name, v, on, note]) => ({ id, cat, name, v, on: !!on, note }));
  S.fin.ausstattung = equipSum();
  let res = null;
  if (S.fin.ausstattung !== a0) { res = setValue(EQ_NODE, Math.round(AUTO_WERT[EQ_NODE]() * 10) / 10, Date.now(), pre, { eq: { d: S.fin.ausstattung - a0, s: S.fin.ausstattung, auto: 1 } }); if (res) Object.assign(res.entry, { from: old, name: "Ausstattung als Checkliste" }); }
  saveState();
  return res;
}
function equipTickToast() { try { const r = equipTick(); if (r) setTimeout(() => toast(`✚ Ausstattung als Checkliste: ${S.fin.equip.filter(x => x.on).length} Dinge, ${fmt(equipSum())} €${xpOf(r.entry) ? ` · <span class="num">+${fmt(xpOf(r.entry))} XP</span>` : ""}`), 1000); } catch (e) {} }
/* Ändern mit XP: f(item) verändert die Liste, danach neue Summe als Eintrag */
function equipChange(f, label) {
  touch(); const pre = { before: levelsSnapshot(), tb: firstOfDayTarget(Date.now()) }, old = S.nodes[EQ_NODE]?.cur, a0 = equipSum();
  f(); S.fin.ausstattung = equipSum();
  let res = null;
  if (S.fin.ausstattung !== a0 && S.nodes[EQ_NODE]) { res = setValue(EQ_NODE, Math.round(AUTO_WERT[EQ_NODE]() * 10) / 10, Date.now(), pre, { eq: { d: S.fin.ausstattung - a0, s: S.fin.ausstattung } }); if (res) Object.assign(res.entry, { from: old, name: label }); }
  saveState();
  return res;
}
function equipHtml() {
  if (!equipOn()) return "";
  const L = S.fin.equip, own = L.filter(x => x.on), idea = L.filter(x => !x.on);
  const row = x => `<div class="eqrow${x.on ? " on" : ""}"><button class="eqchk" data-act="eqtoggle" data-id="${esc(x.id)}" aria-pressed="${x.on}" aria-label="${esc(x.name)} ${x.on ? "abwählen" : "abhaken"}">${x.on ? "✓" : ""}</button>
    <button class="eqmain" data-act="eqedit" data-id="${esc(x.id)}"><b>${esc(x.name)}</b>${x.note ? `<span class="small muted">${esc(x.note)}</span>` : ""}</button><span class="num small eqv">${fmt(x.v)} €</span></div>`;
  const group = list => EQ_CATS.map(([k, nm]) => { const xs = list.filter(x => (x.cat || "eigen") === k); return xs.length ? `<div class="eyebrow" style="margin:12px 0 2px">${esc(nm)}</div>${xs.map(row).join("")}` : ""; }).join("");
  return `<section><div class="sechead"><h3>Ausstattung</h3><button class="link" data-act="eqnew">+ Eigenes</button></div>
    <div class="sheetcard" style="gap:4px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><b>Vorhanden</b><span class="num"><b>${fmt(equipSum())} €</b> <span class="small muted">· ${own.length}</span></span></div>
      <div class="erk small muted">Kaufpreise, was ihr nutzt. Die Preise sind Schätzungen – antippen und auf eure echten Preise ändern.</div>${group(own) || `<div class="small muted">Noch nichts abgehakt.</div>`}</div>
    ${idea.length ? `<div class="sheetcard" style="gap:4px;margin-top:12px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><b>Ideen zum Abhaken</b><span class="small muted">${idea.length}</span></div>
      <div class="erk small muted">Was das Leben zu Hause leichter oder schöner macht. Angeschafft? Abhaken – der Lebensstandard steigt.</div>${group(idea)}</div>` : ""}</section>`;
}
function openEquipEdit(id) {
  const x = id ? (S.fin.equip || []).find(y => y.id === id) : { name: "", v: 0, on: true, note: "", cat: "eigen" }; if (!x) return;
  openSheet(`${sheetHead(id ? x.name : "Eigenes hinzufügen", "Ausstattung")}
    <form data-form="equip" style="display:grid;gap:14px">
      <div class="field"><label for="eq-name">Name</label><input class="input" id="eq-name" value="${esc(x.name)}" required></div>
      <div class="field"><label for="eq-v">Kaufpreis (€)</label><input class="input num" id="eq-v" inputmode="decimal" value="${x.v ? esc(fmtAmt(x.v)) : ""}"></div>
      <div class="field"><label for="eq-note">Was es zur Lebensqualität beiträgt</label><textarea class="input" id="eq-note">${esc(x.note || "")}</textarea></div>
      <div class="field"><label for="eq-cat">Bereich</label><select class="input" id="eq-cat">${EQ_CATS.map(([k, nm]) => `<option value="${k}" ${(x.cat || "eigen") === k ? "selected" : ""}>${esc(nm)}</option>`).join("")}</select></div>
      <label class="switch"><span><b>Haben wir</b><br><span class="erk small muted">Abgehakt zählt der Preis im Lebensstandard.</span></span><input type="checkbox" id="eq-on" ${x.on ? "checked" : ""}></label>
      <div class="btnrow"><button class="btn primary" type="submit" style="flex:1">${id ? "Speichern" : "Hinzufügen"}</button>${id ? `<button class="btn danger" type="button" data-act="eqdel" data-id="${esc(id)}">Löschen</button>` : ""}</div>
    </form>`, { kind: "equip", id });
}
function saveEquipForm() {
  const name = $("#eq-name").value.trim(), v = parseNum($("#eq-v").value || "0");
  if (!name) { toast("Bitte gib einen Namen ein."); return; }
  if (!(v >= 0)) { toast("Bitte gib einen Preis ab 0 ein."); return; }
  const data = { name, v: Math.round(v * 100) / 100, note: $("#eq-note").value.trim(), cat: $("#eq-cat").value, on: $("#eq-on").checked }, id = sheetCtx.id;
  const res = equipChange(() => { if (id) Object.assign(S.fin.equip.find(y => y.id === id), data); else S.fin.equip.push(Object.assign({ id: "eq" + uid() }, data)); }, `Ausstattung: ${name}`);
  closeSheet();
  if (res) afterLog(res); else { render(); toast("Gespeichert"); }
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !equipOn()) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "eqtoggle") { const x = S.fin.equip.find(y => y.id === id); if (!x) return; const res = equipChange(() => { x.on = !x.on; }, `Ausstattung ${x.on ? "abgewählt" : "abgehakt"}: ${x.name}`); if (res) afterLog(res); else render(); }
  else if (a === "eqedit") openEquipEdit(id);
  else if (a === "eqnew") openEquipEdit(null);
  else if (a === "eqdel") { if (!b.dataset.armed) { b.dataset.armed = "1"; b.textContent = "Wirklich löschen?"; return; } const x = S.fin.equip.find(y => y.id === id); const res = equipChange(() => { S.fin.equip = S.fin.equip.filter(y => y.id !== id); }, `Ausstattung gelöscht: ${x ? x.name : ""}`); closeSheet(); if (res) afterLog(res); else render(); }
});

/* ========== Auto wechseln (3.97, 3.98 Pauls Situation: bisher Dienstwagen der Frau, als Nächstes ein Auto für 12 Monate gemietet) ==========
   Lebensstandard zählt, was ihr nutzt – ein Dienst- oder Mietwagen zählt also mit seinem Marktwert, egal wem er gehört.
   Kauf: Kaufpreis − Verkauf des alten geht (wenn gewählt) sofort von den Rücklagen ab. Dienstwagen wird nicht verkauft.
   Miete/Leasing: kein Einmalbetrag; die Raten (Monate × Rate) zeigt die Vorschau als Wirkung auf Vermögen, sobald du die Rücklagen
   aktualisierst. Laufzeit wird gemerkt (S.fin.car = {kind, until}); danach Hinweis, den Auto-Wert anzupassen. */
function carLv(id, patch) { const n = S.nodes[id], d = INPUTS[id]; if (!n || !d) return null; const f = Object.assign({}, finCfg(), patch); return levelForValue(Object.assign({}, n, { cur: d.calc(f) })); }
function carUpgradeCalc(price, cost, rate) {
  const f = finCfg(), rl = Math.max(0, (+f.ruecklagen || 0) - cost), cr = rate != null ? { carrate: rate } : {};
  const l0 = carLv("stLebSum", {}), l1 = carLv("stLebSum", { auto: price }), v0 = carLv("stNetto1", {}), v1 = carLv("stNetto1", { ruecklagen: rl });
  const sh = (LOCKS.fdd59cf2 || {}), tw = Object.values(sh).reduce((a, b) => a + b, 0) || 1;
  const dL = (l1 ?? 0) - (l0 ?? 0), dV = (v1 ?? 0) - (v0 ?? 0), dS = dL * (sh.stLebSum || 0) / tw + dV * (sh.stNetto1 || 0) / tw;
  const r0 = INPUTS["05ad260a"] ? carLv("05ad260a", {}) : null, r1 = r0 != null ? carLv("05ad260a", Object.assign({ ruecklagen: rl }, cr)) : null;
  const p0 = INPUTS.fpassiv1 ? carLv("fpassiv1", {}) : null, p1 = p0 != null && rate != null ? carLv("fpassiv1", cr) : p0;
  return { rl, dL, dV, dS, dR: r0 != null && r1 != null ? r1 - r0 : 0, dP: p0 != null && p1 != null ? p1 - p0 : 0, short: cost > (+f.ruecklagen || 0) };
}
function carNowTxt() { const c = (S.fin || {}).car; if (!c) return ""; const end = c.until ? new Date(c.until) : null;
  return c.kind === "rent" ? (end && end.getTime() < Date.now() ? `<div class="small" style="color:var(--warn)">Mietauto ist seit ${end.toLocaleDateString("de-DE")} abgelaufen – trag den aktuellen Auto-Wert ein (0, wenn ihr keins mehr habt).</div>` : `<div class="small muted">🔑 Mietauto${end ? ` bis ${end.toLocaleDateString("de-DE")}` : ""}${c.rate ? ` · ${fmtAmt(c.rate)} € im Monat` : ""}</div>`)
    : c.kind === "company" ? `<div class="small muted">🏢 Dienstwagen</div>` : ""; }
function carUpgradeHtml() {
  const f = finCfg(), cur = +f.auto || 0, ck = (S.fin && S.fin.car && S.fin.car.kind) || "company";
  return `${carNowTxt()}<details style="margin-top:12px"><summary class="small" style="cursor:pointer"><b>🚗 Auto wechseln</b> <span class="muted">· jetzt ${fmtAmt(cur)} €${ck === "company" ? " (Dienstwagen)" : ck === "rent" ? " (gemietet)" : ""}</span></summary>
    <form data-form="fin" data-id="stLebSum" id="cu-form" style="display:grid;gap:12px;margin-top:10px">
      <div class="chiprow" role="group" aria-label="Art">${[["rent", "Miete / Leasing"], ["buy", "Kauf"], ["company", "Dienstwagen"]].map(([k, n]) => `<button type="button" data-cu="${k}" aria-pressed="${k === "rent"}">${n}</button>`).join("")}</div>
      <input type="hidden" id="cu-kind" value="rent">
      <div class="field"><label for="cu-price">Neues Auto: Marktwert bzw. Kaufpreis (€)</label><input class="input num" id="cu-price" inputmode="decimal" placeholder="z. B. 35.000"></div>
      <div class="grid2" data-cuf="rent company"><div class="field"><label for="cu-rate">Kosten pro Monat (€)</label><input class="input num" id="cu-rate" inputmode="decimal" placeholder="z. B. 450"></div>
        <div class="field" data-cuf="rent"><label for="cu-months">Laufzeit (Monate)</label><input class="input num" id="cu-months" inputmode="decimal" value="12"></div></div>
      <div class="erk small muted">Euer jetziges Auto kostet ${fmtAmt(+f.carrate >= 0 ? +f.carrate : CAR_BASE_RATE)} € im Monat und steckt schon in den Grundkosten – eingerechnet wird nur der Unterschied.</div>
      <div data-cuf="buy" style="display:none;gap:12px"><div class="field"><label for="cu-sale">Altes Auto: Verkauf / Inzahlungnahme (€)</label><input class="input num" id="cu-sale" inputmode="decimal" value="${ck === "buy" ? esc(fmtAmt(cur)) : "0"}"></div>
        <label class="switch"><span><b>Aus den Rücklagen bezahlt</b><br><span class="small muted">Rücklagen sinken sofort um Kaufpreis − Verkauf.</span></span><input type="checkbox" id="cu-pay" checked></label></div>
      <input type="hidden" id="cu-auto" data-fk="auto" value="${esc(String(cur))}"><input type="hidden" id="cu-rl" value="${esc(String(+f.ruecklagen || 0))}"><input type="hidden" id="cu-cr" data-fk="carrate" value="${esc(String(f.carrate ?? CAR_BASE_RATE))}">
      <div class="erk small" id="cu-prev"><span class="erk muted">Wert eingeben – die Vorschau zeigt, was der Wechsel für Lebensstandard, Vermögen und Status bedeutet.</span></div>
      <button class="btn primary" type="submit" id="cu-go" disabled>Wechsel eintragen</button>
      <div class="erk small muted">Lebensstandard zählt, was ihr nutzt: Dienst- und Mietwagen zählen mit ihrem Marktwert. Ins Vermögen gehen sie nicht – nur, was ihr dafür bezahlt.</div></form></details>`;
}
function carUpgradePrev() {
  const kind = $("#cu-kind")?.value || "rent", p = parseNum($("#cu-price")?.value), el = $("#cu-prev"), go = $("#cu-go"), rlI = $("#cu-rl"), auI = $("#cu-auto"); if (!el) return;
  document.querySelectorAll("#cu-form [data-cu]").forEach(b => b.setAttribute("aria-pressed", b.dataset.cu === kind));
  document.querySelectorAll("#cu-form [data-cuf]").forEach(d => { d.style.display = d.dataset.cuf.split(" ").includes(kind) ? (d.classList.contains("field") ? "" : "grid") : "none"; });
  const ok = isFinite(p) && p >= 0; if (go) go.disabled = !ok; rlI.removeAttribute("data-fk");
  if (!ok) { el.innerHTML = `<span class="erk muted">Wert eingeben – die Vorschau zeigt, was der Wechsel für Lebensstandard, Vermögen und Status bedeutet.</span>`; return; }
  const sg = x => `${x >= 0 ? "+" : "−"}${fmt2(Math.abs(x))}`, col = x => `color:var(--${x >= 0 ? "ok" : "warn"})`;
  let cost = 0, costTxt = "", now = false; const cur = finCfg().carrate ?? CAR_BASE_RATE, rateIn = parseNum($("#cu-rate")?.value), rate = kind === "buy" ? CAR_BASE_RATE : isFinite(rateIn) ? rateIn : cur, extra = rate - CAR_BASE_RATE;
  $("#cu-cr").value = String(rate);
  if (kind === "buy") { const sale = parseNum($("#cu-sale")?.value) || 0, pay = $("#cu-pay")?.checked; cost = pay ? Math.max(0, p - sale) : 0; now = pay; costTxt = pay ? `Rücklagen sofort −${fmtAmt(cost)} €` : ""; }
  else if (kind === "rent") { const m = parseNum($("#cu-months")?.value) || 0; cost = Math.max(0, extra) * m; costTxt = extra > 0 ? `${fmtAmt(m)} × ${fmtAmt(extra)} € Mehrkosten = ${fmtAmt(cost)} €, nach und nach aus den Rücklagen` : ""; }
  const r = carUpgradeCalc(p, cost, rate); auI.value = String(p);
  if (now) { rlI.value = String(r.rl); rlI.setAttribute("data-fk", "ruecklagen"); }
  const exTxt = kind !== "buy" && extra ? `<div>Ausgaben <b style="${col(-extra)}">${extra > 0 ? "+" : "−"}${fmtAmt(Math.abs(extra))} € im Monat</b> (${fmtAmt(rate)} € statt ${fmtAmt(CAR_BASE_RATE)} €${kind === "rent" ? ", solange die Miete läuft" : ""})${r.dP ? ` · Passiv-Quote ${sg(r.dP)} Level` : ""}</div>` : "";
  el.innerHTML = exTxt + `<div>Lebensstandard <b style="${col(r.dL)}">${sg(r.dL)} Level</b> (Auto ${fmtAmt(+finCfg().auto || 0)} → ${fmtAmt(p)} €)</div>
    ${cost ? `<div>Vermögen <b style="${col(r.dV)}">${sg(r.dV)} Level</b> · ${costTxt}${kind === "rent" ? " (zählt, wenn du die Rücklagen aktualisierst)" : ""}</div>` : ""}
    <div>Status zusammen <b style="${col(r.dS)}">${sg(r.dS)} Level</b>${kind === "rent" && cost ? " am Ende der Laufzeit" : ""}${r.short ? ` · <span style="color:var(--warn)">mehr als deine Rücklagen</span>` : ""}</div>
    ${r.dR ? `<div class="muted">Dazu Freiheit: Reichweite Rücklagen ${sg(r.dR)} Level (weniger Rücklagen${extra > 0 ? ", höhere Ausgaben" : ""})</div>` : ""}`;
}
/* beim Eintragen die Art merken (läuft vor dem normalen fin-Formular) */
document.addEventListener("submit", ev => { const f = ev.target.closest && ev.target.closest("#cu-form"); if (!f || !S) return;
  const kind = $("#cu-kind").value, m = parseNum($("#cu-months")?.value) || 0, r = parseNum($("#cu-rate")?.value) || 0;
  S.fin = S.fin || {}; S.fin.car = kind === "rent" ? { kind, until: m ? new Date(new Date().setMonth(new Date().getMonth() + m)).getTime() : null, rate: r || null } : { kind, rate: kind === "company" ? r || null : null }; }, true);
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("#cu-form [data-cu]"); if (!b) return; $("#cu-kind").value = b.dataset.cu; carUpgradePrev(); });
document.addEventListener("input", ev => { if (ev.target.closest && ev.target.closest("#cu-form")) carUpgradePrev(); });
document.addEventListener("change", ev => { if (ev.target.id === "cu-pay") carUpgradePrev(); });
