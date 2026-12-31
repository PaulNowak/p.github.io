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
  if (PREVIEW) return [];   // 3.227: Sicherungen des eigenen Stands tauchen in der Vorschau nicht auf
  try { return await autoTx("readonly", async st => { const keys = await idbReq(st.getAllKeys()); const out = []; for (const k of keys) { const v = await idbReq(st.get(k)); out.push({ k, t: v.t, size: v.data.length, why: v.why || "täglich" }); } return out.sort((a, b) => b.t - a.t); }); } catch (e) { return []; }
}
async function autoSave(why = "täglich", key) {
  if (PREVIEW) return false;   // in der Vorschau keine Sicherung
  if (!S || (LOGDB.miss.length && !key)) return false;   // 3.233: unvollständigen Verlauf nicht über die guten Tagessicherungen legen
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
  if (!S || PREVIEW) return "";
  const last = S.lastExport || 0, days = last ? Math.floor((Date.now() - last) / DAY) : null;
  if (last && days < EXPORT_REMIND_DAYS) return "";
  if (S.exportSnooze && Date.now() < S.exportSnooze) return "";
  return `<section class="sheetcard" style="gap:8px;margin-bottom:14px;border-color:color-mix(in srgb,var(--gold) 45%,var(--line))"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline"><h3 style="margin:0">Backup sichern</h3><button class="link small" data-act="exportsnooze">Morgen</button></div>
    <div class="small muted">${last ? `Letzte Sicherung als Datei vor ${days} Tagen.` : "Noch keine Sicherung als Datei."}<span class="erk"> Die App sichert sich täglich selbst auf dem Handy. Gegen Verlust des Handys hilft nur eine Datei, z. B. in iCloud Drive.</span></div>
    <button class="btn gold" data-act="export">Jetzt als Datei sichern</button></section>`;
}
/* Einstellungen → Daten */
async function autoListHtml() {
  const list = await autoList();
  if (PREVIEW) return `<div class="small muted">In der Vorschau ausgeschaltet.</div>`;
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
    try { restoreBackup(JSON.parse(v.data)); closeSheet(); render(); toast(`Sicherung vom ${esc(fmtDay(v.t))} geladen.<br><span class="small">Der Stand davor ist als „vor dem Laden“ gesichert.</span>`); } catch (e) { toast("Laden fehlgeschlagen: " + esc(e.message)); } }
});
