/* ========== 3.192 Formen und Eigenheiten (Pauls Wunsch, 27.12.2026) ==========
   1. Bilder je Form: Für Figuren, die sich sichtbar verändern, kann Paul auf dem Gerät eigene Bilder je Form hinterlegen
      (im Bearbeiten-Blatt des Rivalen, gespeichert in KEY_RIVALS unter forms, also auch im Backup). Fehlt ein Formbild, gilt das Standardbild.
      Jinwoo und Deku je Entwicklungsstufe, Gon (Gon-san, ohne Nen), Frieza (Black Frieza ab 89), Escanor (Nacht, The One), Broly (Zorn, Legendär).
   2. Escanor – Sonnenstand (Pauls Vorgaben): Seine Stärke folgt der Sonne, ein Spektrum von 75 % seines Levels (Mitternacht) bis „The One“.
      12-Uhr-Kämpfe (3.193): je Kampf zufällig +2 bis +10, mit 10 % Chance „The One“ – Grundlevel 100 statt 90, alle übrigen Zuschläge (Wachstum, Klasse) kommen dazu.
      21-Uhr-Kämpfe: Nacht, etwa 71,5 statt 90. Im K.-o. (sonst immer 21 Uhr) verlangt sein Stolz ein Mittagsduell um 12 Uhr – 3.193 mit 87,5 % statt 50 % Chance,
      damit er wie gewünscht etwa einmal im Jahr das Turnier gewinnt (mit 50 % ginge das nicht: selbst immer als The One nur 1,5 % der Turniere).
   3. Broly – Wachsender Zorn und Kampfrausch (Pauls Vorgaben): Jede Niederlage im Turnier macht ihn stärker – 3.193: +2 Level, ohne Obergrenze –,
      nach drei Siegen in Folge verfliegt der Zorn. In Grundform nur noch S-Rang (86 statt 93,5), Legende erst als Legendärer Super-Saiyajin (ab Level 90 mit Zorn).
      3.195 (Pauls Wunsch „lass Broly wachsen, sodass er etwa einmal im Jahr gewinnt“): Im K.-o. stachelt ihn jeder Sieg weiter an (+2,75, dort verfliegt nichts) –
      600 Turniere: Titel 0,2 % → 8,2 %. Im Rundenkampf trifft er mit jedem Zug 10 % härter (rage in duelFight2, gilt auch in Duellen).
   Beide gelten erst, wenn die Figur im Turnier wirklich kämpft (nicht für alte Figuren auf ihrem Platz, T.alt). */
const RV_ESC = "rv04", RV_BROLY = "rv95";
const ESC_FX = { lo: 2, one: 10, oneP: 0.1, min: 0.75, ref: 5, koNoon: 0.875 };
const BROLY_FX = { rage: 0.1, step: 2, max: Infinity, calm: 3, lssj: 90, ko: 2.75 };
const sunOf = h => (1 + Math.cos(Math.PI * (h - 12) / 12)) / 2;   // 12 Uhr = 1, Mitternacht = 0
const tourFxOn = (T, id) => !!T && !(T.alt && T.alt[id]);
const escU = (T, k) => tourHash(T.seed, "sun", k);
const escOne = (T, k) => !!k && escU(T, k) < ESC_FX.oneP;
/* Mittag: The One (+10) oder gleichmäßig +2 bis +10 */
const escNoonB = (T, k) => { const u = k ? escU(T, k) : 0.5; return u < ESC_FX.oneP ? ESC_FX.one : ESC_FX.lo + (ESC_FX.one - ESC_FX.lo) * (u - ESC_FX.oneP) / (1 - ESC_FX.oneP); };
const escNight = (L, h) => ESC_FX.min * L + sunOf(h) * ((1 - ESC_FX.min) * L + ESC_FX.ref);
/* K.-o.-Kämpfe mit Escanor: mit 50 % Chance mittags statt abends */
function escNoonSlot(T, k, a, b, slot) { return /^k/.test(k) && (a === RV_ESC || b === RV_ESC) && tourFxOn(T, RV_ESC) && tourHash(T.seed, "noon", k) < ESC_FX.koNoon ? 0 : slot; }
/* Level eines Turnier-Rivalen im Kampf (vor Form und Klasse) */
function tourFxL(T, id, L, day, slot, k) {
  if (slot == null || !tourFxOn(T, id)) return L;
  if (id === RV_ESC) return slot === 0 ? L + escNoonB(T, k) : escNight(L, TOUR.slots[slot]);
  if (id === RV_BROLY) return L + rageAt(T, tourAt(T, day, slot));
  return L;
}
/* Brolys Zorn: wird in tourCalc in zeitlicher Reihenfolge seiner Kämpfe mitgezählt (Gruppen, Entscheidungsduelle, K.-o.) */
let BRZ = { id: null, run: false, lv: 0, st: 0, tl: [] };
function rageStart(T) { BRZ = { id: T.id, run: true, lv: 0, st: 0, tl: [] }; }
function rageDone() { BRZ.run = false; }
function rageHook(T, k, a, b, t, x) {
  if (!BRZ.run || BRZ.id !== T.id || (a !== RV_BROLY && b !== RV_BROLY) || !tourFxOn(T, RV_BROLY) || !x) return;
  const before = BRZ.lv;
  if (x.w === RV_BROLY && /^k/.test(k)) { BRZ.lv += BROLY_FX.ko; BRZ.st = 0; }   // K.-o.: jeder Sieg stachelt ihn weiter an
  else if (x.w === RV_BROLY) { if (++BRZ.st >= BROLY_FX.calm) { BRZ.lv = 0; BRZ.st = 0; } }
  else { BRZ.lv = Math.min(BROLY_FX.max, BRZ.lv + BROLY_FX.step); BRZ.st = 0; }
  BRZ.tl.push({ t, k, before, after: BRZ.lv });
}
function rageAt(T, t) {
  if (!T || !tourFxOn(T, RV_BROLY)) return 0;
  if (BRZ.run && BRZ.id === T.id) return BRZ.lv;
  if (BRZ.id !== T.id && typeof tourCalc === "function") { try { if (typeof tourCMem !== "undefined") tourCMem.k = ""; tourCalc(T); } catch (e) {} }
  if (BRZ.id !== T.id) return 0;
  const e = BRZ.tl.find(x => x.t === t); if (e) return e.before;
  const p = BRZ.tl.filter(x => x.t < t).pop(); return p ? p.after : 0;
}
/* Kurzer Zustand für Kampfkarten: Escanor nach Uhrzeit, Broly nach Zorn */
function tourFxTag(T, id, day, slot, k) {
  if (!tourFxOn(T, id) || slot == null) return "";
  if (id === RV_ESC) return slot === 0 ? (escOne(T, k) ? "☀ The One" : `☀ Mittag +${fmt1(escNoonB(T, k))}`) : "🌙 Nacht";
  if (id === RV_BROLY) { const z = rageAt(T, tourAt(T, day, slot)); return z ? `🔥 Zorn +${fmt1(z)}` : ""; }
  return "";
}

/* ---------- Bilder je Form ---------- */
const RIVAL_FORMS = {
  rvA2: { main: "wenn für eine Stufe kein eigenes Bild gesetzt ist", list: () => ARCH_STAGES.map(([L, n], i) => ["s" + i, n, i ? `ab Level ${L}` : `unter Level ${ARCH_STAGES[1][0]}`]) },
  rv41: { main: "wenn für eine Stufe kein eigenes Bild gesetzt ist", list: () => DEKU_STAGES.map(([L, n], i) => ["s" + i, n, i ? `ab Level ${L}` : `unter Level ${DEKU_STAGES[1][0]}`]) },
  rv96: { main: "Gon, wie man ihn kennt", list: () => [["san", "Gon-san", "solange Gon-san anhält (Level 99)"], ["nonen", "Ohne Nen", "nach Gon-san, bis er zurück auf seinem Weg ist"]] },
  rv51: { main: "Golden Frieza", list: () => [["black", "Black Frieza", "ab Level 89 (etwa 2030)"]] },
  rv04: { main: "tagsüber und in 12-Uhr-Kämpfen", list: () => [["night", "Nacht", "18–6 Uhr und in 21-Uhr-Kämpfen"], ["one", "The One", "wenn er mittags zu The One wird (10 %)"]] },
  rv95: { main: "Grundform ohne Zorn (S-Rang)", list: () => [["zorn", "Zorn", "im Turnier mit Zorn, solange er unter Level 90 bleibt"], ["lssj", "Legendärer Super-Saiyajin", "im Turnier mit Zorn ab Level 90 – nur so ist er Legende"]] }
};
/* Welche Form gerade gilt. ctx (optional): { T, t, day, slot, k } für einen Turnierkampf */
function rivalFormKey(r, ctx) {
  const id = r[0], t = (ctx && ctx.t) || Date.now();
  try {
    if (id === "rvA2") { const L = rivalLevel(r, Math.min(t, Date.now())); return "s" + ARCH_STAGES.reduce((a, s, i) => L >= s[0] ? i : a, 0); }
    if (id === "rv41") { const L = rivalLevel(r, Math.min(t, Date.now())); return "s" + DEKU_STAGES.reduce((a, s, i) => L >= s[0] ? i : a, 0); }
    if (id === "rv96" && typeof GON !== "undefined") { const g = gonSt(); if (g && t >= g.t0) { if (t < g.t1) return "san"; if (t < g.t1 + GON.rec * DAY) return "nonen"; } return null; }
    if (id === "rv51") return rivalLevel(r, Math.min(t, Date.now())) >= 89 ? "black" : null;
    if (id === RV_ESC) { if (ctx && ctx.T && ctx.slot != null && tourFxOn(ctx.T, id)) return ctx.slot === 0 ? (escOne(ctx.T, ctx.k) ? "one" : null) : "night"; const h = hourOf(t); return h >= 6 && h < 18 ? null : "night"; }
    if (id === RV_BROLY) { const T = ctx && ctx.T ? ctx.T : S && S.tour && typeof tourRunning === "function" && tourRunning(Date.now()) ? S.tour : null;
      const z = T ? rageAt(T, ctx && ctx.T ? tourAt(T, ctx.day, ctx.slot) : t) : 0; if (!z) return null;
      const L = (ctx && ctx.T ? tourLvAt(T, id, ctx.day) + (T.bst || 0) : rivalLevel(r, Math.min(t, Date.now()))) + z; return L >= BROLY_FX.lssj ? "lssj" : "zorn"; }
  } catch (e) {}
  return null;
}
const rivalFormImg = (id, key) => ((rivalEditLoad()[id] || {}).forms || {})[key] || null;
/* Abschnitt im Bearbeiten-Blatt */
function rivalFormsHtml(id) {
  const F = RIVAL_FORMS[id]; if (!F) return "";
  const r = RIVALS.find(x => x[0] === id), tc = tierOf(rivalLevel(r))[1], cur = rivalFormKey(r), main = (rivalEditLoad()[id] || {}).img;
  const row = ([k, n, w]) => { const im = rivalFormImg(id, k);
    return `<div style="display:flex;align-items:center;gap:10px"><span class="ravatar" style="width:44px;height:44px;font-size:14px;--tc:${tc}${im ? "" : ";opacity:.45"}">${im ? `<img src="${im}" alt="">` : main ? `<img src="${main}" alt="">` : rivalSvg(id, tc)}</span>
      <div style="flex:1;min-width:0"><b style="font-size:14px">${esc(n)}</b>${cur === k ? ` <span class="small" style="color:var(--ok)">· jetzt</span>` : ""}<div class="small muted">${esc(w)}</div></div>
      <label class="btn" style="width:auto;padding:7px 10px;font-size:13px;flex:none">${im ? "Ändern" : "Bild"}<input type="file" accept="image/*" class="rv-ffile" data-fk="${k}" style="display:none"></label>${im ? `<button type="button" class="link small" style="flex:none" data-act="rivalformdel" data-id="${id}:${k}" aria-label="Bild für ${esc(n)} entfernen">✕</button>` : ""}</div>`; };
  return `<div class="field"><label>Bilder je Form</label><div class="small muted">Standardbild oben: ${esc(F.main)}. Ohne eigenes Formbild bleibt das Standardbild.</div><div style="display:grid;gap:8px;margin-top:6px">${F.list().map(row).join("")}</div></div>`;
}
/* Erklärung der Eigenheiten (Bearbeiten-Blatt, Duell) */
function rivalFxNote(id) {
  if (id === RV_ESC) return "☀ Sonnenstand: Im Turnier folgt seine Stärke der Sonne – mittags +2 bis +10 Level, mit 10 % Chance wird er zu „The One“ (Grundlevel 100), abends nur etwa 80 % seines Levels. Im K.-o. verlangt er meist ein Mittagsduell (87,5 %).";
  if (id === RV_BROLY) return "🔥 Wachsender Zorn: In Grundform S-Rang. Jede Niederlage im Turnier macht ihn +2 Level stärker, ohne Obergrenze – ab Level 90 kämpft er als Legendärer Super-Saiyajin. Nach drei Siegen in Folge ist der Zorn verflogen – außer im K.-o.: Dort macht ihn jeder Sieg +2,75 stärker. Kampfrausch: Im Rundenkampf trifft er mit jedem Zug 10 % härter – schnelle Siege zählen.";
  return "";
}
document.addEventListener("change", ev => {
  const el = ev.target; if (!el.classList || !el.classList.contains("rv-ffile") || !el.files[0] || !sheetCtx || sheetCtx.kind !== "rival") return;
  readRivalImg(el.files[0], sheetCtx.id, el.dataset.fk);
});
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act='rivalformdel']"); if (!b || !S) return;
  const [id, k] = b.dataset.id.split(":"), E = rivalEditLoad();
  if (E[id] && E[id].forms) { delete E[id].forms[k]; if (!Object.keys(E[id].forms).length) delete E[id].forms; if (!E[id].img && !E[id].name && !E[id].nick && !E[id].forms) delete E[id]; }
  rivalEditSave(); render(); openRivalEdit(id);
});
