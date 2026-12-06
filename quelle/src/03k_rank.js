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
  ["rv22", "Yasuo Kondō", "Der Schläfer", 17.5, 0.00, 0.5],
  /* Erweiterung 1.93: mehr Rivalen rund um Pauls Bereich (35–65) und einige A/S-Ränge zum Selbst-Umbenennen */
  ["rv51", "Kōjirō Yamakaze", "Bergwind", 85.5, 0.02, 0.6],
  ["rv50", "Tatsuya Hagane", "Stahldrache", 79.0, 0.03, 0.8],
  ["rv48", "Raiden Kuroki", "Blitzschwert", 74.0, 0.05, 1.0],
  ["rv49", "Shinobu Asakura", "Lautloser Schatten", 69.3, 0.07, 1.1],
  ["rv23", "Akira Hondō", "Der Frühaufsteher", 64.2, 0.06, 1.0],
  ["rv24", "Masaru Kitagawa", "Bergbrecher", 63.1, 0.04, 1.1],
  ["rv25", "Ryō Sakurai", "Kirschblütenklinge", 61.0, 0.08, 1.2],
  ["rv26", "Jun Hayashi", "Der Wanderer", 60.1, 0.05, 0.9],
  ["rv27", "Kaito Minami", "Südwind", 59.3, 0.07, 1.3],
  ["rv28", "Shinji Okabe", "Eisenfaust", 57.5, 0.03, 1.0],
  ["rv29", "Takumi Aoyama", "Blauer Berg", 55.4, 0.11, 1.2],
  ["rv30", "Yuki Hanazawa", "Schneefeder", 53.8, 0.06, 1.1],
  ["rv31", "Satoshi Kudō", "Der Rechner", 52.0, 0.04, 0.9],
  ["rv32", "Isamu Nakano", "Mutiges Herz", 50.6, 0.09, 1.3],
  ["rv33", "Tetsuya Mori", "Waldwächter", 49.0, 0.05, 1.0],
  ["rv34", "Hikaru Ueda", "Lichtläufer", 48.3, 0.12, 1.4],
  ["rv35", "Makoto Ikeda", "Der Ehrliche", 46.9, 0.03, 0.8],
  ["rv36", "Ryōta Kaneko", "Goldjunge", 46.2, 0.07, 1.2],
  ["rv37", "Genki Ōta", "Energiebündel", 44.8, 0.10, 1.5],
  ["rv38", "Noboru Fukuda", "Aufsteiger", 44.0, 0.13, 1.0],
  ["rv39", "Yoshirō Ishii", "Steinherz", 42.0, 0.01, 0.9],
  ["rv40", "Keita Murata", "Dorfheld", 41.1, 0.04, 1.1],
  ["rv41", "Tomoya Sasaki", "Der Pünktliche", 38.6, 0.02, 0.8],
  ["rv42", "Akio Hirano", "Feierabendkrieger", 37.4, 0.00, 1.0],
  ["rv43", "Yūsuke Maeda", "Der Vertröster", 36.2, -0.02, 0.9],
  ["rv44", "Kenta Nishida", "Wochenendheld", 35.0, 0.03, 1.4],
  ["rv45", "Hideo Kawai", "Der Gemütliche", 31.8, -0.01, 0.7],
  ["rv46", "Shōta Iwasaki", "Bildschirmmönch", 27.5, -0.03, 0.8],
  ["rv47", "Minoru Takeda", "Der Abgehängte", 21.5, -0.02, 0.6]
];
/* Gezeichnete Avatare (ab 1.93): aus der ID erzeugt – Hautton, Frisur (6 Formen), Haar- und Augenfarbe, Extras (Stirnband, Narbe, Brille, Bart).
   Eigene Bilder (Umbenennen) haben Vorrang. */
const AV_SKIN = ["#F1C7A5", "#E2AE87", "#C98E66", "#9C6B4A"], AV_HAIR = ["#1B1B22", "#3B2A20", "#7A4A2A", "#E8C66A", "#C8CDD8", "#B23A3A", "#2F5DA8", "#2E7D5B", "#F4F1EA", "#6B3FA0"], AV_EYE = ["#2B2B2B", "#3A6FD8", "#2E9E6B", "#B8862B", "#C0392B", "#7B4FC9"];
function rivalSvg(id, ring) {
  const h = k => hashStr(id + ":" + k), pick = (a, k) => a[Math.floor(h(k) * a.length) % a.length];
  const skin = pick(AV_SKIN, "s"), hair = pick(AV_HAIR, "h"), eye = pick(AV_EYE, "e"), style = Math.floor(h("st") * 6) % 6, extra = Math.floor(h("x") * 7) % 7;
  const HAIR = [
    `<path d="M14 30 L18 12 L24 22 L28 8 L33 21 L38 9 L42 22 L48 13 L50 30 Q32 18 14 30Z" fill="${hair}"/>`,
    `<path d="M14 31 Q14 12 32 11 Q50 12 50 31 Q46 20 32 19 Q19 20 14 31Z" fill="${hair}"/>`,
    `<path d="M12 46 Q10 14 32 11 Q54 14 52 46 L46 46 Q48 24 32 21 Q17 24 18 46Z" fill="${hair}"/>`,
    `<path d="M27 6 L37 6 L38 24 L26 24Z" fill="${hair}"/><path d="M15 31 Q16 22 26 20 L26 24 Q19 26 15 31Z M49 31 Q48 22 38 20 L38 24 Q45 26 49 31Z" fill="${hair}" opacity=".6"/>`,
    `<path d="M14 30 Q15 11 34 11 Q52 13 50 30 Q40 15 22 26 Q18 27 14 30Z" fill="${hair}"/><path d="M33 12 Q46 6 54 14 Q46 12 40 17Z" fill="${hair}"/>`,
    `<path d="M15 30 Q15 13 32 12 Q49 13 49 30 L45 26 L41 31 L37 25 L32 31 L27 25 L23 31 L19 26Z" fill="${hair}"/>`
  ];
  const EX = [
    "", "", "",
    `<rect x="14" y="22" width="36" height="5" rx="2" fill="${pick(["#C0392B", "#2F5DA8", "#F4F1EA"], "b")}"/>`,
    `<path d="M40 30 L45 39" stroke="#8B3A3A" stroke-width="1.6" stroke-linecap="round"/>`,
    `<g fill="none" stroke="#1B1B22" stroke-width="1.4"><circle cx="25.5" cy="33" r="4.2"/><circle cx="38.5" cy="33" r="4.2"/><path d="M29.7 33h4.6"/></g>`,
    `<path d="M22 44 Q32 49 42 44" stroke="${hair}" stroke-width="3" fill="none" stroke-linecap="round"/>`
  ];
  return `<svg viewBox="0 0 64 64" aria-hidden="true" style="width:100%;height:100%;display:block"><rect width="64" height="64" fill="${ring}" opacity=".18"/>
    <path d="M16 64 Q18 50 32 50 Q46 50 48 64Z" fill="${pick(["#2A323D", "#3B4757", "#5A3B2A", "#2E4A3A", "#3D2E57"], "c")}"/>
    <ellipse cx="32" cy="33" rx="15" ry="17" fill="${skin}"/>
    <path d="M23 30.5 L28 29.6 M36 29.6 L41 30.5" stroke="#2B2B2B" stroke-width="1.6" stroke-linecap="round"/>
    <ellipse cx="25.5" cy="33.5" rx="2.4" ry="2.8" fill="${eye}"/><ellipse cx="38.5" cy="33.5" rx="2.4" ry="2.8" fill="${eye}"/>
    <circle cx="26.3" cy="32.6" r=".8" fill="#fff"/><circle cx="39.3" cy="32.6" r=".8" fill="#fff"/>
    <path d="M28 42 Q32 ${h("m") > 0.5 ? 44.5 : 41.5} 36 42" stroke="#7A3B2E" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${HAIR[style]}${EX[extra]}</svg>`;
}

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
  if (!S || !S.createdAt || !S.rulesV) return null;   // erst nach den Migrationen (sonst falsches Startlevel)
  const L = model().level, now = Date.now(); S.rivals = S.rivals || { passed: {} };
  const fresh = !S.rivals.init, got = [];
  /* Neu hinzugekommene Rivalen (z. B. Erweiterung 1.93) werden wie beim ersten Öffnen still eingeordnet */
  if (!S.rivals.known) S.rivals.known = fresh ? [] : RIVALS.filter(r => +r[0].slice(2) <= 22).map(r => r[0]);
  let changed = false;
  for (const r of RIVALS) { const isNew = !S.rivals.known.includes(r[0]); if (isNew) { S.rivals.known.push(r[0]); changed = true; }
    if (S.rivals.passed[r[0]]) continue; if (L > rivalLevel(r, now)) { S.rivals.passed[r[0]] = isNew && !fresh ? (S.rivals.init || now) : now; changed = true; if (!fresh && !isNew) got.push(r); } }
  if (fresh) { S.rivals.init = now; saveState(); return null; }
  if (changed && !got.length) saveState();
  if (!got.length) return null;
  if (got.length > 5) { saveState(); return null; }   // Sprung (z. B. Backup geladen, Umbau): still einordnen statt Truhenflut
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
    h += `<${tag} class="rrow${x.me ? " me" : ""}"${x.me ? "" : ` data-act="rivaledit" data-id="${x.id}" aria-label="${esc(x.name)} bearbeiten"`} style="--tc:${tr[1]}"><span class="rpos num">${x.pos}</span><span class="ravatar" aria-hidden="true">${x.me ? avatarHtml() : img ? `<img src="${img}" alt="">` : rivalSvg(x.id, tr[1])}</span>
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
      <div style="display:flex;align-items:center;gap:14px"><span class="ravatar" style="width:72px;height:72px;font-size:22px;--tc:${tierOf(rivalLevel(r))[1]}">${img ? `<img src="${img}" alt="">` : rivalSvg(id, tierOf(rivalLevel(r))[1])}</span>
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
