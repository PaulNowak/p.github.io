/* ========== Hauskredite: Restschuld mit echter Tilgung (2.26, Pauls Wunsch) ==========
   Die Restschuld Haus wird nicht mehr eingetippt, sondern aus den Krediten berechnet. Zu jedem Abbuchungstag sinkt sie
   um den Tilgungsanteil der Rate; die Zinsen zählen nicht. Annuität wie bei der Bank: Zinsen = Restschuld × Sollzins ÷ 12
   (auf Cent gerundet), Tilgung = Rate − Zinsen.
   Abgleich mit Pauls Kreditübersicht (08.12.2026): Bankdarlehen 276.000 € ab 28.02.2022, 1,49 %, 1.007,58 €, Abbuchung am 15.,
   nach 56 Raten 237.466,49 €; KfW-Darlehen 100.000 €, 0,94 %, 387,50 €, Abbuchung am Monatsende, nach 45 Raten 85.845,03 €
   (beides centgenau nachgerechnet). Namen sind im Gerät änderbar.
   S.fin.loans = [{ id, name, b: Restschuld nach der letzten verbuchten Rate, last: Zeitpunkt dieser Rate, zins: % p. a., rate: € pro Monat, day: Tag 1–28 oder 0 = Monatsende }]
   Jede Abbuchung wird ein automatischer Eintrag „Tilgung …“ am Messwert Restschuld Haus (XP aus dem Level-Einfluss auf Vermögen und Freiheit). */
const LOAN_DEFAULTS = [
  { id: "l1", name: "Bankdarlehen", b: 237466.49, last: new Date(2026, 10, 15, 8).getTime(), zins: 1.49, rate: 1007.58, day: 15 },
  { id: "l2", name: "KfW-Darlehen", b: 85845.03, last: new Date(2026, 10, 30, 8).getTime(), zins: 0.94, rate: 387.5, day: 0 }
];
const LOAN_NODE = "80d926d7", LOAN_HOUR = 8;
const r2 = v => Math.round(v * 100) / 100;
const loansOn = () => !!(S && S.fin && Array.isArray(S.fin.loans) && S.fin.loans.length);
const loanSum = () => r2((S.fin.loans || []).reduce((s, l) => s + (+l.b || 0), 0));
function loanMigrate() {
  if (!S.fin || S.fin.loans) return;
  S.fin.loans = LOAN_DEFAULTS.map(l => Object.assign({}, l));
  S.fin.restschuld = loanSum();   // 323.311,52 € statt der gerundeten 323.000 €
  const n = S.nodes[LOAN_NODE]; if (n && n.desc) n.desc = n.desc.replace("Restschuld laut Kreditkonto.", "Restschuld der Hauskredite, sinkt automatisch mit jeder Tilgung.");
  touch(); if (S.createdAt) store.set(KEY_STATE, JSON.stringify(S));
}
/* nächster Abbuchungstag nach t */
function loanDue(l, t) {
  const d = new Date(t);
  for (let k = 0; k < 3; k++) {
    const y = d.getFullYear(), m = d.getMonth() + k, day = l.day > 0 ? Math.min(28, l.day) : new Date(y, m + 1, 0).getDate();
    const due = new Date(y, m, day, LOAN_HOUR).getTime();
    if (due > t) return due;
  }
  return Infinity;
}
/* eine Rate: Zinsen, Tilgung, neue Restschuld */
function loanStep(l) {
  const z = r2((+l.b || 0) * (+l.zins || 0) / 100 / 12), tg = Math.min(+l.b || 0, r2(Math.max(0, (+l.rate || 0) - z)));
  return { z, tg, b: r2((+l.b || 0) - tg) };
}
/* alle fälligen Raten verbuchen, älteste zuerst */
function loanTick(now = Date.now()) {
  if (!loansOn() || !S.nodes[LOAN_NODE]) return [];
  const out = [];
  for (let g = 0; g < 400; g++) {
    let pick = null, due = Infinity;
    for (const l of S.fin.loans) { if (!(l.b > 0)) continue; const d = loanDue(l, l.last || now); if (d < due) { due = d; pick = l; } }
    if (!pick || due > now) break;
    touch(); const pre = { before: levelsSnapshot(), tb: targetLevels() };
    const old = S.nodes[LOAN_NODE].cur, st = loanStep(pick);
    pick.b = st.b; pick.last = due; S.fin.restschuld = loanSum();
    const v = Math.round(AUTO_WERT[LOAN_NODE]() * 10) / 10;
    const r = setValue(LOAN_NODE, v, due, pre, { tilg: { l: pick.id, t: st.tg, z: st.z, b: st.b, s: S.fin.restschuld } }); if (!r) break;   // e.tilg vor der XP-Messung: zählt nicht als Eintrag in der App (Koffein-Annahme)
    Object.assign(r.entry, { from: old, name: `Tilgung ${pick.name}` });
    const nn = S.nodes.stNetto1; if (nn && AUTO_WERT.stNetto1) { const vn = Math.round(AUTO_WERT.stNetto1() * 10) / 10; nn.hist = (nn.hist || []).concat([[due, vn]]).slice(-80); }
    saveLog(monthKey(due));
    out.push(r);
  }
  if (out.length) saveState();
  return out;
}
function loanTickToast() {
  try {
    const rs = loanTick(); if (!rs.length) return;
    const xp = rs.reduce((s, r) => s + xpOf(r.entry), 0), ups = rs.flatMap(r => r.ups || []);
    const tg = rs.reduce((s, r) => s + r.entry.tilg.t, 0);
    setTimeout(() => {
      toast(`🏠 ${rs.length === 1 ? esc(rs[0].entry.name) : `${rs.length} Raten verbucht`}<br>Restschuld −${fmtAmt(tg)} € · jetzt ${fmtAmt(loanSum())} €${xp ? ` · <span class="num">+${fmt(xp)} XP</span>` : ""}`);
      if (ups.length && !document.getElementById("levelup")) showLevelUp(ups);
    }, 1200);
  } catch (e) {}
}
/* Kasten am Messwert Restschuld Haus und Vermögen */
function loanBoxHtml() {
  if (!loansOn()) return "";
  const now = Date.now(), ls = S.fin.loans;
  const rows = ls.map(l => {
    const due = loanDue(l, l.last || now), st = loanStep(l);
    return `<button class="sheetcard" style="gap:4px;text-align:left;color:inherit;width:100%" data-act="loanedit" data-id="${esc(l.id)}">
      <div style="display:flex;justify-content:space-between;gap:10px"><b>${esc(l.name)}</b><span class="num"><b>${fmtAmt(l.b)} €</b></span></div>
      <div class="small muted num">${fmtAmt(l.zins)} % · Rate ${fmtAmt(l.rate)} € · ${l.day > 0 ? `am ${l.day}.` : "am Monatsende"}</div>
      ${l.b > 0 ? `<div class="small num">Nächste Rate ${esc(fmtShort(due)).replace(/\.$/, "")}: <b>Tilgung ${fmtAmt(st.tg)} €</b> <span class="muted">· Zinsen ${fmtAmt(st.z)} €</span></div>` : `<div class="small"><b>Abbezahlt</b></div>`}</button>`;
  }).join("");
  const tg = ls.reduce((s, l) => s + (l.b > 0 ? loanStep(l).tg : 0), 0);
  return `<div style="display:grid;gap:8px"><div class="erk small muted">Wird automatisch berechnet: Zu jeder Abbuchung sinkt die Restschuld um den Tilgungsanteil, die Zinsen zählen nicht. Zusammen gerade <b class="num">${fmtAmt(tg)} €</b> Tilgung im Monat. Antippen zum Korrigieren.</div>${rows}</div>`;
}
function openLoanEdit(id) {
  const l = (S.fin.loans || []).find(x => x.id === id); if (!l) return;
  openSheet(`${sheetHead(l.name, "Kredit")}
    <form data-form="loan" style="display:grid;gap:14px">
      <div class="field"><label for="ln-name">Name</label><input class="input" id="ln-name" value="${esc(l.name)}"></div>
      <div class="field"><label for="ln-b">Restschuld heute (€)</label><input class="input num" id="ln-b" inputmode="decimal" value="${esc(fmtAmt(l.b))}"><span class="erk hint">Nur ändern, wenn dein Kreditkonto etwas anderes zeigt, z. B. nach einer Sondertilgung.</span></div>
      <div class="grid2"><div class="field"><label for="ln-z">Sollzins (%)</label><input class="input num" id="ln-z" inputmode="decimal" value="${esc(fmtAmt(l.zins))}"></div>
        <div class="field"><label for="ln-r">Rate (€ / Monat)</label><input class="input num" id="ln-r" inputmode="decimal" value="${esc(fmtAmt(l.rate))}"></div></div>
      <div class="field"><label for="ln-d">Abbuchung</label><select class="input" id="ln-d"><option value="0" ${!(l.day > 0) ? "selected" : ""}>Monatsende</option>${Array.from({ length: 28 }, (_, k) => `<option value="${k + 1}" ${l.day === k + 1 ? "selected" : ""}>am ${k + 1}.</option>`).join("")}</select></div>
      <button class="btn primary" type="submit">Speichern</button>
    </form>`, { kind: "loan", id });
}
function saveLoanForm() {
  const l = (S.fin.loans || []).find(x => x.id === sheetCtx.id); if (!l) return;
  const b = parseNum($("#ln-b").value), z = parseNum($("#ln-z").value), r = parseNum($("#ln-r").value), d = +$("#ln-d").value || 0;
  if (!(b >= 0) || !(z >= 0) || !(r >= 0)) { toast("Bitte gib Zahlen ab 0 ein."); return; }
  l.name = $("#ln-name").value.trim() || l.name; l.zins = z; l.rate = r; l.day = clamp(d, 0, 28);
  let res = null;
  if (r2(b) !== r2(l.b)) {
    touch(); const pre = { before: levelsSnapshot(), tb: firstOfDayTarget(Date.now()) }, old = S.nodes[LOAN_NODE]?.cur;   // 2.73: erster Eintrag des Tages wie bei Aufgaben
    l.b = r2(b); l.last = Date.now(); S.fin.restschuld = loanSum();
    if (S.nodes[LOAN_NODE]) { res = setValue(LOAN_NODE, Math.round(AUTO_WERT[LOAN_NODE]() * 10) / 10, Date.now(), pre); if (res) Object.assign(res.entry, { from: old, name: `Restschuld korrigiert: ${l.name}` }); }
  }
  saveState(); closeSheet();
  if (res) afterLog(res); else { render(); toast("Gespeichert"); }
}
document.addEventListener("click", ev => { const b = ev.target.closest("[data-act]"); if (b && b.dataset.act === "loanedit") openLoanEdit(b.dataset.id); });

/* ========== Energiekosten (2.73, Pauls Wunsch) ==========
   PV und PortaSplit senken die Kosten: Strom und Heizung sind eigene Ausgaben, die Einspeisevergütung zählt als passives Einkommen.
   Einmalig wird Claudes Prognose eingepreist (Strom 45 €, Heizung 135 €, Einspeisung 20 € statt 89 € / 159 € / 0 €), als Eintrag mit XP.
   Korrektur jederzeit am Messwert Passives Einkommen. */
function energyTick() {
  if (!S || !S.fin || S.fin.stromkosten != null) return null;
  if (!S.nodes.fpassiv1) { Object.assign(S.fin, FIN_ENERGY_PLAN); saveState(); return null; }
  const ids = ["fpassiv1", "05ad260a"], old = {}; for (const x of ids) old[x] = S.nodes[x]?.cur;
  touch(); let pre = { before: levelsSnapshot(), tb: targetLevels() };
  Object.assign(S.fin, FIN_ENERGY_PLAN);
  let res = null;   // e.energy: zählt nicht als Aktivität des Tages (wie Tilgung), XP nur aus dem Level-Einfluss
  for (const x of ids) { if (!S.nodes[x]) continue; const v = Math.round(AUTO_WERT[x]() * 10) / 10; if (v === old[x]) continue;
    if (!pre) { touch(); pre = { before: levelsSnapshot(), tb: targetLevels() }; }
    const r = setValue(x, v, Date.now(), pre, { energy: { s: S.fin.stromkosten, h: S.fin.heizkosten, e: S.fin.einspeisung } }); pre = null; if (!r) continue; Object.assign(r.entry, { from: old[x], name: x === "fpassiv1" ? "Energiekosten: Prognose PV + PortaSplit" : "Reichweite mit niedrigeren Energiekosten" }); res = res || r; }
  saveState();
  return res;
}
function energyTickToast() {
  try {
    const r = energyTick(); if (!r) return;
    const f = finCfg();
    setTimeout(() => toast(`⚡ Energiekosten eingepreist: Strom ${fmtAmt(f.stromkosten)} € · Heizung ${fmtAmt(f.heizkosten)} € · Einspeisung ${fmtAmt(f.einspeisung)} €<br>Ausgaben jetzt ${fmtAmt(finExp(f))} €${xpOf(r.entry) ? ` · <span class="num">+${fmt(xpOf(r.entry))} XP</span>` : ""}`), 1400);
  } catch (e) {}
}
