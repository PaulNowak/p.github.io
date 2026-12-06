/* ========== Rangliste mit fiktiven Rivalen (ab 1.91, Pauls Wunsch) ==========
   Eigene, frei erfundene Figuren im Stil von Anime-Heldenrängen (keine bekannten Figuren).
   Level 100 = absolutes Lebensziel (niemand erreicht es). Nach dem Aufbau der App ist Level 30 die Referenz
   (≈ Median, z. B. Status L30 = Ost-Median), der Durchschnittsmann liegt also bei etwa 30–35.
   Rivalen bewegen sich: Grundlevel + Trend pro Woche + ruhige Schwankung (deterministisch, ab 01.12.2026). */
const RIVAL_T0 = new Date(2026, 11, 1).getTime();
/* [ID, Name, Beiname, Grundlevel, Trend/Woche, Schwankung] */
const RIVALS = [
  ["rv01", "Ryūji Kurogane", "Der Unbesiegte", 97.2, 0.01, 0.3],
  ["rv02", "Takeru Hoshino", "Sternenfaust", 93.1, 0.03, 0.6],
  ["rv03", "Ren Amagiri", "Schattenklinge", 88.4, 0.05, 0.8],
  ["rv04", "Daisuke Ōmori", "Eiserner Wall", 82.3, 0.04, 0.7],
  ["rv05", "Haruto Sakaki", "Sturmläufer", 76.5, 0.08, 1.0],
  ["rv06", "Kenji Arashi", "Donnerfaust", 71.2, 0.06, 1.1],
  ["rv07", "Shō Mikazuki", "Mondjäger", 66.4, 0.10, 1.0],
  ["rv08", "Yūto Kagami", "Spiegelkrieger", 62.0, 0.07, 1.2],
  ["rv09", "Riku Tanabe", "Der Unermüdliche", 58.6, 0.12, 0.9],
  ["rv10", "Kōta Morimoto", "Eisenwille", 56.1, 0.05, 1.3],
  ["rv11", "Sora Fujimura", "Himmelsstürmer", 54.2, 0.09, 1.1],
  ["rv12", "Daichi Kimura", "Felsenherz", 52.6, 0.03, 0.8],
  ["rv13", "Itsuki Nagase", "Der Stille", 51.0, 0.06, 1.0],
  ["rv14", "Hayato Ishida", "Flinker Falke", 49.4, 0.10, 1.4],
  ["rv15", "Tsubasa Ono", "Morgenläufer", 47.8, 0.04, 1.0],
  ["rv16", "Kazuki Yamada", "Der Sammler", 45.5, 0.02, 0.8],
  ["rv17", "Naoki Endō", "Halbherz", 42.6, -0.02, 1.2],
  ["rv18", "Shun Takahashi", "Der Zögerer", 39.4, 0.00, 0.9],
  ["rv19", "Taro Suzuki", "Durchschnittsmann", 33.0, 0.00, 0.5],
  ["rv20", "Hiro Satō", "Der Bequeme", 29.5, -0.03, 0.7],
  ["rv21", "Gorō Matsuda", "Sofa-Ritter", 24.0, -0.02, 0.6],
  ["rv22", "Yasuo Kondō", "Der Schläfer", 17.5, 0.00, 0.5]
];
/* Geschätzter Anteil der Männer unter einem Level (Level 30 = Median nach Aufbau der Referenzen) */
const MEN_PCT = [[0, 0], [15, 10], [25, 33], [30, 50], [35, 62], [40, 72], [50, 86], [60, 94], [70, 98], [80, 99.5], [90, 99.9], [100, 99.99]];
function menPct(L) { for (let i = 1; i < MEN_PCT.length; i++) { const [a, pa] = MEN_PCT[i - 1], [b, pb] = MEN_PCT[i]; if (L <= b) return pa + (pb - pa) * (L - a) / (b - a); } return 99.99; }
function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
function rivalLevel(r, t = Date.now()) {
  const [id, , , base, trend, amp] = r, wk = (t - RIVAL_T0) / (7 * DAY), ph = hashStr(id) * 2 * Math.PI;
  return clamp(base + trend * wk + amp * (0.6 * Math.sin(wk * 0.9 + ph) + 0.4 * Math.sin(wk * 2.3 + ph * 1.7)), 1, 99.6);
}
/* Eigene Namen, Beinamen und Bilder der Rivalen (ab 1.92, Pauls Wunsch): nur auf dem Gerät und im Backup,
   nie im öffentlichen Code. Eigener Speicher-Schlüssel, damit die Bilder nicht bei jedem Speichern mitgeschrieben werden. */
const KEY_RIVALS = "grind.rivals.v1";
let RIVAL_EDIT = null;
function rivalEditLoad() { if (RIVAL_EDIT) return RIVAL_EDIT; try { RIVAL_EDIT = JSON.parse(store.get(KEY_RIVALS) || "{}") || {}; } catch (e) { RIVAL_EDIT = {}; } return RIVAL_EDIT; }
function rivalEditSave(obj) { if (obj) RIVAL_EDIT = obj; const ok = store.set(KEY_RIVALS, JSON.stringify(RIVAL_EDIT || {})); if (!ok) toast("Speicher voll – Bild konnte nicht gespeichert werden."); return ok; }
const rivalName = r => (rivalEditLoad()[r[0]] || {}).name || r[1];
const rivalNick = r => (rivalEditLoad()[r[0]] || {}).nick || r[2];
const rivalImg = r => (rivalEditLoad()[r[0]] || {}).img || null;
const tierOf = L => L >= 90 ? ["Legende", "#E3AE4A"] : L >= 80 ? ["S-Rang", "#A98BFF"] : L >= 65 ? ["A-Rang", "#4DA8FF"] : L >= 50 ? ["B-Rang", "#5DBE8B"] : L >= 35 ? ["C-Rang", "#C8874A"] : ["D-Rang", "#95A1AF"];
const initials = n => n.split(/\s+/).map(w => w[0]).join("").slice(0, 2);

function rankBoard(t = Date.now()) {
  const me = { id: "me", name: S.character.name || "Du", nick: (S.character.title || rankFor(model().level)[1]), L: model().level, me: true };
  const list = RIVALS.map(r => ({ id: r[0], name: rivalName(r), nick: rivalNick(r), L: rivalLevel(r, t), r })).concat([me]).sort((a, b) => b.L - a.L);
  list.forEach((x, i) => x.pos = i + 1);
  return list;
}
/* Überholen: beim ersten Mal still alle Rivalen unter dir als „überholt“ merken; danach je neu überholtem Rivalen Truhe + Meldung */
function rankTick() {
  if (!S || !S.createdAt) return null;
  const L = model().level, now = Date.now(); S.rivals = S.rivals || { passed: {} };
  const fresh = !S.rivals.init, got = [];
  for (const r of RIVALS) { if (S.rivals.passed[r[0]]) continue; if (L > rivalLevel(r, now)) { S.rivals.passed[r[0]] = now; if (!fresh) got.push(r); } }
  if (fresh) { S.rivals.init = now; saveState(); return null; }
  if (!got.length) return null;
  const top = got.sort((a, b) => b[3] - a[3])[0], tL = rivalLevel(top, now), tier = tL >= 80 ? 3 : tL >= 55 ? 2 : 1;
  if (goldCfg().on) addChest(S, tier, `Rivale überholt: ${rivalName(top)}`);
  saveState();
  return got;
}
function rankTickToast() { try { const got = rankTick(); if (got) setTimeout(() => toast(`⚔ Du hast ${got.map(r => esc(rivalName(r))).join(", ")} überholt!${goldCfg().on ? "<br>Truhe gefunden." : ""}`), 400); } catch (e) {} }

function viewRank() {
  let h = topbar(subTop("rank")) + subSwitch("rank");
  const now = Date.now(), list = rankBoard(now), me = list.find(x => x.me), L = me.L;
  const above = list[me.pos - 2], below = list[me.pos];
  const H = S.hist || {}, k7 = toDateInput(now - 7 * DAY), L7 = H[k7] ? H[k7].c : null;
  const pos7 = L7 == null ? null : rankBoard(now - 7 * DAY).filter(x => !x.me).filter(x => x.L > L7).length + 1;
  h += `<div class="sheetcard" style="gap:12px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px"><div><div class="eyebrow">Dein Platz</div><div class="bignum num" style="font-size:44px;white-space:nowrap">#${me.pos}<small style="font-size:18px"> von ${list.length}</small></div></div>
      <div style="text-align:right"><div class="num" style="font-size:20px;font-weight:800">Top ${fmt1(100 - menPct(L))} %</div><div class="small muted">aller Männer (Schätzung)</div></div></div>
    ${pos7 != null && pos7 !== me.pos ? `<div class="small" style="color:${pos7 > me.pos ? "var(--ok)" : "var(--warn)"};font-weight:700">${pos7 > me.pos ? `▲ ${pos7 - me.pos} ${pos7 - me.pos === 1 ? "Platz" : "Plätze"}` : `▼ ${me.pos - pos7} ${me.pos - pos7 === 1 ? "Platz" : "Plätze"}`} in 7 Tagen</div>` : ""}
    ${above ? `<div class="rivalnext"><span class="small muted">Nächster Gegner</span><b>${esc(above.name)}</b><span class="small">noch <b class="num">${fmt1(above.L - L)}</b> Level ≈ ${fmt(Math.ceil((above.L - L) * XP_PER_LEVEL))} XP</span>${bar(clamp(1 - (above.L - L) / Math.max(0.5, above.L - (below ? below.L : L - 2)), 0, 1), "thin xp")}</div>` : `<div class="rivalnext"><b>Du führst die Rangliste an.</b><span class="small muted">Level 100 bleibt das Ziel.</span></div>`}
    ${below ? `<div class="small muted">Hinter dir: <b style="color:var(--ink)">${esc(below.name)}</b>, ${fmt1(L - below.L)} Level Abstand</div>` : ""}
  </div>`;
  h += `<section><div class="sechead"><h3>Rangliste</h3><span class="small muted">Level 100 = Lebensziel</span></div><div class="rlist">`;
  let medianShown = false;
  for (const x of list) {
    if (!medianShown && x.L < 32.5) { medianShown = true; h += `<div class="rmedian"><span>Ø Mann (Median) ≈ Level 30–35</span></div>`; }
    const tr = tierOf(x.L), d7 = x.me ? (L7 == null ? null : L - L7) : x.L - rivalLevel(x.r, now - 7 * DAY);
    const img = x.me ? null : rivalImg(x.r), tag = x.me ? "div" : "button";
    h += `<${tag} class="rrow${x.me ? " me" : ""}"${x.me ? "" : ` data-act="rivaledit" data-id="${x.id}" aria-label="${esc(x.name)} bearbeiten"`} style="--tc:${tr[1]}"><span class="rpos num">${x.pos}</span><span class="ravatar" aria-hidden="true">${x.me ? avatarHtml() : img ? `<img src="${img}" alt="">` : esc(initials(x.name))}</span>
      <span class="rmain"><b>${esc(x.name)}${x.me ? " (Du)" : ""}</b><span class="small muted">${esc(x.nick)} · <span style="color:${tr[1]}">${tr[0]}</span></span></span>
      <span class="rlv"><b class="num">${fmt1(x.L)}</b>${d7 == null || Math.abs(d7) < 0.05 ? `<span class="small muted num">±0</span>` : `<span class="small num" style="color:${d7 > 0 ? "var(--ok)" : "var(--warn)"}">${d7 > 0 ? "▲" : "▼"}${fmt1(Math.abs(d7))}</span>`}</span></${tag}>`;
  }
  if (!medianShown) h += `<div class="rmedian"><span>Ø Mann (Median) ≈ Level 30–35</span></div>`;
  h += `</div><div class="small muted" style="margin-top:10px">Alle Rivalen sind frei erfunden. Antippen zum Umbenennen oder für ein eigenes Bild (bleibt nur auf deinem Handy und im Backup). Sie verbessern oder verschlechtern sich mit der Zeit, manche schwanken. Überholst du einen zum ersten Mal, gibt es eine Truhe (ab Level 55 selten, ab 80 episch). „Top x %“ schätzt nach dem Aufbau der App: Level 30 entspricht etwa dem Median.</div></section>`;
  return h;
}

/* Rivalen bearbeiten (Name, Beiname, Bild) */
function openRivalEdit(id) {
  const r = RIVALS.find(x => x[0] === id); if (!r) return;
  const ed = rivalEditLoad()[id] || {}, img = ed.img;
  openSheet(`${sheetHead(rivalName(r), "Rivale bearbeiten")}
    <form data-form="rival" style="display:grid;gap:14px">
      <div style="display:flex;align-items:center;gap:14px"><span class="ravatar" style="width:72px;height:72px;font-size:22px;--tc:${tierOf(rivalLevel(r))[1]}">${img ? `<img src="${img}" alt="">` : esc(initials(rivalName(r)))}</span>
        <div style="display:grid;gap:8px"><label class="btn" style="width:auto;padding:9px 14px">Bild wählen<input type="file" accept="image/*" id="rv-file" style="display:none"></label>${img ? `<button type="button" class="link small" data-act="rivalimgdel" data-id="${id}">Bild entfernen</button>` : ""}</div></div>
      <div class="field"><label for="rv-name">Name</label><input class="input" id="rv-name" value="${esc(rivalName(r))}"></div>
      <div class="field"><label for="rv-nick">Beiname</label><input class="input" id="rv-nick" value="${esc(rivalNick(r))}"></div>
      <div class="small muted">Level und Entwicklung bleiben wie sie sind (Grundlevel ${fmt1(r[3])}). Name und Bild speichert nur dein Handy, im Backup sind sie enthalten.</div>
      <div class="btnrow"><button class="btn primary" type="submit" style="flex:1">Speichern</button>${ed.name || ed.nick || ed.img ? `<button class="btn" type="button" data-act="rivalreset" data-id="${id}">Original</button>` : ""}</div>
    </form>`, { kind: "rival", id });
}
function readRivalImg(file, id) {
  const fr = new FileReader();
  fr.onload = () => { const im = new Image(); im.onload = () => {
    const s = Math.min(im.width, im.height), c = document.createElement("canvas"); c.width = c.height = 128;
    c.getContext("2d").drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 128, 128);
    const E = rivalEditLoad(); E[id] = Object.assign({}, E[id], { img: c.toDataURL("image/jpeg", 0.8) });
    if (rivalEditSave()) { render(); openRivalEdit(id); toast("Bild gespeichert"); } };
    im.onerror = () => toast("Dieses Bildformat kann der Browser nicht lesen. Versuche JPG oder PNG.");
    im.src = fr.result; };
  fr.readAsDataURL(file);
}
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id, E = () => rivalEditLoad();
  if (a === "rivaledit") openRivalEdit(id);
  else if (a === "rivalimgdel") { if (E()[id]) delete E()[id].img; rivalEditSave(); render(); openRivalEdit(id); }
  else if (a === "rivalreset") { if (!armed(b, "Wirklich zurücksetzen?")) return; delete E()[id]; rivalEditSave(); render(); closeSheet(); toast("Original wiederhergestellt"); }
});
document.addEventListener("change", ev => { if (ev.target.id === "rv-file" && ev.target.files[0] && sheetCtx && sheetCtx.kind === "rival") readRivalImg(ev.target.files[0], sheetCtx.id); });
document.addEventListener("submit", ev => {
  const f = ev.target.closest('form[data-form="rival"]'); if (!f) return; ev.preventDefault();
  const id = sheetCtx.id, r = RIVALS.find(x => x[0] === id), name = $("#rv-name").value.trim(), nick = $("#rv-nick").value.trim(), E = rivalEditLoad();
  E[id] = Object.assign({}, E[id], { name: name && name !== r[1] ? name : undefined, nick: nick && nick !== r[2] ? nick : undefined });
  if (!E[id].name && !E[id].nick && !E[id].img) delete E[id];
  rivalEditSave(); render(); closeSheet(); toast("Gespeichert");
});
