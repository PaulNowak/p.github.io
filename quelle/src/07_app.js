/* Einstellungen */
const ACCENTS = [["blue", "Blau", "#6EA8FF", "#1F5FBF"], ["cyan", "Türkis", "#4FC2CF", "#13727F"], ["green", "Grün", "#5DBE8B", "#2F7D52"], ["gold", "Gold", "#E3AE4A", "#9C620F"], ["red", "Rot", "#E87B6B", "#B8432F"], ["violet", "Violett", "#A988DD", "#7A4FB5"]];
const TEXTS = [["", "Standard"], ["#FFFFFF", "Weiß"], ["#C9D1DB", "Hellgrau"], ["#DCE8FF", "Bläulich"], ["#F3E9D2", "Warm"]];
const isDark = () => { const t = S?.settings?.theme || "system"; return t === "dark" || (t === "system" && matchMedia("(prefers-color-scheme: dark)").matches); };
const isHex = v => /^#[0-9a-f]{6}$/i.test(v || "");
function swatchRow(act, items, cur) {
  return items.map(([k, label, col]) => `<button type="button" class="swatch-btn" data-act="${act}" data-v="${esc(k)}" aria-pressed="${cur === k}" aria-label="${esc(label)}" title="${esc(label)}"><span style="background:${col}"></span><small>${esc(label)}</small></button>`).join("");
}
function openSettings(panel) {
  const L = model().level, st = S.settings, acc = st.accent || "blue", tx = st.textColor || "", bars = st.bars || "gradient";
  const accCustom = isHex(acc) ? acc : "#6EA8FF", txCustom = isHex(tx) ? tx : "#E6EAF0";
  const tabs = [["char", "Charakter"], ["game", "Spiel"], ["sys", "System"], ["ui", "Design"], ["data", "Daten"]];   // Dailies entfallen (1.49), System (2.24)
  panel = panel || UI.setTab || "char";
  let h = sheetHead("Einstellungen", "Grind " + APP_VERSION);
  h += `<div class="seg" role="group" aria-label="Kategorie">${tabs.map(([k, v]) => `<button type="button" data-act="settab" data-tab="${k}" aria-pressed="${panel === k}">${v}</button>`).join("")}</div>`;
  h += `<form data-form="settings" style="display:grid;gap:14px">
  <div data-panel="char" style="display:grid;gap:14px" ${panel === "char" ? "" : "hidden"}>
    <div class="field"><label for="st-name">Name</label><input class="input" id="st-name" value="${esc(S.character.name)}"></div>
    <div class="field"><label for="st-weight">Körpergewicht (kg)</label><input class="input" id="st-weight" inputmode="decimal" value="${esc(String(S.settings.weight || 80).replace(".", ","))}"><span class="erk small muted">Für das Eiweiß-Ziel: voll ab 1,6 g pro kg (bei ${fmtAmt(bodyW())} kg also ${fmtAmt(Math.round(1.6 * bodyW()))} g am Tag). Trägst du dein Gewicht unter Körperwerte ein, folgt dieser Wert von selbst.</span></div>
    <div class="grid2"><div class="field"><label for="st-title">Titel</label><input class="input" id="st-title" value="${esc(S.character.title || "")}" placeholder="${esc(rankFor(L)[1])} (automatisch)"></div>
      <div class="field"><label for="st-start">Startdatum</label><input class="input" type="date" id="st-start" value="${esc(S.character.startDate || "")}"></div></div>
    <div class="btnrow"><button type="button" class="btn" data-act="avatar">Profilbild wählen</button>${AVATAR ? `<button type="button" class="btn" data-act="rmavatar">Profilbild entfernen</button>` : ""}</div>
  </div>
  <div data-panel="game" style="display:grid;gap:14px" ${panel === "game" ? "" : "hidden"}>
    ${GAME_LOCK ? `<div class="lockbox small"><b>🔒 Schreibgeschützt</b><span class="erk muted">Verfall, Serie, Zufalls-XP sowie Gold & Truhen bleiben fest auf den aktuellen Werten. Die Erinnerungen im Kalender kannst du weiter ändern.</span></div>` : ""}
    <label class="switch"><span><b>Verfall aktiv</b><br><span class="erk small muted">Skills mit Verfall verlieren täglich anteilig XP.</span></span><input type="checkbox" id="st-decay" ${st.decay !== false ? "checked" : ""}${lockAttr()}></label>
    <p class="erk small muted" style="margin:0">XP: Jeder Eintrag bringt XP im Verhältnis zu seinem Einfluss auf dein Charakterlevel (1 Level = ${fmt(XP_PER_LEVEL)} XP). Bei Gesundheit zählt die Form, also sofort und nicht erst am Zyklusende. Neue Kraft- und Ausdauerwerte bringen zusätzlich <b>Leistungs-XP</b>: Rekord 5–12 %, Fortschritt 2,5–6 %, Bestätigung 2,5 % deiner Durchschnittswoche. Je Übung zählt in 28 Tagen nur das beste Ergebnis, je Woche höchstens 40 %. Sie zählen fürs Wochenrennen, das Level bleibt der echte Messwert.</p>
    <div class="field"><span class="lbl">Serie: ein Tag zählt ab</span><div class="seg" role="group">${SERIE_OPTS.map(v => `<button type="button" data-act="serthr" data-v="${v}" aria-pressed="${serieThr() === v}"${lockAttr()}>${fmt(v * 100)} %</button>`).join("")}</div><span class="erk hint">der Tagesziele (Durchschnitt). Alle 7 Tage gibt es einen Serienschutz, höchstens 2 auf Vorrat; er rettet einen verpassten Tag.</span></div>
    <label class="switch"><span><b>Kraft-Test erinnern</b><br><span class="erk small muted">Alle 4 Wochen „Kraft-Test fällig“ in Erledigen und im Kalender. Standard aus, damit nichts zum schweren Testen drängt.</span></span><input type="checkbox" id="st-kraftrem" ${st.kraftRem ? "checked" : ""}></label>
    <label class="switch"><span><b>Klassisches Duell (Backup)</b><br><span class="erk small muted">Rivalen-Duelle und Turnier mit dem alten Kampfsystem rechnen, mit den bisherigen Werten für Ausrüstung und Fähigkeiten. Standard aus: Duell 2.0, jedes Attribut wirkt über seine Rolle.</span></span><input type="checkbox" id="st-duel1" ${st.duel1 ? "checked" : ""}></label>
    <label class="switch"><span><b>Pokémon-Bilder hinterlegen</b><br><span class="erk small muted">Eigene Bilder (auch GIFs) für Raid-Pokémon – einzeln über 📷 im Raid-Bild oder „Bild wählen“ im Pokédex. Sie bleiben nur auf diesem Gerät. Standard aus; hinterlegte Bilder werden weiter gezeigt.</span></span><input type="checkbox" id="st-pkimg" ${st.pkImg ? "checked" : ""}></label>
    <button type="button" class="btn" data-act="remopen">🔔 Erinnerungen im Kalender</button>
    ${rewardSettingsHtml()}
    <div style="display:grid;gap:8px"><h3>Ränge & Klassen</h3>
      <div class="small" style="display:grid;grid-template-columns:auto 1fr;gap:2px 12px">${S.ranks.map(r => `<span class="num muted">ab ${r[0]}</span><span${rankFor(L) === r ? ' style="font-weight:800;color:var(--gold)"' : ""}>${esc(r[1])}</span>`).join("")}</div>
      <h3 style="margin-top:6px">Klassen</h3><p class="erk small muted" style="margin:0">Bewertung für Attribute, Talente, Skills und den Charakter.</p>
      <div class="small" style="display:grid;grid-template-columns:auto auto 1fr;gap:6px 12px;align-items:center">${S.classes.map((c, k) => `<span class="classgem sm" style="--cc:${classColor(c[1])}">${esc(c[1])}</span><span class="num muted">${k ? "ab " + S.classes[k - 1][0] : "ab 0"}</span><span>${esc(c[2])}</span>`).join("")}</div></div>
  </div>
  <div data-panel="sys" style="display:grid;gap:14px" ${panel === "sys" ? "" : "hidden"}>${slSettingsHtml()}</div>
  <div data-panel="ui" style="display:grid;gap:16px" ${panel === "ui" ? "" : "hidden"}>
    <label class="switch"><span><b>Kurze Texte</b><br><span class="small muted">Nur das Wesentliche: Erklärungen und Hinweise ausblenden.</span></span><input type="checkbox" id="st-kurz" ${st.kurz ? "checked" : ""}></label>
    <div class="field"><span class="lbl">Darstellung</span><div class="seg" role="group">${[["system", "System"], ["light", "Hell"], ["dark", "Dunkel"]].map(([k, v]) => `<button type="button" data-act="theme" data-theme="${k}" aria-pressed="${(st.theme || "system") === k}">${v}</button>`).join("")}</div></div>
    <div class="field"><span class="lbl">Akzentfarbe (Hervorhebungen, Symbole, Buttons)</span><div class="swatches" id="st-acc">${swatchRow("accent", ACCENTS.map(a => [a[0], a[1], a[2]]), acc)}</div>
      <label class="colorpick"><input type="color" id="st-acc-custom" value="${accCustom}"><span>Eigene Farbe wählen</span></label></div>
    <div class="field"><span class="lbl">Schriftfarbe</span><div class="swatches" id="st-txt">${swatchRow("textcolor", TEXTS.map(t => [t[0] || "default", t[1], t[0] || "var(--ink)"]), tx || "default")}</div>
      <label class="colorpick"><input type="color" id="st-txt-custom" value="${txCustom}"><span>Eigene Farbe wählen</span></label></div>
    <div class="field"><span class="lbl">Erfolgsbalken</span><div class="seg" role="group">${[["gradient", "Farbverlauf"], ["accent", "Akzentfarbe"]].map(([k, v]) => `<button type="button" data-act="barstyle" data-v="${k}" aria-pressed="${bars === k}">${v}</button>`).join("")}</div>
      <div class="bar" style="margin-top:8px"><i style="width:70%;--w:70"></i></div></div>
    <label class="switch"><span><b>Effekte</b><br><span class="erk small muted">Konfetti beim Level-up und bei epischen Truhen, XP und Gold zählen hoch. Aus, wenn dein Gerät „Bewegung reduzieren“ nutzt.</span></span><input type="checkbox" id="st-fx" ${st.fx !== false ? "checked" : ""}></label>
    <label class="switch"><span><b>Level-Zahlen farbig</b><br><span class="erk small muted">Farbe nach Klasse, von Rot (E) über Gelb und Grün bis Blau, Violett, Gold (S) und Magenta (NL).</span></span><input type="checkbox" id="st-lvc" ${st.lvcolor !== false ? "checked" : ""}></label>
    <button type="button" class="btn" data-act="resetui">Design zurücksetzen</button>
  </div>
  <div data-panel="data" style="display:grid;gap:14px" ${panel === "data" ? "" : "hidden"}>
    ${previewSettingsHtml()}
    <div style="display:grid;gap:8px"><h3>Backup</h3><p class="erk small muted" style="margin:0">Alle Daten liegen nur auf diesem Gerät. Sichere sie regelmäßig als Datei, z. B. vor einem Handywechsel.</p>
      <div class="btnrow"><button type="button" class="btn" data-act="export">Backup speichern</button><label class="btn" for="st-file" style="cursor:pointer">Backup laden</label><input type="file" id="st-file" accept="application/json,.json" hidden></div>
      <p class="small muted" style="margin:0" id="st-persist"></p></div>
    <div style="display:grid;gap:4px"><h3>Automatische Sicherung</h3><p class="erk small muted" style="margin:0">Einmal am Tag beim Öffnen sichert die App den kompletten Stand auf diesem Handy (die letzten 7 Tage). „Laden“ stellt einen Tag wieder her, „Datei“ speichert ihn z. B. in iCloud Drive.</p>
      <div id="autolist" class="small muted">Wird geladen …</div></div>
    <p class="small muted" style="margin:0">Grind Version ${APP_VERSION} · <button type="button" class="link" data-act="checkupdate">Nach Update suchen</button></p>
    <div style="display:grid;gap:8px"><h3>Zurücksetzen</h3><button type="button" class="btn danger" data-act="wipe">Alle Daten auf diesem Gerät löschen</button></div>
  </div>
  <button class="btn primary" type="submit">Speichern</button>
  </form>`;
  openSheet(h, { kind: "settings" });
  fillAutoList();   // automatische Sicherungen (1.94)
  if (navigator.storage && navigator.storage.persisted) navigator.storage.persisted().then(p => { const el = $("#st-persist"); if (el) el.textContent = p ? "Der Browser hat dauerhaften Speicher zugesagt." : "Tipp: Als App zum Startbildschirm hinzugefügt, wird der Speicher seltener vom Browser aufgeräumt."; }).catch(() => {});
}
function refreshUiPanel() { const p = $('[data-panel="ui"]'); if (p && !p.hidden) { const y = document.querySelector(".sheet")?.scrollTop; openSettings("ui"); const s = document.querySelector(".sheet"); if (s && y) s.scrollTop = y; } }
function applyTheme() {
  const st = S?.settings || {}, t = st.theme || "system";
  if (t === "system") document.documentElement.removeAttribute("data-theme"); else document.documentElement.setAttribute("data-theme", t);
  document.documentElement.dataset.bars = st.bars || "gradient";
  const dark = isDark(), key = st.accent || "blue";
  const a = isHex(key) ? key : (() => { const x = ACCENTS.find(v => v[0] === key) || ACCENTS[0]; return dark ? x[2] : x[3]; })();
  let css = `--gold:${a};--gold-soft:color-mix(in srgb,${a} ${dark ? 20 : 16}%,var(--bg));`;
  if (isHex(st.textColor)) css += `--ink:${st.textColor};--muted:color-mix(in srgb,${st.textColor} 62%,var(--bg));`;
  let el = $("#user-theme"); if (!el) { el = document.createElement("style"); el.id = "user-theme"; document.head.appendChild(el); }
  el.textContent = `:root:root{${css}}`;
  const m = document.querySelector('meta[name="theme-color"]'); if (m && !m.media) m.content = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || m.content;
}

/* Toast + Level-up */
let toastTimer = null;
function toast(html, undoId) {
  let el = $("#toast"); if (el) el.remove();
  el = document.createElement("div"); el.className = "toast" + (sysOn() ? " sys" : ""); el.id = "toast";   // System-Fenster (2.23) el.setAttribute("role", "status");
  el.innerHTML = `<span>${html}</span>${undoId ? `<button data-act="undo" data-id="${esc(undoId)}">Rückgängig</button>` : ""}`;
  document.body.appendChild(el);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), undoId ? 5000 : 2600);
}
function showLevelUp(ups) {
  const top = ups[0], rest = ups.slice(1, 5);
  const el = document.createElement("div"); el.className = "levelup"; el.id = "levelup";
  if (sysOn()) el.innerHTML = sysLevelUpHtml(ups); else el.innerHTML = `<div class="card"><div class="eyebrow">Level up</div><div class="bignum num">${top.level}</div><h2>${esc(top.name)}</h2>${top.char ? `<p class="small muted" style="margin:6px 0 0">Rang: <b>${esc(rankFor(top.level)[1])}</b></p>` : ""}${rest.length ? `<p class="small muted" style="margin:10px 0 0">${rest.map(u => `${esc(u.name)} → ${u.level}`).join("<br>")}</p>` : ""}<button class="btn gold block" style="margin-top:16px" data-act="closelevel">Weiter</button></div>`;
  el.addEventListener("click", e => { if (e.target === el) el.remove(); });
  document.body.appendChild(el);
  confetti(top.char ? 160 : 90, sysOn());   // 2.29
  if (navigator.vibrate) try { navigator.vibrate([30, 40, 60]); } catch (e) {}
}

/* ========== Effekte (2.29) ==========
   Hochzählende Zahlen (XP in der Meldung, Gold in der Truhe) und Konfetti beim Level-up und bei epischen Truhen.
   Abschaltbar unter Einstellungen → Design; aus, wenn das Gerät „Bewegung reduzieren“ verlangt. */
const fxOn = () => S?.settings?.fx !== false && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
/* Alle Elemente mit data-cu im Bereich von 0 (bzw. data-cu-from) auf ihren Wert zählen. Der fertige Text steht schon drin (ohne Effekte bleibt er). */
function fxCount(root, dur = 700) {
  if (!root || !fxOn()) return;
  for (const el of root.querySelectorAll("[data-cu]")) {
    const to = +el.dataset.cu, from = +(el.dataset.cuFrom || 0), unit = el.dataset.cuUnit || "", sign = el.dataset.cuSign === "1", pre = el.dataset.cuPre || "";
    if (!isFinite(to) || to === from) continue;
    const txt = v => `${pre}${sign ? (v > 0 ? "+" : v < 0 ? "−" : "") : ""}${fmt(Math.abs(Math.round(v)))}${unit}`, t0 = performance.now();
    const step = now => { if (!el.isConnected) return; const p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 3); el.textContent = txt(from + (to - from) * k); if (p < 1) requestAnimationFrame(step); };
    el.textContent = txt(from); requestAnimationFrame(step);
  }
}
/* Konfetti: eine Leinwand über allem, die Klicks durchlässt und sich nach ~2 s selbst entfernt */
function confetti(n = 120, sys = false) {
  if (!fxOn() || !document.body) return;
  const cv = document.createElement("canvas"), dpr = Math.min(2, window.devicePixelRatio || 1), W = innerWidth, H = innerHeight;
  cv.className = "confetti"; cv.width = W * dpr; cv.height = H * dpr; cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const ctx = cv.getContext("2d"); if (!ctx) { cv.remove(); return; } ctx.scale(dpr, dpr);
  const gold = getComputedStyle(document.documentElement).getPropertyValue("--gold").trim() || "#E3AE4A";
  const cols = sys ? ["#45C4FF", "#7FD6FF", "#E6F5FF", "#2E8BFF", "#A98BFF"] : [gold, "#E07A63", "#5DBE8B", "#6E9CE8", "#E7A54C", "#4FC2CF", "#A988DD"];
  const ps = Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6, v = 7 + Math.random() * 9, left = i % 2 === 0;
    return { x: left ? W * 0.15 : W * 0.85, y: H * 0.62, vx: Math.cos(a) * v * (left ? 0.7 : -0.7) + (left ? 2.2 : -2.2), vy: Math.sin(a) * v, w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35, c: cols[i % cols.length] }; });
  const t0 = performance.now(), life = 2100;
  const frame = now => { const t = now - t0; ctx.clearRect(0, 0, W, H);
    for (const p of ps) { p.vy += 0.32; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - life * 0.6) / (life * 0.4)); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); ctx.restore(); }
    if (t < life) requestAnimationFrame(frame); else cv.remove(); };
  requestAnimationFrame(frame);
}

/* Profilbild verkleinern (320 px, JPEG) */
function readAvatar(file) {
  const fr = new FileReader();
  fr.onload = () => { const img = new Image(); img.onload = () => {
    const s = Math.min(img.width, img.height), c = document.createElement("canvas"); c.width = c.height = 320;
    c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 320, 320);
    AVATAR = c.toDataURL("image/jpeg", 0.85); saveAvatar(); closeSheet(); render(); toast("Profilbild gespeichert"); };
    img.onerror = () => toast("Dieses Bildformat kann der Browser nicht lesen. Versuche JPG oder PNG.");
    img.src = fr.result; };
  fr.readAsDataURL(file);
}

/* Backup speichern / laden */
async function exportBackup() {
  const name = `grind-backup-${toDateInput(Date.now())}.json`;
  const blob = new Blob([JSON.stringify(backupData())], { type: "application/json" });
  try {
    const file = new File([blob], name, { type: "application/json" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Grind Backup" }); S.lastExport = Date.now(); saveState(); render(); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  S.lastExport = Date.now(); saveState(); render();
  toast("Backup gespeichert");
}
function importFile(file) {
  const fr = new FileReader();
  fr.onload = () => {
    try { restoreBackup(JSON.parse(fr.result)); checkBadges(); closeSheet(); UI.stack = []; UI.tab = "held"; applyTheme(); render(); toast("Daten geladen"); }
    catch (e) { toast(esc(e.message || "Die Datei konnte nicht gelesen werden.")); }
  };
  fr.readAsText(file);
}

/* Zweistufige Bestätigung */
function armed(btn, label) { if (btn.dataset.armed) return true; btn.dataset.armed = "1"; btn.textContent = label; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; } }, 4000); return false; }

/* ========== Ereignisse ========== */
document.addEventListener("click", e => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id;
  switch (a) {
    case "tab": UI.tab = b.dataset.tab; if (UI.tab === "held" && b.closest("#tabs")) UI.stack = []; if (UI.tab === "hist") UI.histAttr = null; render(); scrollTop0(); break;
    case "open": { if (b.dataset.tab) UI.tab = "held"; let nid = id; if (isThrough(nid)) nid = S.nodes[nid].parent; const via = b.dataset.via;
      if (via && via !== nid && UI.stack[UI.stack.length - 1] !== via) UI.stack.push(via);
      if (b.dataset.replace) { const k = UI.stack.indexOf(nid); UI.stack = k >= 0 ? UI.stack.slice(0, k + 1) : [nid]; } else UI.stack.push(nid); render(); scrollTop0(); break; }
    case "wdtoggle": wdSet(+b.dataset.k, b.getAttribute("aria-pressed") !== "true"); break;
    case "wdpreset": for (let k = 0; k < 7; k++) wdSet(k, b.dataset.p === "all" || (b.dataset.p === "work" && k < 5)); break;
    case "sort": UI.sort = b.dataset.sort; render(); break;
    case "toggleprofile": UI.profileOpen = !UI.profileOpen; render(); break;
    case "focusmove": { const from = $("#fo-from").value, to = $("#fo-to").value, err = focusCheck(from, to); if (err) { toast(err); return; }
      if (!armed(b, `${S.nodes[from].name} → ${S.nodes[to].name}? Nochmal tippen.`)) return;
      S.focus = (S.focus || []).concat([{ h: halfKey(), t: Date.now(), from, to, p: FOCUS.step }]); touch();
      if (S.best) { const m = model(); const C = Math.floor(m.level); if (C > (S.best.__char ?? -1)) S.best.__char = C; }   // Verschieben ist kein Rekord
      saveState(); render(); toast(`Fokus verschoben: ${S.nodes[from].name} → ${S.nodes[to].name}`); break; }
    case "focusundo": { const cur = focusThisHalf(); if (!cur) return; if (!armed(b, "Wirklich zurücknehmen?")) return; S.focus = S.focus.filter(f => f !== cur); saveState(); render(); toast("Fokus zurückgenommen"); break; }
    case "back": UI.stack.pop(); render(); scrollTop0(); break;
    case "home": UI.stack = []; render(); break;
    case "settings": openSettings(b.dataset.panel); break;
    case "openchest": { const c = openChest(id); if (c) { const nb = checkBadges(); render(); showChest([c]); if (nb.length) toast(`🏅 Abzeichen: ${nb.map(x => esc(x.name)).join(", ")}`); } break; }
    case "openall": { const cs = rewardStats().closed.map(x => openChest(x.c.id)).filter(Boolean); const nb = checkBadges(); render(); showChest(cs); if (nb.length) toast(`🏅 Abzeichen: ${nb.map(x => esc(x.name)).join(", ")}`); break; }
    case "buy": { const r = S.shop.find(x => x.id === id); if (!r) break; const v = (rewardStats().vouch[id] || 0) > 0;
      if (!armed(b, v ? "Gutschein einlösen?" : `Für ${fmt(effPrice(r))} kaufen?`)) return;
      const e = buyReward(id, v); if (!e) { toast("Nicht genug Gold."); break; } const nb = checkBadges(); render();
      toast(`♥ ${esc(r.name)} – ${v ? "Gutschein eingelöst" : goldTxt(-effPrice(r))}. Viel Spaß!${nb.length ? `<br>🏅 Abzeichen: ${nb.map(x => esc(x.name)).join(", ")}` : ""}`, e.id); break; }
    case "newreward": openRewardEditor(null); break;
    case "editreward": openRewardEditor(id); break;
    case "delreward": if (!armed(b, "Wirklich löschen?")) return; S.shop = S.shop.filter(x => x.id !== id); saveState(); closeSheet(); render(); toast("Belohnung gelöscht"); break;
    case "examplerewards": addExampleRewards(); render(); toast("3 Beispiele angelegt. Tippe auf eine Belohnung, um Name und Preis anzupassen."); break;
    case "tourgroups": openTourGroups(+id); break;   // 3.63
    case "tourjump": { const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); break; }   // 3.64
    case "close": sheetBack(); break;
    case "closelevel": $("#levelup")?.remove(); break;
    case "avatar": $("#avatar-file").click(); break;
    case "rmavatar": AVATAR = null; saveAvatar(); closeSheet(); render(); break;
    case "quick": { const t = S.tasks[id]; afterLog(logTask(id, t.step || 1)); break; }
    case "hq": { const a = +b.dataset.a; if (S.tasks[id] && a > 0) afterLog(logTask(id, a)); break; }   // Schnellknopf im Tagesplan (1.41)
    case "logsheet": if (TIME_KIND(id)) openTimeSheet(id); else openLogSheet(id); break;
    case "timesheet": openTimeSheet(id); break;
    case "touropen": UI.tab = "tour"; render(); scrollTop0(); break;   // Turnier (2.46)
    case "tourduel": openTourDuel(id); break;
    case "devoff": devAction(a, b); break;   // Softwareanalyse: Frei (2.85)
    case "faststart": case "faststop": case "fastsheet": case "fastsetstart": case "fastcancel": case "fastjuice": fastAction(a, b); break;   // Wasserfasten (2.45)
    case "wake": afterLog(logWake(wakeNow())); break;   // 3.128: 10 Minuten früher   // Schlafdauer aus „Ins Bett“ (2.29)
    case "wakesheet": { const tid = firstSrc("ghSchDau"); if (tid) openTimeSheet(tid, "wake"); break; }
    case "tlamt": { $("#tl-amt").value = b.dataset.v; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); updateTimePreview(); break; }
    case "tlday": { $("#tl-day").value = b.dataset.v; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); updateTimePreview(); break; }
    case "step": { const t = S.tasks[sheetCtx.id], inp = $("#log-amt"); const v = Math.max(0, (parseNum(inp.value) || 0) + (+b.dataset.d) * (t.step || 1)); inp.value = fmtAmt(v); updateLogPreview(); break; }
    case "enstep": { const e = allEntries().find(x => x.id === sheetCtx.id), t = S.tasks[e?.task] || {}, inp = $("#en-amt"); const v = Math.max(0, (parseNum(inp.value) || 0) + (+b.dataset.d) * (t.step || 1)); inp.value = fmtAmt(v); break; }
    case "undo": if (undoEntry(id)) { $("#toast")?.remove(); render(); const u = UNDO_INFO || {};
      toast(`Rückgängig gemacht${u.g < -0.5 ? ` · <span class="num">−${fmt(-u.g)}</span> Gold` : ""}${u.chests ? ` · ${u.chests === 1 ? "1 Truhe" : u.chests + " Truhen"} zurückgenommen` : ""}${u.bal < 0 ? `<br>Gold im Minus (<span class="num">−${fmt(-u.bal)}</span>): erst ausgleichen, dann wieder kaufen` : ""}`); } break;   // 2.59
    case "editentry": openEntrySheet(id); break;
    case "logopen": UI.logOpen = UI.logOpen === id ? null : id; render(); break;   // Verlauf kompakt (2.29)
    case "more": UI.logLimit += 100; render(); break;
    case "cat": UI.cat = b.dataset.cat; UI.q = ""; render(); break;
    case "toggledone": UI.showDone = !UI.showDone; render(); break;
    case "newtask": openTaskEditor(null, b.dataset.node); break;
    case "edittask": openTaskEditor(id); break;
    case "editnode": openNodeEditor(id); break;
    case "addnode": openNodeEditor(null, { parent: b.dataset.parent || null, weight: b.dataset.parent ? 10 : 15 }); break;
    case "newquest": { const firstAttr = Object.values(S.nodes).find(n => n.parent && !S.nodes[n.parent]?.parent); openNodeEditor(null, { parent: firstAttr ? firstAttr.id : null, kind: "quest", weight: 10, reqs: [] }); break; }
    case "kind": { const k = b.dataset.kind; $("#ne-kind").value = k; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); ["container", "xp", "wert", "quest"].forEach(x => { const el = $("#ne-k-" + x); if (el) el.hidden = x !== k; }); break; }
    case "pickcolor": document.querySelectorAll('[data-act="pickcolor"]').forEach(x => x.style.outline = x === b ? "3px solid var(--ink)" : "none"); break;
    case "addreq": { const first = Object.keys(S.tasks)[0]; $("#ne-reqs").insertAdjacentHTML("beforeend", reqRow({ task: first, target: null, done: 0 })); break; }
    case "addlink": { const leaf = Object.values(S.nodes).find(isXpLeaf); $("#te-links").insertAdjacentHTML("beforeend", linkRow({ node: leaf?.id, xp: 0, units: 0 })); updateLinkHint(); break; }
    case "rmrow": b.parentElement.remove(); updateLinkHint(); break;
    case "delnode": { if ([id, ...descendants(id)].some(x => isLockedNode(S.nodes[x]) || (model().pillars && model().pillars.byId[x]))) { toast("Gehört zum festen Regelwerk und lässt sich nicht löschen."); return; } const cnt = descendants(id).length; if (!armed(b, cnt ? `Mit ${cnt} Unterpunkten löschen?` : "Wirklich löschen?")) return; deleteNode(id); closeSheet(); UI.stack = UI.stack.filter(x => S.nodes[x]); render(); toast("Gelöscht"); break; }
    case "hon": healthOnRow(id); render(); toast("Wieder aufgenommen"); break;
    case "markopen": openMarkSheet(id); break;   // Körperwerte (2.65)
    case "lightmode": lightToggle(b.dataset.k); render(); break;   // Tageslicht ☁️/🪟 (2.67)
    case "setgroup": setModeToggle(b.dataset.k); render(); break;   // Harte Sätze: Muskelgruppe (3.43)
    case "mbvol": S.settings.mbLow = b.dataset.k === "low"; touch(); saveState(); render(); break;   // Volumenbedarf im Muskelaufbau-Score (3.172)
    case "zonemode": zoneToggle(b.dataset.k); render(); break;   // Zone 2 🏃/🔥 (2.72)   // Gesundheits-Zeile zurück (2.63)
    case "deltask": { const hr = typeof healthRowsOfTask === "function" ? healthRowsOfTask(id) : []; if (!armed(b, hr.length ? `Mit Zeile „${hr.map(i => i.name).join(", ")}“ löschen?` : "Wirklich löschen?")) return; } deleteTask(id); closeSheet(); render(); toast("Aufgabe gelöscht"); break;
    case "theme": S.settings.theme = b.dataset.theme; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); applyTheme(); saveState(); refreshUiPanel(); break;
    case "settab": UI.setTab = b.dataset.tab; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); document.querySelectorAll("[data-panel]").forEach(p => p.hidden = p.dataset.panel !== b.dataset.tab); break;
    case "accent": S.settings.accent = b.dataset.v; applyTheme(); saveState(); refreshUiPanel(); break;
    case "textcolor": S.settings.textColor = b.dataset.v === "default" ? "" : b.dataset.v; applyTheme(); saveState(); refreshUiPanel(); break;
    case "barstyle": S.settings.bars = b.dataset.v; applyTheme(); saveState(); refreshUiPanel(); break;
    case "resetui": delete S.settings.accent; delete S.settings.textColor; delete S.settings.bars; delete S.settings.lvcolor; delete S.settings.fx; applyTheme(); saveState(); refreshUiPanel(); break;
    case "export": exportBackup(); break;
    case "reloadapp": location.reload(); break;
    case "checkupdate": checkUpdate(true); break;
    case "wipe": if (!armed(b, "Wirklich alles löschen? Nochmal tippen.")) return; for (const k of store.keys()) if (k.startsWith("grind.")) store.del(k); S = null; LOGS = {}; AVATAR = null; LOGDB.drop(); RVDB.wipe(); closeSheet(); render(); break;
  }
});
document.addEventListener("toggle", e => { const d = e.target; if (d && d.dataset && d.dataset.ui) UI[d.dataset.ui] = d.open; }, true);   // auf-/zugeklappte Bereiche merken (1.41)
document.addEventListener("submit", e => {
  const f = e.target.closest("form[data-form]"); if (!f) return;
  e.preventDefault();
  const k = f.dataset.form;
  if (k === "fast") { saveFastForm(); return; }   // Wasserfasten (2.45)
  if (k === "mark") { saveMarkForm(f); return; }   // Körperwerte (2.65)
  if (k === "timelog") { const t = timeSheetTs(); if (!(t <= Date.now() + 60000)) { toast("Dieser Zeitpunkt liegt in der Zukunft."); return; } if (f.dataset.kind === "wake") { const r = logWake(Math.min(t, Date.now())); if (r) { closeSheet(); afterLog(r); } return; } const res = logTask(sheetCtx.id, +($("#tl-amt")?.value) || 1, Math.min(t, Date.now()), Date.now() - t > 2 * DAY); closeSheet(); afterLog(res); return; }
  if (k === "log") { const a = parseNum($("#log-amt").value), tv = $("#log-time").value; const t = tv ? new Date(tv).getTime() : Date.now(); if (!(a > 0)) { toast("Bitte gib eine Menge größer als 0 ein."); return; } const res = logTask(sheetCtx.id, a, Math.min(t, Date.now()), $("#log-his")?.checked); closeSheet(); afterLog(res); }
  else if (k === "fin") {
    const ids = ["49ace320", ...Object.keys(INPUTS)], old = {}; for (const x of ids) old[x] = S.nodes[x]?.cur;
    touch(); let pre = { before: levelsSnapshot(), tb: firstOfDayTarget(Date.now()) };   // 2.26: Level vor der Änderung messen (sonst 0 XP); 2.73: erster Eintrag des Tages wie bei Aufgaben
    if (f.dataset.id === "49ace320") {
      const hv = parseNum($("#fk-hours").value), cv = parseNum($("#fk-commute").value);
      if (!(hv >= 0) || !(cv >= 0)) { toast("Bitte gib Zahlen ein."); return; }
      const ft = S.nodes[WORK_TALENT]; if (ft) ft.work = { hours: hv, commute: cv, ho: $("#fk-ho").checked };
    } else {
      const fin = finCfg();
      for (const inp of f.querySelectorAll("[data-fk]")) { const v = parseNum(inp.value); if (!isFinite(v) || v < 0) { toast("Bitte gib Beträge ab 0 ein."); return; } fin[inp.dataset.fk] = v; }
      S.fin = fin;
    }
    let res = null, main = null;   // kein touch(): setValue misst die Level vorher am alten Stand
    const keys = [...f.querySelectorAll("[data-fk]")].map(i => i.dataset.fk);   // ab 1.81: nur Messwerte, die diese Angaben nutzen (sonst Scheineinträge, z. B. Lebensstandard durch Hauszustand)
    for (const x of [f.dataset.id, ...ids.filter(y => y !== f.dataset.id)]) { if (!S.nodes[x]) continue; if (x !== f.dataset.id && !(INPUTS[x]?.fields || []).some(([k]) => keys.includes(k)) && !(INPUTS[x]?.uses || []).some(k => keys.includes(k))) continue; const v = Math.round(AUTO_WERT[x]() * 10) / 10; if (v !== old[x]) { const r = setValue(x, v, undefined, pre); pre = null; if (r) r.entry.from = old[x]; if (x === f.dataset.id) main = r; else res = res || r; } }
    saveState();
    if (main || res) afterLog(main || res); else { render(); toast("Unverändert"); }
  }
  else if (k === "value") { let v = parseWert(S.nodes[f.dataset.id], $("#val-" + f.dataset.id).value); if (!isFinite(v)) { toast(isSec(S.nodes[f.dataset.id]) ? "Bitte gib eine Zeit ein, z. B. 28:15, oder die Sekunden." : "Bitte gib eine Zahl ein."); return; }
    const sv = typeof strapValue === "function" ? strapValue(f.dataset.id, v) : { v }; if (!sv) { toast("Farmers Walk zählt als Messwert nur ohne Zughilfe."); return; } v = sv.v;   // 3.86 Zughilfe
    const n = S.nodes[f.dataset.id], pb = prEligible(n) ? prBest(n) : null, fr = typeof cfEligible === "function" && cfEligible(n) ? fxRef(n) : null, res = setValue(f.dataset.id, v, null, null, sv.extra); if (res && (pb || res.entry.first)) { prReward(res, n, pb); cfReward(res, n, pb); } if (res && fr) fxReward(res, n, fr); if (res) lpReward(res.entry, n); afterLog(res); }   // Rekord-Moment (2.40), Bestwert-Bestätigung (2.44)
  else if (k === "loan") saveLoanForm();   // Hauskredite (2.26)
  else if (k === "equip") saveEquipForm();   // Ausstattung (2.27)
  else if (k === "entry") { const tv = $("#en-time").value, t = tv ? new Date(tv).getTime() : NaN; if (!isFinite(t)) { toast("Bitte gib ein Datum ein."); return; } const ai = $("#en-amt"); if (ai) { const a = parseNum(ai.value); if (!(a > 0)) { toast("Menge muss größer als 0 sein. Zum Löschen „Rückgängig“ nutzen."); return; } setEntryAmount(sheetCtx.id, a); } updateEntry(sheetCtx.id, t, $("#en-his")?.checked); closeSheet(); render(); toast("Eintrag geändert"); }
  else if (k === "node") saveNodeForm();
  else if (k === "reward") saveRewardForm();
  else if (k === "task") saveTaskForm();
  else if (k === "settings") { S.character.name = $("#st-name").value.trim() || S.character.name;
    { const w = parseFloat(($("#st-weight")?.value || "").replace(",", ".")); if (w >= 30 && w <= 250) setBodyW(Math.round(w * 10) / 10); }   /* 3.132 */
    S.character.title = $("#st-title").value.trim(); S.character.startDate = $("#st-start").value; if (!GAME_LOCK) S.settings.decay = $("#st-decay").checked; readRewardSettings(); syncBonuses(Date.now()); saveState(); closeSheet(); render(); toast("Gespeichert"); }
  else if (k === "newchar") { const n = $("#ob-name").value.trim(); if (!n) return; S = emptyState(n); saveState(); migrate(); saveState(); render(); }   // 3.228: Bausteine sofort anlegen wie beim nächsten Öffnen – ohne sie stürzte der Tab „Schatz“ bis zum Neuladen ab
});
document.addEventListener("input", e => {
  if (e.target.id === "lq") { UI.lq = e.target.value; UI.logLimit = 60; const pos = e.target.selectionStart; render(); const q = $("#lq"); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} } return; }
  if (e.target.id === "q") { UI.q = e.target.value; const pos = e.target.selectionStart; render(); const q = $("#q"); q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} }
  else if (e.target.id === "log-amt" || e.target.id === "log-time") updateLogPreview();
  else if (e.target.id === "tl-time") updateTimePreview();
  else if (e.target.closest && e.target.closest("#te-links") || e.target.id === "te-unit") updateLinkHint();
  else if (e.target.id === "te-count") updateRebaseHint();
});
document.addEventListener("change", e => {
  const t = e.target;
  if (t.id === "st-lvc") { S.settings.lvcolor = t.checked; saveState(); render(); }
  else if (t.id === "st-kurz") { S.settings.kurz = t.checked; saveState(); touch(); render(); toast(t.checked ? "Kurze Texte an" : "Ausführliche Texte an"); }
  else if (t.id === "st-fx") { S.settings.fx = t.checked; saveState(); if (t.checked) confetti(60); }   // Effekte (2.29)
  else if (t.id === "st-acc-custom") { S.settings.accent = t.value; applyTheme(); saveState(); refreshUiPanel(); }
  else if (t.id === "st-txt-custom") { S.settings.textColor = t.value; applyTheme(); saveState(); refreshUiPanel(); }
  else if (t.id === "avatar-file" && t.files[0]) { readAvatar(t.files[0]); t.value = ""; }
  else if ((t.id === "ob-file" || t.id === "st-file") && t.files[0]) { importFile(t.files[0]); t.value = ""; }
  else if (t.closest && t.closest("#te-links")) {
    const row = t.closest("[data-link]"), sels = row ? row.querySelectorAll("select") : [];
    if (row && t === sels[0] && isTrainNode(S.nodes[t.value]) !== (row.dataset.train != null)) row.outerHTML = linkRow({ node: t.value, sf: 1, xp: 0, units: 0 });
    else if (row && row.dataset.train != null && t === sels[1] && t.value === "fix") row.outerHTML = linkRow({ node: sels[0].value, xp: +row.dataset.xp || 0, units: +row.dataset.units || 0, fixed: true });
    updateLinkHint();
  }
  else if (t.id === "ne-train" || t.id === "ne-tpre" || t.id === "ne-tvol") updateTrainHint();
  else if (t.id === "te-tag") $("#te-newtag").closest(".field").style.opacity = t.value === "__new" ? "1" : ".6";
});
document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("[role=button][data-act]")) { e.preventDefault(); e.target.click(); return; } if (e.key === "Escape") { if ($("#levelup")) $("#levelup").remove(); else sheetBack(); } });

/* ========== Start ========== */
/* 3.232: zuerst die Rivalen-Bilder aus IndexedDB, höchstens 2,5 s. Kommen sie später, erscheinen sie dann */
async function boot() {
  let late = false; const pics = RVDB.load(), logs = LOGDB.load(), wait = ms => new Promise(r => setTimeout(r, ms));
  await Promise.race([Promise.all([pics, logs]), wait(2500)]).catch(() => {}); if (!RVDB.ready) late = true;
  if (!PREVIEW && LOGDB.need().length) { const el = LOGDB.ready && !LOGDB.miss.length ? null : logdbBlock(); if (!await Promise.race([logs, wait(12000)])) await Promise.race([el.ask(), logs.then(ok => ok || new Promise(() => {}))]); if (el) el.remove(); }
  LOGDB.shut = true;   // 3.233: nie mit halbem Verlauf starten
  bootApp();
  if (LOGDB.stale.length) toast("Ein älterer Monat im Verlauf ist nicht auf dem letzten Stand. Prüfe deine letzten Änderungen dort.");
  setTimeout(() => LOGDB.move(), 1500);
  pics.then(ok => { if (late && ok) render(); if (!ok && !PREVIEW && Object.values(rivalEditLoad()).some(x => x && x._i)) toast("Die Rivalen-Bilder sind gerade nicht lesbar. Schließ die App ganz und öffne sie neu. Bis dahin bitte kein Backup speichern."); setTimeout(() => RVDB.move(), 1200); });
}
/* 3.233: Ältere Monate sind (noch) nicht lesbar. Liegt über allem, damit nichts mit halbem Verlauf gerechnet oder gespeichert wird. */
function logdbBlock() {
  const el = document.createElement("div"); el.id = "logblock"; el.setAttribute("role", "alert"); el.style.cssText = "position:fixed;inset:0;z-index:9999;background:var(--bg,#0d1117);color:var(--text,#e6edf3);display:flex;flex-direction:column;justify-content:center;gap:14px;padding:28px";
  el.innerHTML = `<h2 style="margin:0">Dein Verlauf wird geladen …</h2>`; document.body.appendChild(el); setupUpdates();
  el.ask = () => new Promise(res => { const m = LOGDB.need().filter(mk => !LOGDB.ready || LOGDB.miss.includes(mk)).sort(); LOGDB.miss = m;
    el.innerHTML = `<h2 style="margin:0">Älterer Verlauf nicht lesbar</h2><div>Es fehlt: ${m.map(esc).join(", ")}. Es wurde nichts gelöscht. Schließ die App ganz und öffne sie neu, meist reicht das.</div>
      <button class="btn gold" id="lb-new">Neu laden</button><button class="btn" id="lb-go">Ohne diese Monate öffnen</button><div class="small muted">Level und Gold können dann falsch sein, bis der Verlauf wieder da ist. In den Einstellungen kannst du ein Backup laden.</div>`;
    el.querySelector("#lb-new").onclick = () => location.reload(); el.querySelector("#lb-go").onclick = ev => { if (armed(ev.currentTarget, "Wirklich? Nochmal tippen.")) res(); }; });
  return el;
}
function bootApp() {
  loadAll();
  if (!PREVIEW) try { const u = JSON.parse(localStorage.getItem(KEY_UI) || "null"); if (u) { UI.tab = u.tab || "held"; UI.stack = Array.isArray(u.stack) ? u.stack : []; UI.cat = u.cat || "prio"; UI.sort = ["group", "xpdesc", "xpasc", "name"].includes(u.sort) ? u.sort : "group"; } } catch (e) {}
  applyTheme();
  let lost = 0;
  if (S) lost = applyDecay();
  const nb = S ? checkBadges() : [];
  render();
  if (lost >= 1) toast(`Verfall seit dem letzten Öffnen: −${fmt(lost)} XP`);
  else if (nb.length) toast(`🏅 Abzeichen: ${nb.map(x => esc(x.name)).join(", ")}`);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  setupUpdates();
}

/* Updates: neue Version erkennen und anbieten */
let swReg = null, updOn = false;
function showUpdateBar() {
  if ($("#updbar")) return;
  const el = document.createElement("div"); el.className = "updbar"; el.id = "updbar"; el.setAttribute("role", "status");
  el.innerHTML = `<span>Neue Version von Grind ist da.</span><button data-act="reloadapp">Neu laden</button>`;
  document.body.appendChild(el);
}
function setupUpdates() {
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol) || updOn) return;
  updOn = true;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) showUpdateBar(); });
  navigator.serviceWorker.register("sw.js").then(reg => { swReg = reg; }).catch(() => {});
  /* 3.100: Kommt die App nach langer Pause aus dem Hintergrund zurück (iOS lädt sie dann nicht neu), die Abwesenheitskarte trotzdem bilden */
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkUpdate(false); });
}
function checkUpdate(manual) {
  if (!swReg) { if (manual) toast("Updates gibt es nur in der installierten App."); return; }
  if (!navigator.onLine) { if (manual) toast("Offline. Für Updates brauchst du kurz Internet."); return; }
  swReg.update().then(() => { if (manual && !swReg.installing && !swReg.waiting) toast(`Du hast die neueste Version (${APP_VERSION}).`); }).catch(() => { if (manual) toast("Update-Suche fehlgeschlagen. Versuche es später noch einmal."); });
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && S && Date.now() - (S.seen || 0) >= AWAY_MIN) { awayDone = false; render(); } });   // 3.100
boot();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") try { awayLeave(); } catch (e) { console.error(e); } });   // 3.129
