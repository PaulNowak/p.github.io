/* ========== Automatische Sicherung (ab 1.94, Pauls Wunsch) ==========
   - Einmal am Tag beim Öffnen der App: kompletter Stand (wie das Backup) in IndexedDB, die letzten 7 Tage bleiben.
     IndexedDB statt localStorage, weil dort Platz für mehrere Kopien ist. Schützt vor Bedienfehlern und fehlerhaften Updates,
     NICHT vor Verlust des Handys oder gelöschten Website-Daten – dafür braucht es ab und zu eine Datei (iCloud/Dateien).
   - Ohne Datei-Backup seit 7 Tagen: Erinnerungskarte auf „Held“ mit einem Knopf (Teilen-Menü → „In Dateien sichern“).
   - Ein Browser darf ohne Antippen keine Datei speichern und eine Web-App läuft im Hintergrund nicht; „ganz automatisch“ geht deshalb nur innerhalb der App. */
const AUTO_DB = "grind-auto", AUTO_KEEP = 7, EXPORT_REMIND_DAYS = 7;
function autoDb() {
  return new Promise((res, rej) => { if (!window.indexedDB) return rej(new Error("kein IndexedDB"));
    const r = indexedDB.open(AUTO_DB, 1); r.onupgradeneeded = () => r.result.createObjectStore("snaps"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
async function autoTx(mode, fn) { const db = await autoDb(); return new Promise((res, rej) => { const tx = db.transaction("snaps", mode), st = tx.objectStore("snaps"); let out; Promise.resolve(fn(st)).then(v => out = v); tx.oncomplete = () => { db.close(); res(out); }; tx.onerror = () => { db.close(); rej(tx.error); }; }); }
const idbReq = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function autoList() {
  try { return await autoTx("readonly", async st => { const keys = await idbReq(st.getAllKeys()); const out = []; for (const k of keys) { const v = await idbReq(st.get(k)); out.push({ k, t: v.t, size: v.data.length, why: v.why || "täglich" }); } return out.sort((a, b) => b.t - a.t); }); } catch (e) { return []; }
}
async function autoSave(why = "täglich", key) {
  if (PREVIEW) return false;   // 3.122: in der Appvorschau keine Sicherung
  if (!S) return false;
  const now = Date.now(), k = key || toDateInput(now), data = JSON.stringify(backupData());
  try {
    await autoTx("readwrite", st => { st.put({ t: now, why, data }, k); });
    const list = await autoList(), daily = list.filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x.k)), extra = list.filter(x => !/^\d{4}-\d{2}-\d{2}$/.test(x.k));
    const drop = daily.slice(AUTO_KEEP).concat(extra.slice(3));
    if (drop.length) await autoTx("readwrite", st => { for (const x of drop) st.delete(x.k); });
    S.autoBk = now; saveState(); return true;
  } catch (e) { return false; }
}
async function autoGet(k) { return autoTx("readonly", st => idbReq(st.get(k))); }
let autoDone = false;
function autoTick() {
  if (!S || autoDone) return; autoDone = true;
  if (navigator.storage && navigator.storage.persist && !S.persistAsked) { S.persistAsked = 1; navigator.storage.persist().catch(() => {}); }
  if (S.autoBk && toDateInput(S.autoBk) === toDateInput(Date.now())) return;
  setTimeout(() => autoSave("täglich").then(ok => { if (ok && UI.tab === "settings") render(); }), 1500);   // nach dem Start, damit das Öffnen flüssig bleibt
}
/* Erinnerung an ein Datei-Backup */
function exportCardHtml() {
  if (!S) return "";
  const last = S.lastExport || 0, days = last ? Math.floor((Date.now() - last) / DAY) : null;
  if (last && days < EXPORT_REMIND_DAYS) return "";
  if (S.exportSnooze && Date.now() < S.exportSnooze) return "";
  return `<section class="sheetcard" style="gap:8px;margin-bottom:14px;border-color:color-mix(in srgb,var(--gold) 45%,var(--line))"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><h3 style="margin:0">Backup sichern</h3><button class="link small" data-act="exportsnooze">Morgen</button></div>
    <div class="small muted">${last ? `Letzte Sicherung als Datei vor ${days} Tagen.` : "Noch keine Sicherung als Datei."} Die App sichert sich täglich selbst auf dem Handy. Gegen Verlust des Handys hilft nur eine Datei, z. B. in iCloud Drive.</div>
    <button class="btn gold" data-act="export">Jetzt als Datei sichern</button></section>`;
}
/* Einstellungen → Daten */
async function autoListHtml() {
  const list = await autoList();
  if (!list.length) return `<div class="small muted">Noch keine automatische Sicherung. Sie entsteht einmal am Tag beim Öffnen der App.</div>`;
  return list.map(x => `<div style="display:flex;align-items:center;gap:8px;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)"><div style="min-width:0"><b>${esc(fmtDay(x.t))}</b> <span class="small muted num">${fmtTime(x.t)} · ${fmt(x.size / 1024)} KB · ${esc(x.why)}</span></div>
    <div style="display:flex;gap:6px;flex:none"><button type="button" class="btn" style="width:auto;padding:7px 10px;font-size:13px" data-act="autofile" data-id="${esc(x.k)}">Datei</button><button type="button" class="btn" style="width:auto;padding:7px 10px;font-size:13px" data-act="autorestore" data-id="${esc(x.k)}">Laden</button></div></div>`).join("");
}
async function fillAutoList() { const el = document.getElementById("autolist"); if (el) el.innerHTML = await autoListHtml(); }
async function shareJson(name, json) {
  const blob = new Blob([json], { type: "application/json" });
  try { const file = new File([blob], name, { type: "application/json" }); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Grind Backup" }); return true; } }
  catch (e) { if (e && e.name === "AbortError") return false; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); return true;
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b || !S) return;
  const a = b.dataset.act, id = b.dataset.id;
  if (a === "exportsnooze") { S.exportSnooze = dayStart(Date.now()) + DAY; saveState(); render(); }
  else if (a === "autofile") { const v = await autoGet(id); if (v && await shareJson(`grind-backup-${id}.json`, v.data)) { S.lastExport = Date.now(); saveState(); } }
  else if (a === "autorestore") { if (!armed(b, "Wirklich?")) return; const v = await autoGet(id); if (!v) { toast("Sicherung nicht gefunden."); return; }
    await autoSave("vor dem Laden", "vor-" + Date.now());
    try { restoreBackup(JSON.parse(v.data)); RIVAL_EDIT = null; closeSheet(); render(); toast(`Sicherung vom ${esc(fmtDay(v.t))} geladen.<br><span class="small">Der Stand davor ist als „vor dem Laden“ gesichert.</span>`); } catch (e) { toast("Laden fehlgeschlagen: " + esc(e.message)); } }
});

/* ---------- 3.122 Appvorschau ---------- */
function previewSettingsHtml() {
  return `<label class="switch"><span><b>👀 Appvorschau</b><br><span class="small muted">Zum Zeigen bei Freunden: Attribute, Level, Ränge und alle Funktionen bleiben sichtbar, Geldbeträge, Körperwerte und dein Profilbild werden verdeckt. Backup, Laden und Löschen sind gesperrt. Was in der Vorschau passiert, wird <b>nicht gespeichert</b> – beim Ausschalten lädt die App neu und alles ist wie vorher. Eigene Einträge also erst danach machen.</span></span><input type="checkbox" id="st-preview" ${PREVIEW ? "checked" : ""}></label>`;
}
const PV_MONEY = /\d{1,3}(?:[.\u202f\u00a0 ]\d{3})*(?:,\d+)?(\s?(?:Mio\.?|Tsd\.?|k)?\s?€)/g;
function pvMaskText(root) {
  if (!PREVIEW || !root) return;
  if (root.nodeType === 3) { const v = root.nodeValue; if (v && v.includes("€") && /\d/.test(v)) { const n = v.replace(PV_MONEY, "•••$1"); if (n !== v) root.nodeValue = n; } return; }
  if (root.nodeType !== 1) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); const list = []; while (w.nextNode()) list.push(w.currentNode); list.forEach(pvMaskText);
  const ins = root.tagName === "INPUT" ? [root] : root.querySelectorAll ? root.querySelectorAll("input") : [];
  for (const i of ins) { if (i.type === "checkbox" || i.type === "radio" || i.type === "file" || i.type === "date" || i.type === "time") continue;
    const lb = (i.id && document.querySelector(`label[for="${CSS.escape(i.id)}"]`)) || i.closest(".field")?.querySelector("label,.lbl");
    if (/^mk-/.test(i.id || "") || /€/.test(lb ? lb.textContent : "") || /€/.test(i.placeholder || "")) i.style.webkitTextSecurity = "disc"; }
}
if (PREVIEW) { const mo = new MutationObserver(ms => { for (const m of ms) { if (m.type === "characterData") pvMaskText(m.target); else m.addedNodes.forEach(pvMaskText); } });
  const go = () => { pvMaskText(document.body); mo.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) go(); else document.addEventListener("DOMContentLoaded", go); }
const PV_BLOCK = ["export", "autofile", "autorestore", "wipe", "avatar", "rmavatar"];
document.addEventListener("click", ev => {
  if (!PREVIEW) return; const b = ev.target.closest("[data-act]"), fl = ev.target.closest('label[for="st-file"],#st-file');
  if (fl || (b && PV_BLOCK.includes(b.dataset.act))) { ev.preventDefault(); ev.stopImmediatePropagation(); toast("In der Appvorschau gesperrt"); }
}, true);
document.addEventListener("change", ev => {
  if (!ev.target || ev.target.id !== "st-preview") return;
  if (ev.target.checked) { store.set(KEY_PREVIEW, "1"); location.reload(); }   // neu laden, damit alles verdeckt startet
  else { PREVIEW = false; store.del(KEY_PREVIEW); location.reload(); }          // Vorschau verwerfen: gespeicherten Stand neu laden
});
